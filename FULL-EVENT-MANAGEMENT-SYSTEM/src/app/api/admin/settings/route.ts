import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { updatePlatformSettingsByAdmin } from "@/lib/repository";
import { platformSettingsSchema } from "@/lib/validation";

export async function PATCH(req: Request) {
  try {
    const actor = await requireUser(["admin"]);
    const body = await req.json();
    const parsed = platformSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid platform settings" },
        { status: 400 }
      );
    }
    const settings = await updatePlatformSettingsByAdmin(parsed.data, actor);
    return NextResponse.json({ settings });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to save settings";
    const status = msg === "AUTH_REQUIRED" ? 401 : msg === "FORBIDDEN" || msg.includes("Forbidden") ? 403 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
