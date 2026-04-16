import crypto from "node:crypto";
import { env } from "@/lib/env";

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function hashIp(ip: string): string {
  return sha256(`${env.ipHashSalt}:${ip}`);
}
