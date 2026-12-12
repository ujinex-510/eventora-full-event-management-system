import type {
  AnnouncementRecord,
  AuditLogRecord,
  CheckInRecord,
  EventRecord,
  NotificationRecord,
  PlatformSettings,
  Profile,
  RegistrationRecord,
  TicketRecord,
} from "./types";

export const DEFAULT_SEED_PASSWORD = "Eventora!2026";

export const SEEDED_ACCOUNTS = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    full_name: "Aarav Mehta",
    email: "aarav@nit-tech.edu",
    role: "participant" as const,
    organization: "National Institute of Technology",
    bio: "Computer Science junior exploring distributed systems, hackathons, and developer communities.",
    avatar_url: null,
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    full_name: "Priya Nair",
    email: "priya@horizonguild.org",
    role: "organiser" as const,
    organization: "Horizon Campus Tech Guild",
    bio: "Lead technical event architect managing hackathons, engineering summits, and campus cohorts.",
    avatar_url: null,
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    full_name: "Rohan Kulkarni",
    email: "admin@eventora.app",
    role: "admin" as const,
    organization: "EVENTORA Trust & Operations",
    bio: "Platform governance lead overseeing safety, role permissions, and operational reliability.",
    avatar_url: null,
  },
];

export const EVENT_CATEGORIES = [
  "Technology Conference",
  "College Hackathon",
  "Coding Competition",
  "Workshop",
  "Cultural Festival",
  "Entrepreneurship",
  "Career Development",
  "Networking",
] as const;

