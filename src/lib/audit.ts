import { createHash } from "node:crypto";
import { getPinPepper } from "@/lib/env";
import { AuditLog } from "@/models/AuditLog";
import { dbConnect } from "@/lib/db";

export function hashIp(ip: string): string {
  return createHash("sha256")
    .update(`${getPinPepper()}:${ip}`)
    .digest("hex")
    .slice(0, 32);
}

export async function writeAudit(input: {
  eventId?: string | null;
  actorId?: string | null;
  actorType?: "user" | "guest" | "system";
  action: string;
  targetType: string;
  targetId?: string | null;
  metadata?: Record<string, unknown>;
  ip?: string;
}): Promise<void> {
  try {
    await dbConnect();
    await AuditLog.create({
      eventId: input.eventId ?? null,
      actorId: input.actorId ?? null,
      actorType: input.actorType ?? "user",
      action: input.action,
      targetType: input.targetType,
      ...(input.targetId ? { targetId: input.targetId } : {}),
      metadata: input.metadata ?? {},
      ...(input.ip ? { ipHash: hashIp(input.ip) } : {}),
    });
  } catch (error) {
    console.error("[audit] failed to write audit log", error);
  }
}
