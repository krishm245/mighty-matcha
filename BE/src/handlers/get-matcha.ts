import { DynamoDBClient, GetItemCommand } from "@aws-sdk/client-dynamodb";
import { APIGatewayProxyEvent } from "aws-lambda";
import Redis from "ioredis";

const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: parseInt(process.env.REDIS_PORT || "6379"),
});

const dynamo = new DynamoDBClient({});

export const getMatcha = async (_: APIGatewayProxyEvent) => {
  console.log("Fetching matcha qty and info");
  try {
    // return the matcha quantity from redis
    const matchaQty = await redis.get("1");
    console.log("Matcha qty from redis", matchaQty);
    //retrive the product details in dynamodb
    const matchaInfo = await dynamo.send(
      new GetItemCommand({
        TableName: process.env.PRODUCTS_TABLE_NAME,
        Key: { id: { S: "1" } },
      }),
    );

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: "Matcha fetched successfully",
        matchaQty,
        matchaInfo,
      }),
    };
  } catch (error) {
    console.log(error);
    return {
      statusCode: 500,
      body: JSON.stringify({ message: "Internal server error" }),
    };
  }
};
