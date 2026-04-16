import { Resend } from "resend";
import { getRequiredEnv } from "@/lib/env";

type VisitAlertPayload = {
  appId: string;
  sessionId: string;
  path: string;
  referrer: string;
  userAgent: string;
  ipHash: string;
  visitedAt: Date;
};

export async function sendVisitAlert(payload: VisitAlertPayload) {
  const resend = new Resend(getRequiredEnv("RESEND_API_KEY"));
  const subject = `New visit detected: ${payload.appId}`;
  const lines = [
    `App: ${payload.appId}`,
    `Time (UTC): ${payload.visitedAt.toISOString()}`,
    `Path: ${payload.path}`,
    `Referrer: ${payload.referrer || "direct"}`,
    `Session ID: ${payload.sessionId}`,
    `IP Hash: ${payload.ipHash}`,
    `User Agent: ${payload.userAgent || "unknown"}`,
  ];

  await resend.emails.send({
    from: getRequiredEnv("EMAIL_FROM"),
    to: getRequiredEnv("EMAIL_TO"),
    subject,
    text: lines.join("\n"),
  });
}
