import Link from "next/link";
import { ensureIndexes, getDb } from "@/lib/db";
import type { EventDoc, VisitDoc } from "@/lib/tracking";

export const dynamic = "force-dynamic";

type HomeProps = {
  searchParams: Promise<{ appId?: string }>;
};

export default async function Home({ searchParams }: HomeProps) {
  // Next.js React purity lint flags Date.now in server components.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  await ensureIndexes();
  const db = await getDb();
  const appId = (await searchParams).appId ?? "personal-portfolio-main";

  const visits = db.collection<VisitDoc>("visits");
  const events = db.collection<EventDoc>("events");

  const dayAgo = new Date(now - 24 * 60 * 60 * 1000);
  const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
  const monthAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

  const [unique24h, unique7d, unique30d, totalSessions, topEvents, recentVisits] =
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
          { $limit: 6 },
        ])
        .toArray(),
      visits.find({ appId }).sort({ lastSeenAt: -1 }).limit(15).toArray(),
    ]);

  return (
    <main className="mx-auto w-full max-w-6xl p-6 md:p-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-red-500">Web Tracking Sera</h1>
          <p className="text-sm text-zinc-600">
            Live visitor stats for <span className="font-medium">{appId}</span>
          </p>
        </div>
      </div>

      <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Unique (24h)" value={unique24h.length} />
        <MetricCard label="Unique (7d)" value={unique7d.length} />
        <MetricCard label="Unique (30d)" value={unique30d.length} />
        <MetricCard label="Total Sessions" value={totalSessions} />
      </section>

      <section className="mb-8 grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="mb-3 text-lg font-medium">Top Events</h2>
          <ul className="space-y-2 text-sm">
            {topEvents.length === 0 && <li>No events yet.</li>}
            {topEvents.map((event) => (
              <li key={String(event._id)} className="flex justify-between">
                <span>{String(event._id)}</span>
                <span className="font-semibold">{event.count}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="mb-3 text-lg font-medium">Tracked Apps</h2>
          <p className="mb-3 text-sm text-zinc-600">
            Change app using query param: <code>?appId=personal-portfolio-main</code>
          </p>
          <ul className="space-y-2 text-sm">
            <li>- personal-portfolio-main</li>
            <li>- food-delivery-app (future)</li>
            <li>- todo-app (future)</li>
          </ul>
        </div>
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="mb-3 text-lg font-medium">Recent Sessions</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b">
                <th className="p-2">Session</th>
                <th className="p-2">Landing Page</th>
                <th className="p-2">Referrer</th>
                <th className="p-2">Last Seen</th>
              </tr>
            </thead>
            <tbody>
              {recentVisits.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-2">
                    No tracked sessions yet.
                  </td>
                </tr>
              )}
              {recentVisits.map((visit) => (
                <tr key={visit._id.toString()} className="border-b">
                  <td className="p-2">
                    <Link
                      className="text-blue-600 underline"
                      href={`/session/${visit.sessionId}?appId=${encodeURIComponent(appId)}`}
                    >
                      {visit.sessionId.slice(0, 10)}...
                    </Link>
                  </td>
                  <td className="p-2">{visit.landingPage}</td>
                  <td className="p-2">{visit.referrer || "direct"}</td>
                  <td className="p-2">{visit.lastSeenAt.toISOString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4">
      <div className="text-sm text-zinc-600">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
}
