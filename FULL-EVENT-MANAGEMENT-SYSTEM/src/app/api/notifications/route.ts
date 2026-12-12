import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { listUserNotifications, markNotificationsRead } from "@/lib/repository";

export async function GET() {
  try {
    const actor = await requireUser();
    const data = await listUserNotifications(actor.id);
    return NextResponse.json(data);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to load notifications";
    return NextResponse.json({ error: msg }, { status: msg === "AUTH_REQUIRED" ? 401 : 400 });
  }
}

export async function PATCH(req: Request) {
  try {
    const actor = await requireUser();
    const body = await req.json().catch(() => ({}));
    await markNotificationsRead(actor.id, body?.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update notifications";
    return NextResponse.json({ error: msg }, { status: msg === "AUTH_REQUIRED" ? 401 : 400 });
  }
}
