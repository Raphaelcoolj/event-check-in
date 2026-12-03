const DEV_FALLBACK_SECRET =
  "development-only-insecure-secret-change-me-000000000000000000000000";

export function getEnv(name: string): string | undefined {
  const value = process.env[name];
  return value && value.trim().length > 0 ? value.trim() : undefined;
}

export function getAppUrl(): string {
  const configured =
    getEnv("NEXT_PUBLIC_APP_URL") ||
    (getEnv("URL") ?? undefined) ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined);

  if (configured) return configured.replace(/\/$/, "");
  return "http://localhost:3000";
}

export function getAuthSecret(): Uint8Array {
  const secret = getEnv("AUTH_SECRET") ?? DEV_FALLBACK_SECRET;
  return new TextEncoder().encode(secret);
}

export function hasAuthSecret(): boolean {
  return Boolean(getEnv("AUTH_SECRET"));
}

export function getPinPepper(): string {
  return getEnv("PIN_PEPPER") || getEnv("AUTH_SECRET") || DEV_FALLBACK_SECRET;
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

export function allowSignups(): boolean {
  return getEnv("ALLOW_SIGNUPS") !== "false";
}

export function allowResetLinkResponse(): boolean {
  return getEnv("ENABLE_RESET_LINK_RESPONSE") !== "false";
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    getEnv("CLOUDINARY_CLOUD_NAME") &&
      getEnv("CLOUDINARY_API_KEY") &&
      getEnv("CLOUDINARY_API_SECRET"),
  );
}
