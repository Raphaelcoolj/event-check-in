import bcrypt from "bcryptjs";
import { createHmac } from "node:crypto";
import { getPinPepper } from "@/lib/env";

const PASSWORD_ROUNDS = 12;
const PIN_ROUNDS = 11;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, PASSWORD_ROUNDS);
}

export async function verifyPassword(
  password: string,
  hash: string | null | undefined,
): Promise<boolean> {
  if (!hash) return false;
  return bcrypt.compare(password, hash);
}

function pepperPin(pin: string): string {
  return createHmac("sha256", getPinPepper()).update(pin).digest("hex");
}

export async function hashPin(pin: string): Promise<string> {
  return bcrypt.hash(pepperPin(pin), PIN_ROUNDS);
}

export async function verifyPin(
  pin: string,
  hash: string | null | undefined,
): Promise<boolean> {
  if (!hash) return false;
  return bcrypt.compare(pepperPin(pin), hash);
}
