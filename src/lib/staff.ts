import { EventStaff } from "@/models/EventStaff";

export async function linkStaffToUser(
  userId: string,
  email: string,
  name: string,
): Promise<void> {
  await EventStaff.updateMany(
    { email, status: "invited", userId: null },
    {
      $set: {
        userId,
        status: "active",
        acceptedAt: new Date(),
        ...(name ? { name } : {}),
      },
    },
  );
}
