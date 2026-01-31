import { DynamoDBClient, UpdateItemCommand } from "@aws-sdk/client-dynamodb";
import Redis from "ioredis";

const dynamo = new DynamoDBClient({});

const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: parseInt(process.env.REDIS_PORT || "6379"),
});

export const restockQuantity = async (_: any) => {
  try {
    console.log("Restocking quantity");
    // set qty in redis
    await redis.set("1", "100");
    //set value in dynamodb
    await dynamo.send(
      new UpdateItemCommand({
        TableName: process.env.PRODUCTS_TABLE_NAME,
        Key: { id: { S: "1" } },
        UpdateExpression: "SET stock = :q",
        ExpressionAttributeValues: {
          ":q": { N: "100" },
        },
      }),
    );
    return {
      statusCode: 200,
      body: JSON.stringify({ message: "Stock restocked successfully" }),
    };
  } catch (error) {
    console.log(error);
    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Internal server error" }),
    };
  }
};
