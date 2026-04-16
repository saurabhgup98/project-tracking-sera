import type { WithId } from "mongodb";

export type VisitDoc = {
  appId: string;
  sessionId: string;
  visitorId: string;
  ipHash: string;
  userAgent: string;
  referrer: string;
  landingPage: string;
  timezone?: string;
  screen?: string;
  firstSeenAt: Date;
  lastSeenAt: Date;
};

export type EventDoc = {
  appId: string;
  sessionId: string;
  visitorId: string;
  eventName: string;
  path: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
};

export type VisitWithId = WithId<VisitDoc>;
export type EventWithId = WithId<EventDoc>;
