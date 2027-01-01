import { randomUUID } from "node:crypto";

export type CanonicalApiErrorBody = {
  error?: {
    code?: string;
    message?: string;
    requestId?: string;
  };
};

export class CanonicalApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId: string;

  constructor(status: number, code: string, message: string, requestId: string) {
    super(message);
    this.name = "CanonicalApiError";
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  accessToken?: string;
  body?: unknown;
  idempotencyKey?: string;
  timeoutMs?: number;
};

function getApiBaseUrl(): URL {
  const configured = process.env.KDA_API_BASE_URL;
  if (!configured) {
    throw new Error("KDA_API_BASE_URL is not configured.");
  }

  const url = new URL(configured);
  if (url.username || url.password || url.search || url.hash) {
    throw new Error("KDA_API_BASE_URL must not contain credentials, query, or fragment.");
  }
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    throw new Error("KDA_API_BASE_URL must use HTTPS in production.");
  }
  if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
    throw new Error("Non-production API URLs must use HTTPS or loopback HTTP.");
  }

  url.pathname = url.pathname.replace(/\\/+$/, "") + "/";
  return url;
}

function validateApiPath(path: string): void {
  if (!path.startsWith("/api/v1/") || path.startsWith("//") || path.includes("..")) {
    throw new Error("Canonical API requests must use an approved /api/v1/ path.");
  }
}

export async function canonicalApiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  validateApiPath(path);

  const baseUrl = getApiBaseUrl();
  const requestUrl = new URL(path.slice(1), baseUrl);
  if (requestUrl.origin !== baseUrl.origin) {
    throw new Error("Canonical API request origin mismatch.");
  }

  const requestId = randomUUID();
  const headers = new Headers({
    Accept: "application/json",
    "X-Request-ID": requestId,
  });

  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  if (options.accessToken) {
    headers.set("Authorization", "Bearer " + options.accessToken);
  }
  if (options.idempotencyKey) {
    headers.set("Idempotency-Key", options.idempotencyKey);
  }

  let response: Response;
  try {
    response = await fetch(requestUrl, {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(options.timeoutMs ?? 10_000),
    });
  } catch {
    throw new CanonicalApiError(
      503,
      "CANONICAL_API_UNAVAILABLE",
      "The canonical API is temporarily unavailable.",
      requestId,
    );
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const errorBody = payload as CanonicalApiErrorBody | null;
    const error = errorBody?.error;
    throw new CanonicalApiError(
      response.status,
      typeof error?.code === "string" ? error.code : "CANONICAL_API_ERROR",
      typeof error?.message === "string" ? error.message : "The canonical API request failed.",
      typeof error?.requestId === "string" ? error.requestId : requestId,
    );
  }

  return payload as T;
}
