import type { z } from "zod";
import type { HydratedDocument } from "mongoose";
import { dbConnect } from "@/lib/db";
import { decryptToken, encryptToken, generateToken, hashToken } from "@/lib/tokens";
import { writeAudit } from "@/lib/audit";
import { countCampaignAllocation } from "@/lib/services/events";
import type { IEvent } from "@/models/Event";
import { getAppUrl } from "@/lib/env";
import {
  InvitationCampaign,
  type IInvitationCampaign,
} from "@/models/InvitationCampaign";
import type {
  campaignCreateSchema,
  campaignUpdateSchema,
} from "@/lib/validation";

export type CampaignCreateInput = z.infer<typeof campaignCreateSchema>;
export type CampaignUpdateInput = z.infer<typeof campaignUpdateSchema>;

export class CampaignError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 400, code = "CAMPAIGN_ERROR") {
    super(message);
    this.name = "CampaignError";
    this.status = status;
    this.code = code;
  }
}

export async function assertAllocationAvailable(
  event: IEvent,
  additional: number,
): Promise<void> {
  const cap = event.capacity.invitationAllocation;
  if (!cap || cap <= 0) return;
  const current = await countCampaignAllocation(event._id.toString());
  if (current + additional > cap) {
    throw new CampaignError(
      `This exceeds the event's invitation allocation of ${cap}. ${Math.max(0, cap - current)} remaining.`,
      422,
      "ALLOCATION_EXCEEDED",
    );
  }
}

export async function createCampaign(
  event: IEvent,
  actorId: string,
  input: CampaignCreateInput,
): Promise<{ campaign: IInvitationCampaign; token: string }> {
  await dbConnect();
  await assertAllocationAvailable(event, input.totalAllocations);

  const token = generateToken(32);
  const tokenHash = hashToken(token);

  const campaign = await InvitationCampaign.create({
    eventId: event._id,
    ownerId: event.ownerId,
    campaignName: input.campaignName,
    tokenHash,
    tokenEncrypted: encryptToken(token),
    kind: input.kind,
    invitationCategory: input.invitationCategory,
    totalAllocations: input.totalAllocations,
    usedAllocations: 0,
    acceptedCount: 0,
    declinedCount: 0,
    pendingCount: 0,
    plusOnesAllowed: input.plusOnesAllowed,
    expiresAt: input.expiresAt ?? null,
    status: "active",
    message: input.message ?? "",
    recipient: {
      name: input.recipientName ?? "",
      email: input.recipientEmail ?? "",
      phone: input.recipientPhone ?? "",
    },
  });

  await writeAudit({
    eventId: event._id.toString(),
    actorId,
    action:
      input.kind === "individual"
        ? "invitation.individual_created"
        : "invitation.campaign_created",
    targetType: "invitation_campaign",
    targetId: campaign._id.toString(),
    metadata: {
      allocations: input.totalAllocations,
      category: input.invitationCategory,
    },
  });

  return { campaign: campaign.toObject(), token };
}

export async function updateCampaign(
  campaign: HydratedDocument<IInvitationCampaign>,
  actorId: string,
  input: CampaignUpdateInput,
): Promise<IInvitationCampaign> {
  await dbConnect();
  if (campaign.status === "revoked") {
    throw new CampaignError(
      "Revoked campaigns cannot be edited.",
      409,
      "CAMPAIGN_REVOKED",
    );
  }

  if (
    input.totalAllocations !== undefined &&
    input.totalAllocations < campaign.usedAllocations
  ) {
    throw new CampaignError(
      `Allocations cannot be lower than the ${campaign.usedAllocations} responses already recorded.`,
      422,
      "ALLOCATION_BELOW_USAGE",
    );
  }

  if (input.campaignName !== undefined) campaign.campaignName = input.campaignName;
  if (input.invitationCategory !== undefined) {
    campaign.invitationCategory = input.invitationCategory;
  }
  if (input.totalAllocations !== undefined) {
    campaign.totalAllocations = input.totalAllocations;
  }
  if (input.plusOnesAllowed !== undefined) {
    campaign.plusOnesAllowed = input.plusOnesAllowed;
  }
  if (input.expiresAt !== undefined) campaign.expiresAt = input.expiresAt ?? null;
  if (input.message !== undefined) campaign.message = input.message;

  const now = new Date();
  if (campaign.expiresAt && new Date(campaign.expiresAt).getTime() <= now.getTime()) {
    campaign.status = "expired";
  } else if (campaign.usedAllocations >= campaign.totalAllocations) {
    campaign.status = "exhausted";
  } else {
    campaign.status = "active";
  }

  await campaign.save();
  await writeAudit({
    eventId: campaign.eventId.toString(),
    actorId,
    action: "invitation.campaign_updated",
    targetType: "invitation_campaign",
    targetId: campaign._id.toString(),
    metadata: {
      totalAllocations: campaign.totalAllocations,
      status: campaign.status,
    },
  });
  return campaign.toObject();
}

export async function revokeCampaign(
  campaign: HydratedDocument<IInvitationCampaign>,
  actorId: string,
): Promise<void> {
  await dbConnect();
  campaign.status = "revoked";
  await campaign.save();
  await writeAudit({
    eventId: campaign.eventId.toString(),
    actorId,
    action: "invitation.campaign_revoked",
    targetType: "invitation_campaign",
    targetId: campaign._id.toString(),
  });
}

export function campaignPath(token: string, appUrl: string): string {
  return `${appUrl.replace(/\/$/, "")}/i/${token}`;
}

export function campaignUrlFromRecord(campaign: {
  tokenEncrypted?: string | null;
}): string | null {
  const token = decryptToken(campaign.tokenEncrypted);
  return token ? campaignPath(token, getAppUrl()) : null;
}

export async function reissueCampaignToken(
  campaign: HydratedDocument<IInvitationCampaign>,
  actorId: string,
): Promise<string> {
  await dbConnect();
  if (campaign.status === "revoked") {
    throw new CampaignError(
      "Revoked campaigns cannot be reissued.",
      409,
      "CAMPAIGN_REVOKED",
    );
  }

  const token = generateToken(32);
  campaign.tokenHash = hashToken(token);
  campaign.tokenEncrypted = encryptToken(token);
  await campaign.save();

  await writeAudit({
    eventId: campaign.eventId.toString(),
    actorId,
    action: "invitation.link_reissued",
    targetType: "invitation_campaign",
    targetId: campaign._id.toString(),
  });

  return campaignPath(token, getAppUrl());
}
