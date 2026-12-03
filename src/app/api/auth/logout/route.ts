import { assertSameOrigin, jsonOk } from "@/lib/api";
import { clearSessionCookie } from "@/lib/session";

export async function POST(request: Request) {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  await clearSessionCookie();
  return jsonOk({ success: true });
}
