import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { publishAnnouncementRecord } from "@/lib/repository";
import { announcementSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const actor = await requireUser(["organiser", "admin"]);
    const body = await req.json();
    const parsed = announcementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid announcement payload" },
        { status: 400 }
      );
    }
    const announcement = await publishAnnouncementRecord(parsed.data, actor);
    return NextResponse.json({ announcement }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to publish announcement";
    const status =
      msg === "AUTH_REQUIRED"
        ? 401
        : msg.includes("Forbidden") || msg === "FORBIDDEN"
          ? 403
          : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
