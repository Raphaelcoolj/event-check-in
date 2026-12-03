import { hashPin } from "@/lib/password";
import { generateGuestReference, generatePin } from "@/lib/tokens";
import { Guest } from "@/models/Guest";

export type IssuedCredential = {
  guestReference: string;
  pin?: string;
  pinHash?: string;
  credentialStatus: "pending" | "active" | "revoked";
};

export async function createUniqueGuestReference(
  prefix: string,
): Promise<string> {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const reference = generateGuestReference(prefix);
    const exists = await Guest.exists({ guestReference: reference });
    if (!exists) return reference;
  }
  return generateGuestReference(prefix);
}

export async function createCredential(
  prefix: string,
  options: { issuePin: boolean; revoked?: boolean },
): Promise<IssuedCredential> {
  const guestReference = await createUniqueGuestReference(prefix);
  if (options.revoked) {
    return { guestReference, credentialStatus: "revoked" };
  }
  if (!options.issuePin) {
    return { guestReference, credentialStatus: "pending" };
  }
  const pin = generatePin();
  const pinHash = await hashPin(pin);
  return { guestReference, pin, pinHash, credentialStatus: "active" };
}

export async function regeneratePinForGuest(
  guestId: string,
): Promise<{ pin: string; pinHash: string }> {
  const pin = generatePin();
  const pinHash = await hashPin(pin);
  const updated = await Guest.findByIdAndUpdate(
    guestId,
    {
      $set: {
        pinHash,
        credentialStatus: "active",
        credentialIssuedAt: new Date(),
        credentialVersion: Date.now(),
        pinFailedAttempts: 0,
        pinLockedUntil: null,
      },
    },
    { new: true },
  );
  if (!updated) throw new Error("Guest not found.");
  return { pin, pinHash };
}
