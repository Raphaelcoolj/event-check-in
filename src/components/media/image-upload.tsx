"use client";

import * as React from "react";
import {
  ImageIcon,
  Loader2,
  RefreshCw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ImageKind = "cover" | "logo" | "avatar";

type UploadAsset = {
  secureUrl: string;
  publicId?: string;
};

const ACCEPTED = "image/jpeg,image/png,image/webp";
const MAX_RAW_BYTES = 15 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const KIND_STYLES: Record<ImageKind, string> = {
  cover: "aspect-[16/7] w-full",
  logo: "h-40 w-full",
  avatar: "h-24 w-24",
};

const MAX_DIMENSION: Record<ImageKind, number> = {
  cover: 2200,
  logo: 1000,
  avatar: 512,
};

async function optimizeImage(file: File, kind: ImageKind): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const longest = Math.max(bitmap.width, bitmap.height);
    const scale = Math.min(1, MAX_DIMENSION[kind] / longest);
    if (scale >= 1 && file.size <= 1_500_000) {
      bitmap.close();
      return file;
    }

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) {
      bitmap.close();
      return file;
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.88),
    );
    if (!blob) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
    return new File([blob], `${baseName}.webp`, { type: "image/webp" });
  } catch {
    return file;
  }
}

export function ImageUpload({
  value,
  onChange,
  kind = "cover",
  className,
}: {
  value: string;
  onChange: (value: string, publicId?: string) => void;
  kind?: ImageKind;
  className?: string;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function openPicker() {
    if (!uploading) inputRef.current?.click();
  }

  async function upload(file: File) {
    setError(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Use a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_RAW_BYTES) {
      setError("Choose an image smaller than 15MB.");
      return;
    }

    setUploading(true);
    try {
      const optimized = await optimizeImage(file, kind);
      if (optimized.size > MAX_UPLOAD_BYTES) {
        setError("That image is still too large after optimisation. Try a smaller file.");
        return;
      }

      const form = new FormData();
      form.append("file", optimized);
      const response = await fetch("/api/media/upload", {
        method: "POST",
        body: form,
      });
      const json = (await response.json()) as {
        asset?: UploadAsset;
        error?: string;
      };
      if (!response.ok || !json.asset) {
        setError(json.error ?? "Could not upload the image.");
        return;
      }
      onChange(json.asset.secureUrl, json.asset.publicId);
    } catch {
      setError("Network error while uploading. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  function onFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void upload(file);
  }

  function onDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void upload(file);
  }

  return (
    <div className={cn("space-y-2", className)}>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED}
        className="sr-only"
        onChange={onFileChange}
        tabIndex={-1}
      />
      <div
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "group relative overflow-hidden rounded-xl border border-dashed border-border bg-muted/30 transition-colors",
          dragging && "border-primary bg-primary/5",
          KIND_STYLES[kind],
        )}
      >
        {value ? (
          <>
            <img
              src={value}
              alt=""
              className={cn(
                "h-full w-full",
                kind === "cover" ? "object-cover" : "object-contain p-3",
              )}
            />
            <div className="absolute inset-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/65 via-black/10 to-transparent p-3">
              <div className="flex gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={openPicker}
                  disabled={uploading}
                >
                  <RefreshCw /> Replace
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setError(null);
                    onChange("", "");
                  }}
                  disabled={uploading}
                  aria-label="Remove image"
                >
                  <Trash2 />
                </Button>
              </div>
              <span className="hidden rounded-full bg-black/40 px-2 py-1 text-[10px] text-white/80 sm:block">
                Drop a file to replace
              </span>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={openPicker}
            className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-card shadow-sm">
              {kind === "avatar" ? (
                <ImageIcon className="h-5 w-5" />
              ) : (
                <UploadCloud className="h-5 w-5" />
              )}
            </span>
            {kind === "avatar" ? (
              <span className="text-[11px] font-medium">Upload</span>
            ) : (
              <>
                <span className="text-sm font-medium">Drag and drop an image</span>
                <span className="text-xs">or click to browse · JPG, PNG, WebP</span>
              </>
            )}
          </button>
        )}

        {uploading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-background/75 backdrop-blur-sm">
            <span className="flex items-center gap-2 text-sm font-medium">
              <Loader2 className="h-4 w-4 animate-spin" /> Uploading…
            </span>
          </div>
        ) : null}
      </div>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
