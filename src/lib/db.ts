import mongoose from "mongoose";
import { getEnv } from "@/lib/env";

type Cached = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalForMongoose = globalThis as unknown as {
  __eventAccessMongoose?: Cached;
};

const cached: Cached =
  globalForMongoose.__eventAccessMongoose ?? { conn: null, promise: null };

globalForMongoose.__eventAccessMongoose = cached;

export function isDatabaseConfigured(): boolean {
  return Boolean(getEnv("MONGODB_URI"));
}

export async function dbConnect(): Promise<typeof mongoose> {
  if (cached.conn) return cached.conn;

  const uri = getEnv("MONGODB_URI");
  if (!uri) {
    throw new DatabaseNotConfiguredError();
  }

  if (!cached.promise) {
    mongoose.set("strictQuery", true);
    cached.promise = mongoose.connect(uri, {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("Database is not configured. Set MONGODB_URI in your environment.");
    this.name = "DatabaseNotConfiguredError";
  }
}
