/**
 * Reproducible Supabase Seed Script for EVENTORA
 * Usage:
 *   1. Apply supabase/migrations/001_schema.sql and 002_rls_and_functions.sql in Supabase SQL Editor.
 *   2. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.
 *   3. Run: npx tsx scripts/seed-supabase.ts
 */
import { createClient } from "@supabase/supabase-js";
import { createInitialSeedData, DEFAULT_SEED_PASSWORD } from "../src/lib/seed-data";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
    process.exit(1);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const seed = createInitialSeedData("unused-supabase-auth-hash");
  const idMap = new Map<string, string>();

  console.log("Seeding Auth users & profiles...");
  for (const profile of seed.profiles) {
    const { data: listData } = await supabase.auth.admin.listUsers();
    const existing = listData.users.find((u) => u.email === profile.email);
    let authId = existing?.id;

    if (!authId) {
      const { data: created, error } = await supabase.auth.admin.createUser({
        email: profile.email,
        password: DEFAULT_SEED_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: profile.full_name, role: profile.role },
      });
      if (error) throw error;
      authId = created.user.id;
    }

    idMap.set(profile.id, authId);

    const { error: profErr } = await supabase.from("profiles").upsert({
      id: authId,
      full_name: profile.full_name,
      email: profile.email,
      role: profile.role,
      organization: profile.organization,
      bio: profile.bio,
    });
    if (profErr) throw profErr;
  }

  console.log("Seeding events...");
  for (const ev of seed.events) {
    const { error } = await supabase.from("events").upsert({
      ...ev,
      organiser_id: idMap.get(ev.organiser_id) ?? ev.organiser_id,
    });
    if (error) throw error;
  }

  console.log("Seeding registrations & tickets...");
  for (const reg of seed.registrations) {
    const { error } = await supabase.from("registrations").upsert({
      ...reg,
      participant_id: idMap.get(reg.participant_id) ?? reg.participant_id,
    });
    if (error) throw error;
  }

  for (const ticket of seed.tickets) {
    const { error } = await supabase.from("tickets").upsert(ticket);
    if (error) throw error;
  }

  for (const ann of seed.announcements) {
    const { error } = await supabase.from("announcements").upsert({
      ...ann,
      organiser_id: idMap.get(ann.organiser_id) ?? ann.organiser_id,
    });
    if (error) throw error;
  }

  console.log("EVENTORA Supabase seed completed successfully!");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
