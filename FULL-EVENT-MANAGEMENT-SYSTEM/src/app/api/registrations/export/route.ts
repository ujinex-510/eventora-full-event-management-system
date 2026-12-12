import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { listOrganiserRegistrations } from "@/lib/repository";
import { escapeCsvCell } from "@/lib/utils";

export async function GET(req: Request) {
  try {
    const actor = await requireUser(["organiser", "admin"]);
    const { searchParams } = new URL(req.url);
    const eventId = searchParams.get("eventId") ?? undefined;
    const statusFilter = searchParams.get("status") ?? "all";
    const q = searchParams.get("q")?.trim().toLowerCase() ?? "";

    const rows = await listOrganiserRegistrations(actor, eventId);
    const filtered = rows.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (
        q &&
        !(r.participant?.full_name.toLowerCase().includes(q) ||
          r.participant?.email.toLowerCase().includes(q) ||
          r.event?.title.toLowerCase().includes(q) ||
          r.ticket?.unique_ticket_code.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });

    const header = [
      "Participant Name",
      "Email",
      "Organization",
      "Event",
      "Registration Date",
      "Status",
      "Ticket Code",
      "Attendance Status",
    ];
    const lines = [
      header.map(escapeCsvCell).join(","),
      ...filtered.map((r) =>
        [
          r.participant?.full_name ?? "Unknown",
          r.participant?.email ?? "",
          r.organization || r.participant?.organization || "",
          r.event?.title ?? "",
          r.registered_at,
          r.status,
          r.ticket?.unique_ticket_code ?? "N/A",
          r.checkIn ? `Checked in (${r.checkIn.checked_in_at})` : "Not checked in",
        ]
          .map(escapeCsvCell)
          .join(",")
      ),
    ];

    return new NextResponse(lines.join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="eventora-participants-${Date.now()}.csv"`,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Export failed";
    const status = msg === "AUTH_REQUIRED" ? 401 : msg === "FORBIDDEN" ? 403 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
