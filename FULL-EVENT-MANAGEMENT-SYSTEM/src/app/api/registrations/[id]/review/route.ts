import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { reviewRegistrationRecord } from "@/lib/repository";

const reviewSchema = z.object({
  decision: z.enum(["approve", "reject"]),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requireUser(["organiser", "admin"]);
    const { id } = await context.params;
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid review decision" }, { status: 400 });
    }
    const result = await reviewRegistrationRecord(id, parsed.data.decision, actor);
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Review failed";
    const status =
      msg === "AUTH_REQUIRED"
        ? 401
        : msg.includes("Forbidden") || msg === "FORBIDDEN"
          ? 403
          : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
