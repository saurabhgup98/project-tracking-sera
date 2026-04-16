import { z } from "zod";

const nonEmpty = z.string().trim().min(1);

export const trackVisitSchema = z.object({
  appId: nonEmpty,
  sessionId: nonEmpty,
  visitorId: nonEmpty,
  path: z.string().trim().default("/"),
  referrer: z.string().trim().optional(),
  timezone: z.string().trim().optional(),
  screen: z.string().trim().optional(),
  eventAt: z.string().datetime().optional(),
});

export const trackEventSchema = z.object({
  appId: nonEmpty,
  sessionId: nonEmpty,
  visitorId: nonEmpty,
  eventName: nonEmpty,
  path: z.string().trim().default("/"),
  metadata: z.record(z.string(), z.unknown()).optional(),
  eventAt: z.string().datetime().optional(),
});

export type TrackVisitInput = z.infer<typeof trackVisitSchema>;
export type TrackEventInput = z.infer<typeof trackEventSchema>;
