import { APIGatewayProxyHandler } from "aws-lambda";
import Redis from "ioredis";
import { DynamoDBClient, UpdateItemCommand } from "@aws-sdk/client-dynamodb";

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

    // 2. Perform DynamoDB operation to reduce inventory
    try {
      console.log(`Updating DynamoDB inventory for ${productId}`);
      await dynamo.send(
        new UpdateItemCommand({
          TableName: process.env.PRODUCTS_TABLE_NAME,
          Key: { id: { S: productId } },
          UpdateExpression: "SET stock = stock - :q",
          ExpressionAttributeValues: {
            ":q": { N: quantity.toString() },
          },
          ConditionExpression: "stock >= :q", // Safety check
        }),
      );

      // Optionally save to orders table (omitted for brevity as per prompt focus on compensation)

      return {
        statusCode: 200,
        body: JSON.stringify({
          message: "Order processed successfully",
          remainingStock: newStock,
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
