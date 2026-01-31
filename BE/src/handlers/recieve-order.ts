import { APIGatewayProxyHandler } from "aws-lambda";
import Redis from "ioredis";
import { DynamoDBClient, PutItemCommand } from "@aws-sdk/client-dynamodb";
import { randomUUID } from "crypto";

const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: parseInt(process.env.REDIS_PORT || "6379"),
});

const dynamo = new DynamoDBClient({ region: process.env.AWS_REGION });

export const recieveOrder: APIGatewayProxyHandler = async (event) => {
  console.log("Event: ", event);

  try {
    const { productId, quantity } = JSON.parse(event.body || "{}");

    if (!productId || !quantity || quantity <= 0) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Invalid productId or quantity" }),
      };
    }

    // 1. Decrement count in ElastiCache (Redis)
    console.log(`Decrementing stock for ${productId} by ${quantity}`);
    const newStock = await redis.decrby(productId, quantity);
    console.log(`New stock in Redis: ${newStock}`);

    if (newStock < 0) {
      // Rollback if stock goes negative (optional business logic, but good practice prevents overselling)
      console.warn(`Stock went negative for ${productId}. Rolling back.`);
      await redis.incrby(productId, quantity);
      return {
        statusCode: 409, // Conflict
        body: JSON.stringify({ message: "Insufficient stock" }),
      };
    }

    try {
      console.log(`Updating DynamoDB order status for ${productId}`);

      const orderId = randomUUID();

      await dynamo.send(
        new PutItemCommand({
          TableName: process.env.ORDERS_TABLE_NAME,
          Item: {
            id: { S: orderId },
            productId: { S: productId },
            quantity: { N: quantity.toString() },
            createdAt: { S: new Date().toISOString() },
          },
        }),
      );

      return {
        statusCode: 200,
        body: JSON.stringify({
          message: "Order placed successfully",
          orderId: orderId,
        }),
      };
    } catch (dynamoError) {
      console.error("DynamoDB operation failed:", dynamoError);

      // 3. Compensation: Increment count in ElastiCache if DynamoDB fails
      console.log(
        `Compensating: Incrementing Redis stock for ${productId} by ${quantity}`,
      );
      await redis.incrby(productId, quantity);

      return {
        statusCode: 500,
        body: JSON.stringify({
          message: "Order processing failed",
          error: (dynamoError as Error).message,
        }),
      };
    }
  } catch (error) {
    console.error("Unexpected error:", error);
    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Internal Server Error" }),
    };
  }
};
