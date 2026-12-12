import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { setEventPublicationStatus, updateEventRecord } from "@/lib/repository";
import type { PublicationStatus } from "@/lib/types";
import { eventSchema } from "@/lib/validation";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireUser(["organiser", "admin"]);
    const { id } = await context.params;
    const body = await req.json();

    if (body && typeof body.publication_status === "string" && Object.keys(body).length === 1) {
      const allowed: PublicationStatus[] = ["draft", "published", "unpublished", "suspended"];
      if (!allowed.includes(body.publication_status as PublicationStatus)) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      }
      const updated = await setEventPublicationStatus(
        id,
        body.publication_status as PublicationStatus,
        actor
      );
      return NextResponse.json({ event: updated });
    }

    const parsed = eventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid event payload" },
        { status: 400 }
      );
    }

    const updated = await updateEventRecord(id, parsed.data, actor);
    return NextResponse.json({ event: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update event";
    const status =
      msg === "AUTH_REQUIRED"
        ? 401
        : msg.includes("Forbidden") || msg === "FORBIDDEN" || msg.includes("Only Super Admins")
          ? 403
          : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
