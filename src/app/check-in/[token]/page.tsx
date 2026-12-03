import type { Metadata } from "next";
import { PublicShell } from "@/components/public/public-shell";
import { CheckInFlow } from "@/components/public/check-in-flow";

export const metadata: Metadata = { title: "Event check-in" };

export default async function CheckInPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return (
    <PublicShell width="narrow">
      <CheckInFlow token={token} />
    </PublicShell>
  );
}
