import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  DeleteCommand,
  GetCommand,
  PutCommand,
  ScanCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { randomUUID } from "node:crypto";

const TABLE_NAME = process.env.TABLE_NAME;
if (!TABLE_NAME) {
  throw new Error("TABLE_NAME environment variable is required");
}

const client = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
});

interface Item {
  id: string;
  name: string;
  data?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

const parseBody = <T>(event: APIGatewayProxyEventV2): T => {
  if (!event.body) throw new HttpError(400, "Request body is required");
  try {
    return JSON.parse(event.body) as T;
  } catch {
    throw new HttpError(400, "Invalid JSON body");
  }
};

class HttpError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
  }
}

const listItems = async (): Promise<APIGatewayProxyResultV2> => {
  const res = await client.send(new ScanCommand({ TableName: TABLE_NAME }));
  return json(200, res.Items ?? []);
};

const getItem = async (id: string): Promise<APIGatewayProxyResultV2> => {
  const res = await client.send(
    new GetCommand({ TableName: TABLE_NAME, Key: { id } }),
  );
  if (!res.Item) return json(404, { message: "Not found" });
  return json(200, res.Item);
};

const createItem = async (
  event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyResultV2> => {
  const body = parseBody<Partial<Item>>(event);
  if (!body.name) throw new HttpError(400, "Field 'name' is required");

  const now = new Date().toISOString();
  const item: Item = {
    id: randomUUID(),
    name: body.name,
    data: body.data,
    createdAt: now,
    updatedAt: now,
  };

  await client.send(new PutCommand({ TableName: TABLE_NAME, Item: item }));
  return json(201, item);
};

const updateItem = async (
  id: string,
  event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyResultV2> => {
  const body = parseBody<Partial<Item>>(event);

  const expressionParts: string[] = ["updatedAt = :updatedAt"];
  const values: Record<string, unknown> = { ":updatedAt": new Date().toISOString() };
  const names: Record<string, string> = {};

  if (body.name !== undefined) {
    expressionParts.push("#name = :name");
    names["#name"] = "name";
    values[":name"] = body.name;
  }
  if (body.data !== undefined) {
    expressionParts.push("#data = :data");
    names["#data"] = "data";
    values[":data"] = body.data;
  }

  try {
    const res = await client.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { id },
        UpdateExpression: `SET ${expressionParts.join(", ")}`,
        ExpressionAttributeValues: values,
        ExpressionAttributeNames: Object.keys(names).length ? names : undefined,
        ConditionExpression: "attribute_exists(id)",
        ReturnValues: "ALL_NEW",
      }),
    );
    return json(200, res.Attributes);
  } catch (err) {
    if (err instanceof Error && err.name === "ConditionalCheckFailedException") {
      return json(404, { message: "Not found" });
    }
    throw err;
  }
};

const deleteItem = async (id: string): Promise<APIGatewayProxyResultV2> => {
  await client.send(
    new DeleteCommand({ TableName: TABLE_NAME, Key: { id } }),
  );
  return { statusCode: 204, body: "" };
};

export const handler = async (
  event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyResultV2> => {
  const method = event.requestContext.http.method;
  const id = event.pathParameters?.id;

  try {
    if (method === "GET" && !id) return await listItems();
    if (method === "GET" && id) return await getItem(id);
    if (method === "POST") return await createItem(event);
    if (method === "PUT" && id) return await updateItem(id, event);
    if (method === "DELETE" && id) return await deleteItem(id);

    return json(405, { message: `Unsupported route: ${method} ${event.rawPath}` });
  } catch (err) {
    if (err instanceof HttpError) return json(err.statusCode, { message: err.message });
    console.error("Unhandled error:", err);
    return json(500, { message: "Internal server error" });
  }
};
