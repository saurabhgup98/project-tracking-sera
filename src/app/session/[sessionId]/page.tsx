import Link from "next/link";
import { notFound } from "next/navigation";
import { ensureIndexes, getDb } from "@/lib/db";
import type { EventDoc, VisitDoc } from "@/lib/tracking";

export const dynamic = "force-dynamic";

type SessionPageProps = {
  params: Promise<{ sessionId: string }>;
  searchParams: Promise<{ appId?: string }>;
};

export default async function SessionPage({
  params,
  searchParams,
}: SessionPageProps) {
  await ensureIndexes();
  const db = await getDb();
  const visits = db.collection<VisitDoc>("visits");
  const events = db.collection<EventDoc>("events");

  const { sessionId } = await params;
  const appId = (await searchParams).appId ?? "personal-portfolio-main";

  const [visit, sessionEvents] = await Promise.all([
    visits.findOne({ appId, sessionId }),
    events.find({ appId, sessionId }).sort({ createdAt: 1 }).toArray(),
  ]);

  if (!visit) {
    notFound();
  }

  return (
    <main className="mx-auto w-full max-w-4xl p-6 md:p-10">
      <Link className="mb-5 inline-block text-blue-600 underline" href={`/?appId=${appId}`}>
        Back to dashboard
      </Link>
      <h1 className="text-2xl font-semibold">Session {sessionId}</h1>
      <p className="mb-4 text-sm text-zinc-600">
        App: {appId} | Visitor: {visit.visitorId}
      </p>

      <div className="mb-6 rounded-lg border border-zinc-200 bg-white p-4 text-sm">
        <div>Landing page: {visit.landingPage}</div>
        <div>Referrer: {visit.referrer || "direct"}</div>
        <div>First seen: {visit.firstSeenAt.toISOString()}</div>
        <div>Last seen: {visit.lastSeenAt.toISOString()}</div>
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="mb-3 text-lg font-medium">What user viewed</h2>
        <ul className="space-y-2 text-sm">
          {sessionEvents.length === 0 && <li>No events recorded.</li>}
          {sessionEvents.map((event) => (
            <li key={event._id.toString()} className="rounded border border-zinc-100 p-2">
              <div className="font-medium">{event.eventName}</div>
              <div>Path: {event.path}</div>
              <div>At: {event.createdAt.toISOString()}</div>
              {event.metadata && Object.keys(event.metadata).length > 0 && (
                <pre className="mt-2 overflow-auto rounded bg-zinc-100 p-2 text-xs">
                  {JSON.stringify(event.metadata, null, 2)}
                </pre>
              )}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
