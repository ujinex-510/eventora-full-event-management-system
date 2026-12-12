import { EventsDiscoveryClient } from "@/components/events-discovery-client";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentUser } from "@/lib/auth";
import { listPublishedEvents } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function ExploreEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;
  const initialCategory = params.category || "all";

  const [user, initialEvents] = await Promise.all([
    getCurrentUser(),
    listPublishedEvents({
      category: initialCategory !== "all" ? initialCategory : undefined,
      sort: "upcoming",
    }),
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader user={user} />

      <section className="vignette-canvas text-white py-12 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#F4A8C7]">
            Event Discovery Index
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">
            Explore Live Opportunities
          </h1>
          <p className="text-sm text-white/80 max-w-2xl mt-2">
            Search verified campus hackathons, engineering summits, workshops, cultural
            festivals, and founder clinics—each backed by live SmartFlow seat telemetry.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10">
        <EventsDiscoveryClient
          initialEvents={initialEvents}
          initialCategory={initialCategory}
        />
      </main>

      <SiteFooter />
    </div>
  );
}
