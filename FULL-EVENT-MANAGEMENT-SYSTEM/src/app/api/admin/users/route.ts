import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { updateUserRoleByAdmin } from "@/lib/repository";

const roleSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(["participant", "organiser", "admin"]),
});

export async function PATCH(req: Request) {
  try {
    const actor = await requireUser(["admin"]);
    const body = await req.json();
    const parsed = roleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid user role update" }, { status: 400 });
    }
    const updated = await updateUserRoleByAdmin(
      parsed.data.userId,
      parsed.data.role,
      actor
    );
    return NextResponse.json({ profile: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update role";
    const status = msg === "AUTH_REQUIRED" ? 401 : msg === "FORBIDDEN" || msg.includes("Forbidden") ? 403 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
