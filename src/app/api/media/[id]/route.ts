import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { dbConnect } from "@/lib/db";
import { StoredMedia } from "@/models/StoredMedia";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    await dbConnect();
    const media = await StoredMedia.findById(id).select("+data");
    if (!media?.data) {
      return new NextResponse("Not found", { status: 404 });
    }

    const bytes = Uint8Array.from(media.data);
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": media.mimeType,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Disposition": "inline",
      },
    });
  } catch (error) {
    console.error("[media:get]", error);
    return new NextResponse("Could not load media", { status: 500 });
  }
}
