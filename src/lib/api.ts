import { NextResponse } from "next/server";
import { z } from "zod";
import { dbConnect } from "@/lib/db";
import { getCurrentUser, type SafeUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { getAppUrl, isProduction } from "@/lib/env";
import { DatabaseNotConfiguredError } from "@/lib/db";

export type ApiErrorBody = {
  error: string;
  code?: string;
  details?: unknown;
};

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function jsonError(
  message: string,
  status = 400,
  options: { code?: string; details?: unknown; retryAfter?: number } = {},
): NextResponse {
  const body: ApiErrorBody = { error: message };
  if (options.code) body.code = options.code;
  if (options.details) body.details = options.details;
  const headers: Record<string, string> = { "Cache-Control": "no-store" };
  if (options.retryAfter) headers["Retry-After"] = String(options.retryAfter);
  return NextResponse.json(body, { status, headers });
}

export async function requireApiUser(): Promise<
  { user: SafeUser } | { response: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      response: jsonError("Authentication required.", 401, {
        code: "UNAUTHENTICATED",
      }),
    };
  }
  return { user };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

export function enforceRateLimit(
  request: Request,
  scope: string,
  limit: number,
  windowMs: number,
  suffix = "",
): NextResponse | null {
  const key = `${scope}:${getClientIp(request)}:${suffix}`;
  const result = rateLimit(key, limit, windowMs);
  if (!result.allowed) {
    return jsonError("Too many requests. Please slow down.", 429, {
      code: "RATE_LIMITED",
      retryAfter: result.retryAfterSeconds,
    });
  }
  return null;
}

export function assertSameOrigin(request: Request): NextResponse | null {
  if (request.method === "GET" || request.method === "HEAD") return null;
  const origin = request.headers.get("origin");
  if (!origin) return null;

  const expected = new URL(getAppUrl()).origin;
  let originValue: string;
  try {
    originValue = new URL(origin).origin;
  } catch {
    return jsonError("Invalid request origin.", 403, { code: "BAD_ORIGIN" });
  }

  if (originValue !== expected) {
    const reqUrl = new URL(request.url);
    if (originValue !== reqUrl.origin) {
      return jsonError("Request origin not allowed.", 403, {
        code: "BAD_ORIGIN",
      });
    }
  }
  return null;
}

export async function readJson<S extends z.ZodType>(
  request: Request,
  schema: S,
): Promise<
  | { data: z.infer<S>; response?: undefined }
  | { response: NextResponse; data?: undefined }
> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { response: jsonError("Invalid JSON body.", 400, { code: "BAD_JSON" }) };
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      response: jsonError("Please check the highlighted fields.", 422, {
        code: "VALIDATION_ERROR",
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      }),
    };
  }

  return { data: parsed.data };
}

export async function withDb<T>(fn: () => Promise<T>): Promise<T> {
  await dbConnect();
  return fn();
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof DatabaseNotConfiguredError) {
    return jsonError(
      "The service is not fully configured yet. Add MONGODB_URI to the environment.",
      503,
      { code: "DB_NOT_CONFIGURED" },
    );
  }

  console.error("[api]", error);
  const message =
    isProduction() && error instanceof Error
      ? "Something went wrong."
      : error instanceof Error
        ? error.message
        : "Something went wrong.";
  return jsonError(message, 500, { code: "INTERNAL_ERROR" });
}

export function noStoreHeaders(): HeadersInit {
  return { "Cache-Control": "no-store" };
}
