import { NextResponse } from "next/server";
import { ensureIndexes, getDb } from "@/lib/db";
import type { VisitDoc } from "@/lib/tracking";

export async function GET(request: Request) {
  try {
    await ensureIndexes();
    const db = await getDb();
    const visits = db.collection<VisitDoc>("visits");
    const events = db.collection("events");

    const url = new URL(request.url);
    const appId = url.searchParams.get("appId") ?? "personal-portfolio-main";

    const now = new Date();
    const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [unique24h, unique7d, unique30d, sessions, topEvents, recentVisits] =
      await Promise.all([
        visits.distinct("visitorId", { appId, firstSeenAt: { $gte: dayAgo } }),
        visits.distinct("visitorId", { appId, firstSeenAt: { $gte: weekAgo } }),
        visits.distinct("visitorId", { appId, firstSeenAt: { $gte: monthAgo } }),
        visits.countDocuments({ appId }),
        events
          .aggregate([
            { $match: { appId } },
            { $group: { _id: "$eventName", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 },
          ])
          .toArray(),
        visits
          .find({ appId })
          .sort({ lastSeenAt: -1 })
          .limit(20)
          .toArray(),
      ]);

    return NextResponse.json({
      ok: true,
      appId,
      uniqueVisitors: {
        last24Hours: unique24h.length,
        last7Days: unique7d.length,
        last30Days: unique30d.length,
      },
      totalSessions: sessions,
      topEvents: topEvents.map((item) => ({
        eventName: String(item._id),
        count: item.count,
      })),
      recentVisits: recentVisits.map((visit) => ({
        id: visit._id.toString(),
        sessionId: visit.sessionId,
        visitorId: visit.visitorId,
        landingPage: visit.landingPage,
        referrer: visit.referrer,
        firstSeenAt: visit.firstSeenAt,
        lastSeenAt: visit.lastSeenAt,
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
