import crypto from "crypto";
import { NextResponse } from "next/server";
import { getLocalDb } from "@/lib/local-db";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { contactSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid inquiry details" },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      const db = getLocalDb();
      db.prepare(
        `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata, created_at)
         VALUES (?, NULL, 'support.inquiry_submitted', 'contact', ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        parsed.data.email,
        JSON.stringify({ topic: parsed.data.topic, name: parsed.data.name }),
        new Date().toISOString()
      );
    }

    return NextResponse.json({
      ok: true,
      ticketRef: `SUP-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
    });
  } catch {
    return NextResponse.json({ error: "Failed to submit inquiry" }, { status: 400 });
  }
}
