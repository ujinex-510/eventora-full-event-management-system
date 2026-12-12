import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { createEventRecord, listPublishedEvents } from "@/lib/repository";
import { eventSchema } from "@/lib/validation";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const events = await listPublishedEvents({
      q: searchParams.get("q") ?? undefined,
      category: searchParams.get("category") ?? undefined,
      mode: searchParams.get("mode") ?? undefined,
      location: searchParams.get("location") ?? undefined,
      availability:
        (searchParams.get("availability") as "all" | "open" | "waitlist") ?? "all",
      dateWindow:
        (searchParams.get("dateWindow") as "all" | "week" | "month") ?? "all",
      sort: (searchParams.get("sort") as "upcoming" | "popular") ?? "upcoming",
    });
    return NextResponse.json({ events });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load events" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const actor = await requireUser(["organiser", "admin"]);
    const body = await req.json();
    const parsed = eventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid event payload" },
        { status: 400 }
      );
    }
    const created = await createEventRecord(parsed.data, actor);
    return NextResponse.json({ event: created }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to create event";
    const status = msg === "AUTH_REQUIRED" ? 401 : msg.includes("Forbidden") || msg === "FORBIDDEN" ? 403 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
