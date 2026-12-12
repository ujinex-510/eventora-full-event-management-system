import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { registerForEvent } from "@/lib/repository";
import { registrationFormSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const actor = await requireUser();
    const body = await req.json();
    const parsed = registrationFormSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration request" },
        { status: 400 }
      );
    }
    const result = await registerForEvent(parsed.data, actor);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Registration failed";
    const status = msg === "AUTH_REQUIRED" ? 401 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
