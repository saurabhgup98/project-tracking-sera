import { NextResponse } from "next/server";
import { ensureIndexes, getDb } from "@/lib/db";
import type { EventDoc, VisitDoc } from "@/lib/tracking";

export async function GET(
  request: Request,
  context: { params: Promise<{ sessionId: string }> },
) {
  try {
    await ensureIndexes();
    const db = await getDb();
    const events = db.collection<EventDoc>("events");
    const visits = db.collection<VisitDoc>("visits");

    const { sessionId } = await context.params;
    const url = new URL(request.url);
    const appId = url.searchParams.get("appId") ?? "personal-portfolio-main";

    const [visit, sessionEvents] = await Promise.all([
      visits.findOne({ appId, sessionId }),
      events.find({ appId, sessionId }).sort({ createdAt: 1 }).toArray(),
    ]);

    if (!visit) {
      return NextResponse.json(
        { ok: false, message: "Session not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      ok: true,
      visit: {
        sessionId: visit.sessionId,
        visitorId: visit.visitorId,
        landingPage: visit.landingPage,
        referrer: visit.referrer,
        firstSeenAt: visit.firstSeenAt,
        lastSeenAt: visit.lastSeenAt,
      },
      events: sessionEvents.map((event) => ({
        id: event._id.toString(),
        eventName: event.eventName,
        path: event.path,
        metadata: event.metadata ?? {},
        createdAt: event.createdAt,
      })),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: error instanceof Error ? error.message : "Unexpected error",
      },
      { status: 500 },
    );
  }
}