function addDays(baseMs: number, days: number, hour = 10, minute = 0): string {
  const d = new Date(baseMs + days * 86400000);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export interface InitialSeedData {
  profiles: Profile[];
  passwords: Record<string, string>;
  events: EventRecord[];
  registrations: RegistrationRecord[];
  tickets: TicketRecord[];
  announcements: AnnouncementRecord[];
  notifications: NotificationRecord[];
  check_ins: CheckInRecord[];
  audit_logs: AuditLogRecord[];
  settings: PlatformSettings;
}

export function createInitialSeedData(defaultPasswordHash: string): InitialSeedData {
  const now = Date.now();
  const org1 = "11111111-1111-4111-8111-111111111102";
  const org2 = "11111111-1111-4111-8111-111111111104";
  const p1 = "11111111-1111-4111-8111-111111111101";
  const p2 = "11111111-1111-4111-8111-111111111105";
  const p3 = "11111111-1111-4111-8111-111111111106";
  const p4 = "11111111-1111-4111-8111-111111111107";
  const admin = "11111111-1111-4111-8111-111111111103";

  const profiles: Profile[] = [
    ...SEEDED_ACCOUNTS.map((a, idx) => ({
      ...a,
      created_at: addDays(now, -30 + idx),
    })),
    {
      id: org2,
      full_name: "Ananya Verma",
      email: "ananya@founderscollective.org",
      role: "organiser",
      organization: "Founders & Cultural Collective",
      bio: "Community strategist running founder mixers, design sprints, and annual campus fests.",
      avatar_url: null,
      created_at: addDays(now, -25),
    },
    {
      id: p2,
      full_name: "Kabir Sharma",
      email: "kabir@iiit-lab.edu",
      role: "participant",
      organization: "IIIT Innovation Lab",
      bio: "Full-stack builder and competitive programmer.",
      avatar_url: null,
      created_at: addDays(now, -20),
    },
    {
      id: p3,
      full_name: "Meera Iyer",
      email: "meera@apexdesign.org",
      role: "participant",
      organization: "Apex Design Society",
      bio: "Product designer focused on accessibility and civic tech.",
      avatar_url: null,
      created_at: addDays(now, -18),
    },
    {
      id: p4,
      full_name: "Siddharth Rao",
      email: "siddharth@state-eng.edu",
      role: "participant",
      organization: "State Engineering University",
      bio: "AI systems researcher and club coordinator.",
      avatar_url: null,
      created_at: addDays(now, -14),
    },
  ];

  const passwords: Record<string, string> = {};
  for (const prof of profiles) {
    passwords[prof.id] = defaultPasswordHash;
  }

  const events: EventRecord[] = [
    {
      id: "22222222-2222-4222-8222-222222222201",
      organiser_id: org1,
      title: "Apex Systems & Cloud Architecture Summit 2027",
      slug: "apex-systems-cloud-summit",
      short_description:
        "Two-day flagship engineering conference exploring distributed databases, edge runtimes, and resilient infrastructure.",
      description:
        "Join 120+ systems engineers, university researchers, and cloud architects for deep-dive technical keynotes, live architecture teardowns, and interactive birds-of-a-feather sessions. Every session is designed around practical production postmortems and scalable system design.\n\nHighlights include live latency benchmarks, zero-downtime migration case studies, and direct mentorship roundtables with principal engineers.",
      category: "Technology Conference",
      cover_image: "/covers/tech-conference.svg",
      event_mode: "hybrid",
      venue: "Turing Auditorium, Innovation Campus + Live Stream",
      meeting_url: "https://meet.horizonguild.org/apex-summit",
      start_at: addDays(now, 6, 9, 30),
      end_at: addDays(now, 7, 17, 30),
      registration_deadline: addDays(now, 5, 23, 59),
      capacity: 120,
      waitlist_enabled: true,
      approval_required: false,
      publication_status: "published",
      eligibility: "Open to university students, software engineers, and technical leads.",
      registration_instructions:
        "Present your EVENTORA QR SmartPass at the auditorium check-in desk 20 minutes before the keynote.",
      contact_email: "summit@horizonguild.org",
      organiser_name: "Horizon Campus Tech Guild",
      created_at: addDays(now, -12),
      updated_at: addDays(now, -2),
    },
    {
      id: "22222222-2222-4222-8222-222222222202",
      organiser_id: org1,
      title: "HackVanguard 36-Hour Civic & AI Hackathon",
      slug: "hackvanguard-36h-hackathon",
      short_description:
        "Build production-ready civic, climate, and education software in 36 intense hours with live mentor check-ins.",
      description:
        "HackVanguard brings together top builders across engineering, product design, and data science for a 36-hour sprint. Cohort capacity is tightly capped at 3 team leads for this lightning track with SmartFlow waitlist auto-promotion enabled.\n\nHardware kits, cloud credits, midnight fuel, and structured panel judging are included.",
      category: "College Hackathon",
      cover_image: "/covers/hackathon.svg",
      event_mode: "offline",
      venue: "Foundry Maker Hall, Block C",
      meeting_url: null,
      start_at: addDays(now, 3, 18, 0),
      end_at: addDays(now, 5, 18, 0),
      registration_deadline: addDays(now, 2, 23, 0),
      capacity: 3,
      waitlist_enabled: true,
      approval_required: false,
      publication_status: "published",
      eligibility: "College students and recent graduates (bring valid campus ID).",
      registration_instructions:
        "Confirmed attendees receive instant QR SmartPasses; overflow registrations enter the SmartFlow priority waitlist.",
      contact_email: "hack@horizonguild.org",
      organiser_name: "Horizon Campus Tech Guild",
      created_at: addDays(now, -10),
      updated_at: addDays(now, -1),
    },
    {
      id: "22222222-2222-4222-8222-222222222203",
      organiser_id: org1,
      title: "Algorhythm National Coding Showdown",
      slug: "algorhythm-coding-showdown",
      short_description:
        "Timed algorithmic problem-solving championship with real-time leaderboard verification and mentor debriefs.",
      description:
        "Compete across 6 multi-stage algorithmic challenges spanning graph optimization, dynamic programming, and concurrency puzzles. Requires organiser approval to verify institution credentials before SmartPass issuance.",
      category: "Coding Competition",
      cover_image: "/covers/coding-comp.svg",
      event_mode: "online",
      venue: "EVENTORA Arena Judge Portal",
      meeting_url: "https://arena.horizonguild.org/algorhythm",
      start_at: addDays(now, 10, 14, 0),
      end_at: addDays(now, 10, 18, 0),
      registration_deadline: addDays(now, 9, 20, 0),
      capacity: 80,
      waitlist_enabled: true,
      approval_required: true,
      publication_status: "published",
      eligibility: "Registered undergraduate and postgraduate students.",
      registration_instructions:
        "Include your university or club name in the registration notes for rapid organiser approval.",
      contact_email: "arena@horizonguild.org",
      organiser_name: "Horizon Campus Tech Guild",
      created_at: addDays(now, -9),
      updated_at: addDays(now, -1),
    },
    {
      id: "22222222-2222-4222-8222-222222222204",
      organiser_id: org1,
      title: "Production TypeScript & PostgreSQL Security Workshop",
      slug: "typescript-postgres-security-workshop",
      short_description:
        "Hands-on lab covering Row Level Security, race-condition locks, Zod validation, and zero-trust API design.",
      description:
        "Move beyond toy tutorials. In this 4-hour guided engineering workshop, you will implement PostgreSQL Row Level Security policies, atomic seat-locking transactions, and server-verified QR ticket workflows.",
      category: "Workshop",
      cover_image: "/covers/workshop.svg",
      event_mode: "hybrid",
      venue: "Systems Lab 402 + Interactive Stream",
      meeting_url: "https://meet.horizonguild.org/pg-security",
      start_at: addDays(now, 4, 11, 0),
      end_at: addDays(now, 4, 15, 0),
      registration_deadline: addDays(now, 3, 22, 0),
      capacity: 40,
      waitlist_enabled: true,
      approval_required: false,
      publication_status: "published",
      eligibility: "Familiarity with TypeScript and SQL fundamentals recommended.",
      registration_instructions: "Bring a laptop with Node 20+ installed.",
      contact_email: "workshops@horizonguild.org",
      organiser_name: "Horizon Campus Tech Guild",
      created_at: addDays(now, -8),
      updated_at: addDays(now, -1),
    },
    {
      id: "22222222-2222-4222-8222-222222222205",
      organiser_id: org2,
      title: "Solstice Arts, Music & Cultural Confluence",
      slug: "solstice-cultural-confluence",
      short_description:
        "An evening celebration of indie acoustic sets, digital projection art, student theatre, and artisan food stalls.",
      description:
        "Solstice brings together 14 campus cultural clubs for an open-air twilight festival featuring stage performances, interactive light installations, and a live indie showcase.",
      category: "Cultural Festival",
      cover_image: "/covers/cultural-fest.svg",
      event_mode: "offline",
      venue: "Central Amphitheatre & Courtyard",
      meeting_url: null,
      start_at: addDays(now, 12, 16, 30),
      end_at: addDays(now, 12, 22, 30),
      registration_deadline: addDays(now, 11, 23, 59),
      capacity: 250,
      waitlist_enabled: true,
      approval_required: false,
      publication_status: "published",
      eligibility: "Open to students, alumni, and invited guests.",
      registration_instructions: "Present your QR SmartPass at the South Gate.",
      contact_email: "culture@founderscollective.org",
      organiser_name: "Founders & Cultural Collective",
      created_at: addDays(now, -7),
      updated_at: addDays(now, -1),
    },
    {
      id: "22222222-2222-4222-8222-222222222206",
      organiser_id: org2,
      title: "Zero-to-One Founder Pitch & Seed Clinic",
      slug: "zero-to-one-founder-pitch",
      short_description:
        "Live startup pitch teardown with early-stage operators, unit-economics clinics, and angel Q&A.",
      description:
        "Eight student-led and early-stage teams pitch 5-minute startup presentations directly to product operators and seed investors, followed by candid feedback on distribution and pricing.",
      category: "Entrepreneurship",
      cover_image: "/covers/entrepreneurship.svg",
      event_mode: "offline",
      venue: "Venture Studio Pavilion",
      meeting_url: null,
      start_at: addDays(now, 15, 13, 0),
      end_at: addDays(now, 15, 17, 30),
      registration_deadline: addDays(now, 14, 18, 0),
      capacity: 60,
      waitlist_enabled: true,
      approval_required: false,
      publication_status: "published",
      eligibility: "Founders, builders, and aspiring product leaders.",
      registration_instructions: "Optional 1-line startup summary in registration notes.",
      contact_email: "ventures@founderscollective.org",
      organiser_name: "Founders & Cultural Collective",
      created_at: addDays(now, -6),
      updated_at: addDays(now, -1),
    },
    {
      id: "22222222-2222-4222-8222-222222222207",
      organiser_id: org2,
      title: "Product Engineering Career & Portfolio Review Day",
      slug: "product-engineering-career-day",
      short_description:
        "1-on-1 portfolio critiques, mock architecture interviews, and hiring insights from senior engineering managers.",
      description:
        "Prepare for internships and full-time engineering roles with structured 20-minute portfolio reviews, resume audits, and live system-design walkthroughs.",
      category: "Career Development",
      cover_image: "/covers/career-dev.svg",
      event_mode: "online",
      venue: "EVENTORA Breakout Rooms",
      meeting_url: "https://meet.founderscollective.org/career-day",
      start_at: addDays(now, 8, 10, 0),
      end_at: addDays(now, 8, 16, 0),
      registration_deadline: addDays(now, 7, 20, 0),
      capacity: 50,
      waitlist_enabled: true,
      approval_required: false,
      publication_status: "published",
      eligibility: "Final-year students and early-career engineers.",
      registration_instructions: "Keep your GitHub or portfolio link ready for breakout rooms.",
      contact_email: "careers@founderscollective.org",
      organiser_name: "Founders & Cultural Collective",
      created_at: addDays(now, -5),
      updated_at: addDays(now, -1),
    },
    {
      id: "22222222-2222-4222-8222-222222222208",
      organiser_id: org1,
      title: "Campus Builders & Community Leads Mixer",
      slug: "campus-builders-mixer",
      short_description:
        "Curated evening networking for club presidents, hackathon organisers, and open-source maintainers.",
      description:
        "Connect with fellow community organisers across campuses to share playbooks on sponsorships, speaker curation, and friction-free check-in logistics.",
      category: "Networking",
      cover_image: "/covers/networking.svg",
      event_mode: "offline",
      venue: "Skyline Lounge, Research Park",
      meeting_url: null,
      start_at: addDays(now, 2, 18, 30),
      end_at: addDays(now, 2, 21, 0),
      registration_deadline: addDays(now, 1, 23, 0),
      capacity: 30,
      waitlist_enabled: true,
      approval_required: false,
      publication_status: "published",
      eligibility: "Club leads, community organisers, and active builders.",
      registration_instructions: "QR SmartPass required for building security clearance.",
      contact_email: "mixer@horizonguild.org",
      organiser_name: "Horizon Campus Tech Guild",
      created_at: addDays(now, -4),
      updated_at: addDays(now, -1),
    },
    {
      id: "22222222-2222-4222-8222-222222222209",
      organiser_id: org1,
      title: "Spring Robotics & Embedded Systems Showcase",
      slug: "spring-robotics-showcase",
      short_description:
        "Upcoming autonomous robotics exhibition currently being finalized by organisers.",
      description:
        "Draft event ready for organiser editing and publishing from the Manage Events workspace.",
      category: "Workshop",
      cover_image: "/covers/workshop.svg",
      event_mode: "offline",
      venue: "Mechatronics Atrium",
      meeting_url: null,
      start_at: addDays(now, 24, 10, 0),
      end_at: addDays(now, 24, 17, 0),
      registration_deadline: addDays(now, 22, 23, 59),
      capacity: 75,
      waitlist_enabled: true,
      approval_required: false,
      publication_status: "draft",
      eligibility: "Engineering students and robotics club members.",
      registration_instructions: "Hardware safety briefing mandatory.",
      contact_email: "robotics@horizonguild.org",
      organiser_name: "Horizon Campus Tech Guild",
      created_at: addDays(now, -3),
      updated_at: addDays(now, -1),
    },
  ];

  const registrations: RegistrationRecord[] = [
    {
      id: "33333333-3333-4333-8333-333333333301",
      event_id: events[0].id,
      participant_id: p1,
      status: "confirmed",
      notes: "Excited for the distributed consensus keynote.",
      organization: "National Institute of Technology",
      phone: "+91-98000-11223",
      registered_at: addDays(now, -5, 11, 20),
      updated_at: addDays(now, -5, 11, 20),
    },
    {
      id: "33333333-3333-4333-8333-333333333302",
      event_id: events[0].id,
      participant_id: p2,
      status: "attended",
      notes: "Early check-in verified.",
      organization: "IIIT Innovation Lab",
      phone: "+91-98000-33445",
      registered_at: addDays(now, -6, 9, 15),
      updated_at: addDays(now, -1, 10, 5),
    },
    {
      id: "33333333-3333-4333-8333-333333333303",
      event_id: events[0].id,
      participant_id: p3,
      status: "confirmed",
      notes: "Attending hybrid track.",
      organization: "Apex Design Society",
      phone: null,
      registered_at: addDays(now, -4, 15, 0),
      updated_at: addDays(now, -4, 15, 0),
    },
    {
      id: "33333333-3333-4333-8333-333333333304",
      event_id: events[1].id,
      participant_id: p2,
      status: "confirmed",
      notes: "Building climate alert mesh.",
      organization: "IIIT Innovation Lab",
      phone: null,
      registered_at: addDays(now, -5, 14, 0),
      updated_at: addDays(now, -5, 14, 0),
    },
    {
      id: "33333333-3333-4333-8333-333333333305",
      event_id: events[1].id,
      participant_id: p3,
      status: "confirmed",
      notes: "Product UX track.",
      organization: "Apex Design Society",
      phone: null,
      registered_at: addDays(now, -5, 14, 30),
      updated_at: addDays(now, -5, 14, 30),
    },
    {
      id: "33333333-3333-4333-8333-333333333306",
      event_id: events[1].id,
      participant_id: p4,
      status: "confirmed",
      notes: "AI inference optimization.",
      organization: "State Engineering University",
      phone: null,
      registered_at: addDays(now, -4, 10, 10),
      updated_at: addDays(now, -4, 10, 10),
    },
    {
      id: "33333333-3333-4333-8333-333333333307",
      event_id: events[1].id,
      participant_id: p1,
      status: "waitlisted",
      notes: "Ready to join immediately if a seat opens!",
      organization: "National Institute of Technology",
      phone: null,
      registered_at: addDays(now, -3, 16, 45),
      updated_at: addDays(now, -3, 16, 45),
    },
    {
      id: "33333333-3333-4333-8333-333333333308",
      event_id: events[2].id,
      participant_id: p1,
      status: "pending",
      notes: "ICPC Regionalist 2025, NIT team captain.",
      organization: "National Institute of Technology",
      phone: null,
      registered_at: addDays(now, -2, 12, 0),
      updated_at: addDays(now, -2, 12, 0),
    },
    {
      id: "33333333-3333-4333-8333-333333333309",
      event_id: events[3].id,
      participant_id: p1,
      status: "confirmed",
      notes: "Looking forward to PostgreSQL RLS labs.",
      organization: "National Institute of Technology",
      phone: null,
      registered_at: addDays(now, -2, 17, 10),
      updated_at: addDays(now, -2, 17, 10),
    },
    {
      id: "33333333-3333-4333-8333-333333333310",
      event_id: events[7].id,
      participant_id: p2,
      status: "confirmed",
      notes: null,
      organization: "IIIT Innovation Lab",
      phone: null,
      registered_at: addDays(now, -1, 13, 0),
      updated_at: addDays(now, -1, 13, 0),
    },
  ];

  const tickets: TicketRecord[] = [
    {
      id: "44444444-4444-4444-8444-444444444401",
      registration_id: registrations[0].id,
      unique_ticket_code: "EVT-A84F-92C1-7B0E-31D4",
      status: "active",
      created_at: registrations[0].registered_at,
    },
    {
      id: "44444444-4444-4444-8444-444444444402",
      registration_id: registrations[1].id,
      unique_ticket_code: "EVT-C19E-40A2-5D8F-88B1",
      status: "used",
      created_at: registrations[1].registered_at,
    },
    {
      id: "44444444-4444-4444-8444-444444444403",
      registration_id: registrations[2].id,
      unique_ticket_code: "EVT-F302-17D9-6E4A-55C2",
      status: "active",
      created_at: registrations[2].registered_at,
    },
    {
      id: "44444444-4444-4444-8444-444444444404",
      registration_id: registrations[3].id,
      unique_ticket_code: "EVT-B771-33E8-9A12-04F6",
      status: "active",
      created_at: registrations[3].registered_at,
    },
    {
      id: "44444444-4444-4444-8444-444444444405",
      registration_id: registrations[4].id,
      unique_ticket_code: "EVT-D509-64B3-2C71-90E8",
      status: "active",
      created_at: registrations[4].registered_at,
    },
    {
      id: "44444444-4444-4444-8444-444444444406",
      registration_id: registrations[5].id,
      unique_ticket_code: "EVT-E218-85A7-4F39-12D0",
      status: "active",
      created_at: registrations[5].registered_at,
    },
    {
      id: "44444444-4444-4444-8444-444444444407",
      registration_id: registrations[8].id,
      unique_ticket_code: "EVT-90AC-51F4-8D2B-63E7",
      status: "active",
      created_at: registrations[8].registered_at,
    },
    {
      id: "44444444-4444-4444-8444-444444444408",
      registration_id: registrations[9].id,
      unique_ticket_code: "EVT-74DE-28B9-1C60-47A5",
      status: "active",
      created_at: registrations[9].registered_at,
    },
  ];

  const check_ins: CheckInRecord[] = [
    {
      id: "55555555-5555-4555-8555-555555555501",
      ticket_id: tickets[1].id,
      checked_in_by: org1,
      checked_in_at: addDays(now, -1, 10, 5),
    },
  ];

  const announcements: AnnouncementRecord[] = [
    {
      id: "66666666-6666-4666-8666-666666666601",
      event_id: events[0].id,
      organiser_id: org1,
      title: "Keynote Schedule & Fast-Track QR Check-In",
      message:
        "Doors at Turing Auditorium open at 08:45 AM. Have your QR SmartPass ready on your phone for sub-2-second check-in.",
      created_at: addDays(now, -1, 18, 0),
    },
    {
      id: "66666666-6666-4666-8666-666666666602",
      event_id: events[1].id,
      organiser_id: org1,
      title: "Waitlist Cohort Update",
      message:
        "All initial seats are booked. SmartFlow will automatically promote waitlisted builders in FIFO order whenever a spot frees up.",
      created_at: addDays(now, -1, 14, 30),
    },
    {
      id: "66666666-6666-4666-8666-666666666603",
      event_id: events[3].id,
      organiser_id: org1,
      title: "Workshop Repo & Postgres Sandbox Guide",
      message:
        "Starter migration scripts will be shared 24 hours before the workshop. Hybrid attendees can join via the meeting link in event details.",
      created_at: addDays(now, -1, 9, 15),
    },
  ];

  const notifications: NotificationRecord[] = [
    {
      id: "77777777-7777-4777-8777-777777777701",
      user_id: p1,
      title: "QR SmartPass Ready: Apex Systems Summit",
      message:
        "Your confirmed pass EVT-A84F-92C1-7B0E-31D4 is active in My Tickets.",
      type: "registration",
      link_url: "/dashboard/tickets",
      read_at: null,
      created_at: addDays(now, -2, 11, 20),
    },
    {
      id: "77777777-7777-4777-8777-777777777702",
      user_id: p1,
      title: "Placed on SmartFlow Waitlist",
      message:
        "HackVanguard 36-Hour Hackathon is at capacity (3/3). You are #1 on the automatic promotion waitlist.",
      type: "waitlist",
      link_url: "/dashboard/registrations",
      read_at: null,
      created_at: addDays(now, -1, 16, 45),
    },
    {
      id: "77777777-7777-4777-8777-777777777703",
      user_id: p1,
      title: "Organiser Announcement: Keynote Schedule",
      message:
        "Doors at Turing Auditorium open at 08:45 AM for Apex Systems Summit.",
      type: "announcement",
      link_url: "/events/apex-systems-cloud-summit",
      read_at: addDays(now, -1, 19, 0),
      created_at: addDays(now, -1, 18, 5),
    },
    {
      id: "77777777-7777-4777-8777-777777777704",
      user_id: org1,
      title: "Capacity Reached: HackVanguard 36h",
      message:
        "HackVanguard reached 100% capacity (3/3 seats). SmartFlow waitlist is actively queuing additional applicants.",
      type: "capacity",
      link_url: "/organiser/registrations",
      read_at: null,
      created_at: addDays(now, -1, 15, 0),
    },
    {
      id: "77777777-7777-4777-8777-777777777705",
      user_id: org1,
      title: "Approval Needed: Algorhythm Showdown",
      message:
        "Aarav Mehta submitted a registration awaiting your organiser review.",
      type: "approval",
      link_url: "/organiser/registrations",
      read_at: null,
      created_at: addDays(now, -1, 12, 10),
    },
  ];

  const audit_logs: AuditLogRecord[] = [
    {
      id: "88888888-8888-4888-8888-888888888801",
      actor_id: org1,
      action: "event.published",
      entity_type: "event",
      entity_id: events[0].id,
      metadata: { title: events[0].title },
      created_at: addDays(now, -5, 9, 0),
    },
    {
      id: "88888888-8888-4888-8888-888888888802",
      actor_id: org1,
      action: "ticket.checked_in",
      entity_type: "ticket",
      entity_id: tickets[1].id,
      metadata: { event_id: events[0].id, code: tickets[1].unique_ticket_code },
      created_at: addDays(now, -1, 10, 5),
    },
    {
      id: "88888888-8888-4888-8888-888888888803",
      actor_id: admin,
      action: "settings.initialized",
      entity_type: "platform_settings",
      entity_id: "default",
      metadata: { engine: "sqlite" },
      created_at: addDays(now, -5, 8, 0),
    },
  ];

  const settings: PlatformSettings = {
    id: "default",
    platform_name: "EVENTORA",
    default_waitlist_enabled: true,
    max_event_capacity: 5000,
    allow_public_organiser_signup: true,
    maintenance_mode: false,
    updated_at: addDays(now, -5, 8, 0),
  };

  return {
    profiles,
    passwords,
    events,
    registrations,
    tickets,
    announcements,
    notifications,
    check_ins,
    audit_logs,
    settings,
  };
}
