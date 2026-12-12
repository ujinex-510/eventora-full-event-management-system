import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { cancelRegistrationRecord } from "@/lib/repository";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireUser();
    const { id } = await context.params;
    const result = await cancelRegistrationRecord(id, actor);
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Cancellation failed";
    const status =
      msg === "AUTH_REQUIRED"
        ? 401
        : msg.includes("Forbidden") || msg === "FORBIDDEN"
          ? 403
          : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
