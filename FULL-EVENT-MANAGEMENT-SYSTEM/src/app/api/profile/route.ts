import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { updateUserProfile } from "@/lib/repository";
import { profileUpdateSchema } from "@/lib/validation";

export async function PATCH(req: Request) {
  try {
    const actor = await requireUser();
    const body = await req.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile data" },
        { status: 400 }
      );
    }
    const profile = await updateUserProfile(actor.id, parsed.data);
    return NextResponse.json({ profile });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Profile update failed";
    return NextResponse.json({ error: msg }, { status: msg === "AUTH_REQUIRED" ? 401 : 400 });
  }
}
