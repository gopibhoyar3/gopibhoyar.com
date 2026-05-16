/**
 * DynamoDB client + data access layer.
 *
 * Uses AWS SDK v3 with DynamoDBDocumentClient for automatic
 * JavaScript ↔ DynamoDB type marshalling.
 *
 * The subscribers table schema:
 *   PK: email (String) — partition key; guarantees uniqueness
 *   created_at (String) — ISO-8601 timestamp
 *   status (String) — "active" | "unsub"
 *   source (String) — referral source, defaults to "website"
 *   user_agent (String) — raw User-Agent header
 *   device_type (String) — "mobile" | "tablet" | "desktop" | "unknown"
 *   referrer (String) — Referer header value
 *   country (String) — CloudFront-Viewer-Country header value
 */

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  UpdateCommand,
  DeleteCommand,
} from "@aws-sdk/lib-dynamodb";
import { ConditionalCheckFailedException } from "@aws-sdk/client-dynamodb";
import { config } from "@/config/env";

// Re-export so the API route can catch it without importing @aws-sdk/client-dynamodb
export { ConditionalCheckFailedException };

// ─── Client initialization ───────────────────────────────────────────────────

function buildDynamoDBClient(): DynamoDBClient {
  return new DynamoDBClient({ region: config.aws.region });
}

const dynamoDbClient = buildDynamoDBClient();

// DynamoDBDocumentClient wraps the raw client and handles type marshalling
export const dynamoDb = DynamoDBDocumentClient.from(dynamoDbClient, {
  marshallOptions: {
    removeUndefinedValues: true, // Drop undefined attributes instead of throwing
    convertEmptyValues: false, // Keep empty strings as-is
  },
});

// ─── Types ───────────────────────────────────────────────────────────────────

export interface Otp {
  email: string;
  otp: string;
  expires_at: number; // Unix timestamp — used as DynamoDB TTL attribute
  attempts: number;
}

export interface Issue {
  id: string;
  email: string;
  message: string;
  created_at: string;
  country?: string;
  user_agent?: string;
}

export interface Subscriber {
  email: string;
  created_at: string;
  status: "active" | "unsub";
  source: string;
  user_agent?: string;
  device_type?: "mobile" | "tablet" | "desktop" | "unknown";
  referrer?: string;
  country?: string;
}

// ─── Data access functions ───────────────────────────────────────────────────

/**
 * Persist a new issue report.
 */
export async function saveIssue(data: Issue): Promise<void> {
  await dynamoDb.send(
    new PutCommand({
      TableName: config.dynamodb.issuesTableName,
      Item: data,
    })
  );
}

/**
 * Persist a new subscriber.
 *
 * Uses a ConditionExpression so that writing a duplicate email throws
 * ConditionalCheckFailedException — handled by the API route as a 409.
 *
 * @throws ConditionalCheckFailedException if the email already exists
 * @throws Error on any other DynamoDB failure
 */
export async function saveSubscriber(data: Subscriber): Promise<void> {
  await dynamoDb.send(
    new PutCommand({
      TableName: config.dynamodb.tableName,
      Item: data,
      // Atomic duplicate prevention — no need for a separate GetItem call
      ConditionExpression: "attribute_not_exists(email)",
    })
  );
}

/**
 * Look up a subscriber by email.
 * Returns null if not found.
 */
export async function getSubscriber(
  email: string
): Promise<Subscriber | null> {
  const result = await dynamoDb.send(
    new GetCommand({
      TableName: config.dynamodb.tableName,
      Key: { email },
    })
  );

  return (result.Item as Subscriber) ?? null;
}

export async function saveOtp(data: Otp): Promise<void> {
  await dynamoDb.send(
    new PutCommand({ TableName: config.dynamodb.otpTableName, Item: data })
  );
}

export async function getOtp(email: string): Promise<Otp | null> {
  const result = await dynamoDb.send(
    new GetCommand({ TableName: config.dynamodb.otpTableName, Key: { email } })
  );
  return (result.Item as Otp) ?? null;
}

export async function deleteOtp(email: string): Promise<void> {
  await dynamoDb.send(
    new DeleteCommand({ TableName: config.dynamodb.otpTableName, Key: { email } })
  );
}

export async function incrementOtpAttempts(email: string): Promise<void> {
  await dynamoDb.send(
    new UpdateCommand({
      TableName: config.dynamodb.otpTableName,
      Key: { email },
      UpdateExpression: "SET attempts = attempts + :inc",
      ExpressionAttributeValues: { ":inc": 1 },
    })
  );
}

/**
 * Update the status of an existing subscriber.
 */
export async function updateSubscriberStatus(
  email: string,
  status: "active" | "unsub"
): Promise<void> {
  await dynamoDb.send(
    new UpdateCommand({
      TableName: config.dynamodb.tableName,
      Key: { email },
      UpdateExpression: "SET #s = :status",
      ExpressionAttributeNames: { "#s": "status" },
      ExpressionAttributeValues: { ":status": status },
    })
  );
}
