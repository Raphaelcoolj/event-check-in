import type { HydratedDocument } from "mongoose";
import { getAccessibleEvent, canManageGuests } from "@/lib/access";
import { dbConnect } from "@/lib/db";
import {
  InvitationCampaign,
  type IInvitationCampaign,
} from "@/models/InvitationCampaign";
import type { IEvent } from "@/models/Event";

export async function getCampaignForActor(
  campaignId: string,
  userId: string,
): Promise<
  | {
      campaign: HydratedDocument<IInvitationCampaign>;
      event: IEvent;
      role: string;
    }
  | { error: "not_found" }
> {
  await dbConnect();
  const campaign = await InvitationCampaign.findById(campaignId);
  if (!campaign) return { error: "not_found" };
  const access = await getAccessibleEvent(campaign.eventId.toString(), userId);
  if (!access || !canManageGuests(access.role)) {
    return { error: "not_found" };
  }
  return { campaign, event: access.event, role: access.role };
}
