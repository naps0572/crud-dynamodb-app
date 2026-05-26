import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  ScanCommand,
  UpdateCommand
} from "@aws-sdk/lib-dynamodb";
import { randomUUID } from "node:crypto";
import { parseJson, validateItem } from "./validation.js";

const tableName = process.env.TABLE_NAME;
const allowedOrigin = process.env.ALLOWED_ORIGIN || "*";
const client = DynamoDBDocumentClient.from(new DynamoDBClient({}));

export async function handler(event) {
  try {
    if (!tableName) throw new Error("Falta configurar TABLE_NAME.");

    const method = event.requestContext?.http?.method || event.httpMethod;
    const path = normalizePath(event.rawPath || event.path || "/");

    if (method === "OPTIONS") return response(204);
    if (method === "GET" && path === "/health") return response(200, { status: "ok" });
    if (method === "POST" && path === "/items") return createItem(event);
    if (method === "GET" && path === "/items") return listItems(event);

    const itemMatch = path.match(/^\/items\/([A-Za-z0-9-]+)$/);
    if (itemMatch && method === "GET") return getItem(itemMatch[1]);
    if (itemMatch && method === "PUT") return updateItem(itemMatch[1], event);
    if (itemMatch && method === "DELETE") return deleteItem(itemMatch[1]);

    return response(404, { message: "Ruta no encontrada." });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    const message = statusCode === 500 ? "Ocurrio un error inesperado." : error.message;
    console.error("request_failed", { statusCode, message: error.message, stack: error.stack });
    return response(statusCode, { message });
  }
}

async function createItem(event) {
  const now = new Date().toISOString();
  const input = validateItem(parseJson(event.body));
  const item = {
    id: randomUUID(),
    ...input,
    version: 1,
    createdAt: now,
    updatedAt: now
  };

  await client.send(new PutCommand({
    TableName: tableName,
    Item: item,
    ConditionExpression: "attribute_not_exists(id)"
  }));

  return response(201, item);
}

async function listItems(event) {
  const params = event.queryStringParameters || {};
  const search = (params.search || "").trim().toLowerCase();
  const limit = clamp(Number(params.limit || 20), 1, 50);
  const exclusiveStartKey = decodeNextToken(params.nextToken);

  const result = await client.send(new ScanCommand({
    TableName: tableName,
    Limit: limit,
    ExclusiveStartKey: exclusiveStartKey
  }));

  const items = (result.Items || [])
    .filter((item) => !search || searchableText(item).includes(search))
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));

  return response(200, {
    items,
    count: items.length,
    nextToken: encodeNextToken(result.LastEvaluatedKey)
  });
}

async function getItem(id) {
  const result = await client.send(new GetCommand({
    TableName: tableName,
    Key: { id }
  }));

  if (!result.Item) return response(404, { message: "Producto no encontrado." });
  return response(200, result.Item);
}

async function updateItem(id, event) {
  const input = validateItem(parseJson(event.body), { partial: true });
  if (Object.keys(input).length === 0) {
    const error = new Error("Debes enviar al menos un campo para actualizar.");
    error.statusCode = 400;
    throw error;
  }

  const expectedVersion = readExpectedVersion(event);
  const names = { "#updatedAt": "updatedAt", "#version": "version" };
  const values = { ":updatedAt": new Date().toISOString(), ":inc": 1 };
  const assignments = ["#updatedAt = :updatedAt", "#version = #version + :inc"];

  Object.entries(input).forEach(([key, value], index) => {
    names[`#f${index}`] = key;
    values[`:v${index}`] = value;
    assignments.push(`#f${index} = :v${index}`);
  });

  let conditionExpression = "attribute_exists(id)";
  if (expectedVersion !== undefined) {
    values[":expectedVersion"] = expectedVersion;
    conditionExpression += " AND #version = :expectedVersion";
  }

  try {
    const result = await client.send(new UpdateCommand({
      TableName: tableName,
      Key: { id },
      UpdateExpression: `SET ${assignments.join(", ")}`,
      ConditionExpression: conditionExpression,
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
      ReturnValues: "ALL_NEW"
    }));

    return response(200, result.Attributes);
  } catch (error) {
    if (error.name === "ConditionalCheckFailedException") {
      return response(409, {
        message: "No se pudo actualizar. El producto no existe o fue modificado por otra solicitud."
      });
    }
    throw error;
  }
}

async function deleteItem(id) {
  try {
    await client.send(new DeleteCommand({
      TableName: tableName,
      Key: { id },
      ConditionExpression: "attribute_exists(id)"
    }));

    return response(200, { message: "Producto eliminado correctamente." });
  } catch (error) {
    if (error.name === "ConditionalCheckFailedException") {
      return response(404, { message: "Producto no encontrado." });
    }
    throw error;
  }
}

function response(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Access-Control-Allow-Origin": allowedOrigin,
      "Access-Control-Allow-Headers": "Content-Type,If-Match",
      "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
      "Content-Type": "application/json",
      "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
      "X-Content-Type-Options": "nosniff"
    },
    body: body === undefined ? "" : JSON.stringify(body)
  };
}

function normalizePath(path) {
  if (!path || path === "") return "/";
  return path.endsWith("/") && path.length > 1 ? path.slice(0, -1) : path;
}

function clamp(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return Math.min(Math.max(value, min), max);
}

function searchableText(item) {
  return `${item.name || ""} ${item.category || ""} ${item.description || ""}`.toLowerCase();
}

function encodeNextToken(key) {
  if (!key) return null;
  return Buffer.from(JSON.stringify(key)).toString("base64url");
}

function decodeNextToken(token) {
  if (!token) return undefined;
  try {
    return JSON.parse(Buffer.from(token, "base64url").toString("utf8"));
  } catch {
    const error = new Error("El token de paginacion no es valido.");
    error.statusCode = 400;
    throw error;
  }
}

function readExpectedVersion(event) {
  const header = event.headers?.["if-match"] || event.headers?.["If-Match"];
  if (!header) return undefined;
  const version = Number(String(header).replaceAll("\"", ""));
  if (!Number.isInteger(version) || version < 1) {
    const error = new Error("El encabezado If-Match debe contener una version numerica valida.");
    error.statusCode = 400;
    throw error;
  }
  return version;
}
