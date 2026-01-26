import { APIGatewayProxyHandler } from "aws-lambda";

export const recieveOrder: APIGatewayProxyHandler = async (event) => {
  console.log("Event: ", event);

  const { id } = JSON.parse(event.body || "{}");
  return {
    statusCode: 200,
    body: JSON.stringify({ message: "Order received" }),
  };
};
