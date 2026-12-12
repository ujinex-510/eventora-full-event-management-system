/**
 * EVENTORA End-to-End QA & Security Verification Suite
 * Exercises live HTTP routes, SQLite ACID transactions, RBAC, SmartFlow waitlist, and QR check-in.
 */
import assert from "node:assert/strict";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3099";

class ClientSession {
  constructor(name) {
    this.name = name;
    this.cookie = "";
  }

  async request(path, options = {}) {
    const headers = {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(this.cookie ? { Cookie: this.cookie } : {}),
      ...(options.headers || {}),
    };
    const res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers,
      redirect: "manual",
    });

    const setCookie = res.headers.get("set-cookie");
    if (setCookie) {
      const pair = setCookie.split(";")[0];
      if (pair.includes("=")) {
        this.cookie = pair;
      }
    }
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      // HTML or CSV response
    }
    return { status: res.status, text, json, headers: res.headers };
  }
}

async function run() {
  console.log(`Running EVENTORA QA & Security tests against ${BASE_URL}...`);

  // 1. Public pages load 200 and contain zero demo disclaimers
  for (const route of ["/", "/events", "/about", "/contact", "/login", "/register"]) {
    const res = await fetch(`${BASE_URL}${route}`);
    assert.equal(res.status, 200, `Public route ${route} should return 200`);
    const html = await res.text();
    assert.ok(!html.includes("Demo Sandbox"), `Route ${route} must not contain Demo Sandbox banner`);
    if (route === "/login") {
      assert.ok(html.includes("Continue with Google"), "Login page must include Google option");
    }
    if (route === "/register") {
      assert.ok(html.includes("Sign up with Google"), "Register page must include Google option");
    }
  }
  const googleStart = await fetch(`${BASE_URL}/api/auth/google?intent=login`, { redirect: "manual" });
  assert.equal(googleStart.status, 307, "Google OAuth start route must redirect cleanly");
  console.log("PASS: Public pages, Google OAuth UI/routes, and zero demo banners verified");

  // 2. Unauthenticated security checks
  const anon = new ClientSession("anon");
  const unauthEvent = await anon.request("/api/events", {
    method: "POST",
    body: JSON.stringify({ title: "Illegal" }),
  });
  assert.equal(unauthEvent.status, 401, "Unauthenticated POST /api/events must return 401");

  const unauthDashboard = await anon.request("/dashboard");
  assert.equal(unauthDashboard.status, 307, "Unauthenticated /dashboard must redirect");
  console.log("PASS: Unauthenticated boundaries enforced");

  // 3. Participant signup + login + browse + register + duplicate prevention
  const newUser = new ClientSession("new-participant");
  const uniqueEmail = `qa-${Date.now()}@nit-tech.edu`;
  const signup = await newUser.request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      full_name: "QA Tester",
      email: uniqueEmail,
      password: "Password123!",
      role: "participant",
      organization: "QA University",
    }),
  });
  assert.equal(signup.status, 201, "Participant signup must return 201");

  const discovery = await newUser.request("/api/events?q=Apex");
  assert.equal(discovery.status, 200);
  assert.ok(discovery.json.events.length >= 1, "Search should locate Apex event");
  const apexEvent = discovery.json.events[0];

  const regRes = await newUser.request("/api/registrations", {
    method: "POST",
    body: JSON.stringify({
      event_id: apexEvent.id,
      organization: "QA University",
      notes: "Automated test seat",
    }),
  });
  assert.equal(regRes.status, 201, "Participant should confirm registration");
  assert.equal(regRes.json.status, "confirmed");
  assert.ok(regRes.json.ticket_code?.startsWith("EVT-"), "Opaque QR code must be issued");

  // Duplicate registration must fail
  const dupRes = await newUser.request("/api/registrations", {
    method: "POST",
    body: JSON.stringify({ event_id: apexEvent.id }),
  });
  assert.equal(dupRes.status, 400, "Duplicate registration must be blocked");
  console.log("PASS: Participant signup, discovery, SmartPass issuance & duplicate block");

  // 4. Security: Participant cannot create events, access organiser CSV, or verify check-in
  const partCreate = await newUser.request("/api/events", {
    method: "POST",
    body: JSON.stringify({ title: "Blocked" }),
  });
  assert.equal(partCreate.status, 403, "Participant cannot create events (403)");

  const partCsv = await newUser.request("/api/registrations/export");
  assert.equal(partCsv.status, 403, "Participant cannot export CSV (403)");

  const partCheckin = await newUser.request("/api/check-in", {
    method: "POST",
    body: JSON.stringify({ ticket_code: regRes.json.ticket_code }),
  });
  assert.equal(partCheckin.status, 403, "Participant cannot check in tickets (403)");

  const partOrgPage = await newUser.request("/organiser");
  assert.ok(
    partOrgPage.text.includes("Organiser Access Required") || partOrgPage.status === 403,
    `Participant visiting /organiser must see 403 boundary (got status=${partOrgPage.status})`
  );
  console.log("PASS: Participant blocked from Organiser APIs & pages");

  // 5. SmartFlow Capacity + FIFO Waitlist Auto-Promotion test
  const kabir = new ClientSession("kabir");
  const kabirLogin = await kabir.request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: "kabir@iiit-lab.edu",
      password: "Eventora!2026",
    }),
  });
  assert.equal(kabirLogin.status, 200, "Kabir login must succeed");

  const cancelRes = await kabir.request(
    "/api/registrations/33333333-3333-4333-8333-333333333304/cancel",
    { method: "POST" }
  );
  assert.equal(cancelRes.status, 200, "Kabir cancellation must succeed");
  assert.equal(
    cancelRes.json.promoted_registration_id,
    "33333333-3333-4333-8333-333333333307",
    "Waitlisted participant Aarav must be automatically promoted!"
  );

  // Organiser login via real email + password
  const org = new ClientSession("organiser");
  const orgLogin = await org.request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: "priya@horizonguild.org",
      password: "Eventora!2026",
    }),
  });
  assert.equal(orgLogin.status, 200, "Organiser email/password login must succeed");

  // Cancelled ticket cannot check in
  const cancelledCheckin = await org.request("/api/check-in", {
    method: "POST",
    body: JSON.stringify({ ticket_code: "EVT-B771-33E8-9A12-04F6" }),
  });
  assert.equal(cancelledCheckin.status, 400, "Cancelled ticket check-in must be blocked");
  console.log("PASS: SmartFlow FIFO waitlist auto-promotion & cancelled ticket block");

  // 6. Organiser Create Draft -> Publish -> Approve -> Export CSV -> Check-In -> Duplicate Check-In Block
  const draftRes = await org.request("/api/events", {
    method: "POST",
    body: JSON.stringify({
      title: "QA Security Workshop",
      short_description: "Verifying draft, publish, and check-in workflows end-to-end.",
      description:
        "Comprehensive automated verification of the organiser event creation pipeline.",
      category: "Workshop",
      event_mode: "hybrid",
      venue: "Lab 101",
      start_at: new Date(Date.now() + 5 * 86400000).toISOString(),
      end_at: new Date(Date.now() + 6 * 86400000).toISOString(),
      registration_deadline: new Date(Date.now() + 4 * 86400000).toISOString(),
      capacity: 25,
      waitlist_enabled: true,
      approval_required: false,
      publication_status: "draft",
      contact_email: "priya@horizonguild.org",
    }),
  });
  assert.equal(draftRes.status, 201, "Draft creation must succeed");
  const createdId = draftRes.json.event.id;

  const pubRes = await org.request(`/api/events/${createdId}`, {
    method: "PATCH",
    body: JSON.stringify({ publication_status: "published" }),
  });
  assert.equal(pubRes.status, 200);
  assert.equal(pubRes.json.event.publication_status, "published");

  // Approve Aarav's pending registration on Algorhythm
  const approveRes = await org.request(
    "/api/registrations/33333333-3333-4333-8333-333333333308/review",
    {
      method: "POST",
      body: JSON.stringify({ decision: "approve" }),
    }
  );
  assert.equal(approveRes.status, 200);
  assert.equal(approveRes.json.status, "confirmed");

  // CSV Export
  const csvRes = await org.request("/api/registrations/export");
  assert.equal(csvRes.status, 200);
  assert.ok(csvRes.text.includes("Participant Name,Email"), "CSV header must be present");

  // Valid QR check-in + Duplicate block + Invalid ticket block
  const validCheckIn = await org.request("/api/check-in", {
    method: "POST",
    body: JSON.stringify({ ticket_code: regRes.json.ticket_code }),
  });
  assert.equal(validCheckIn.status, 200, "Valid QR SmartPass check-in must succeed");

  const dupCheckIn = await org.request("/api/check-in", {
    method: "POST",
    body: JSON.stringify({ ticket_code: regRes.json.ticket_code }),
  });
  assert.equal(dupCheckIn.status, 400, "Duplicate QR check-in must be blocked");

  const invalidCheckIn = await org.request("/api/check-in", {
    method: "POST",
    body: JSON.stringify({ ticket_code: "EVT-0000-FAKE-0000-0000" }),
  });
  assert.equal(invalidCheckIn.status, 400, "Invalid QR code must be rejected");
  console.log("PASS: Organiser event lifecycle, approval, CSV export, and QR check-in guards");

  // 7. Organiser isolation: Org1 cannot edit Org2's event (Solstice)
  const crossEdit = await org.request("/api/events/22222222-2222-4222-8222-222222222205", {
    method: "PATCH",
    body: JSON.stringify({ publication_status: "unpublished" }),
  });
  assert.equal(crossEdit.status, 403, "Organiser cannot modify another organiser's event");

  // 8. Admin moderation via real email/password login
  const admin = new ClientSession("admin");
  const adminLogin = await admin.request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: "admin@eventora.app",
      password: "Eventora!2026",
    }),
  });
  assert.equal(adminLogin.status, 200, "Admin email/password login must succeed");

  const suspend = await admin.request(`/api/events/${createdId}`, {
    method: "PATCH",
    body: JSON.stringify({ publication_status: "suspended" }),
  });
  assert.equal(suspend.status, 200);
  assert.equal(suspend.json.event.publication_status, "suspended");
  console.log("PASS: Organiser isolation & Super Admin moderation verified");

  console.log("ALL QA & SECURITY TESTS PASSED SUCCESSFULLY!");
}

run().catch((err) => {
  console.error("QA SUITE FAILED:", err);
  process.exit(1);
});
