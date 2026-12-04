import { createHash } from "node:crypto";
import {
  assertSameOrigin,
  jsonError,
  jsonOk,
  requireApiUser,
} from "@/lib/api";
import { isCloudinaryConfigured, getEnv } from "@/lib/env";
import { dbConnect } from "@/lib/db";
import { StoredMedia } from "@/models/StoredMedia";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: Request) {
  try {
    const originError = assertSameOrigin(request);
    if (originError) return originError;
    const auth = await requireApiUser();
    if ("response" in auth) return auth.response;

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return jsonError("Choose an image to upload.", 400, { code: "NO_FILE" });
    }
    if (!ALLOWED.has(file.type)) {
      return jsonError("Use a JPG, PNG or WebP image.", 422, {
        code: "INVALID_FILE_TYPE",
      });
    }
    if (file.size > MAX_BYTES) {
      return jsonError("Images must be 5MB or smaller.", 422, {
        code: "FILE_TOO_LARGE",
      });
    }

    if (!isCloudinaryConfigured()) {
      await dbConnect();
      const buffer = Buffer.from(await file.arrayBuffer());
      const media = await StoredMedia.create({
        ownerId: auth.user.id,
        mimeType: file.type,
        size: buffer.byteLength,
        originalName: file.name,
        data: buffer,
      });

      return jsonOk({
        asset: {
          secureUrl: `/api/media/${media._id.toString()}`,
          publicId: `stored:${media._id.toString()}`,
          resourceType: "image",
        },
      });
    }

    const cloudName = getEnv("CLOUDINARY_CLOUD_NAME")!;
    const apiKey = getEnv("CLOUDINARY_API_KEY")!;
    const apiSecret = getEnv("CLOUDINARY_API_SECRET")!;
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = `event-access/${auth.user.id}`;
    const signature = createHash("sha1")
      .update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`)
      .digest("hex");

    const uploadForm = new FormData();
    uploadForm.append("file", file);
    uploadForm.append("api_key", apiKey);
    uploadForm.append("timestamp", String(timestamp));
    uploadForm.append("folder", folder);
    uploadForm.append("signature", signature);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      { method: "POST", body: uploadForm },
    );

    const data = (await response.json()) as {
      secure_url?: string;
      public_id?: string;
      resource_type?: string;
      error?: { message?: string };
    };

    if (!response.ok || !data.secure_url) {
      console.error("[media:upload] cloudinary error", data);
      return jsonError("Image upload failed. Please try again.", 502, {
        code: "UPLOAD_FAILED",
      });
    }

    return jsonOk({
      asset: {
        secureUrl: data.secure_url,
        publicId: data.public_id,
        resourceType: data.resource_type ?? "image",
      },
    });
  } catch (error) {
    console.error("[media:upload]", error);
    return jsonError("Could not upload the image.", 500);
  }
}
