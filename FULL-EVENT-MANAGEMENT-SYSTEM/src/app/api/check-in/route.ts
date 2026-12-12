import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { verifyAndCheckInTicket } from "@/lib/repository";
import { checkInSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const actor = await requireUser(["organiser", "admin"]);
    const body = await req.json();
    const parsed = checkInSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid QR SmartPass code" },
        { status: 400 }
      );
    }
    const result = await verifyAndCheckInTicket(parsed.data.ticket_code, actor);
    return NextResponse.json({ result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Check-in verification failed";
    const status =
      msg === "AUTH_REQUIRED"
        ? 401
        : msg.includes("Unauthorised") || msg === "FORBIDDEN"
          ? 403
          : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
