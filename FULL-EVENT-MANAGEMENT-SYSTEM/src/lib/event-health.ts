import type { EventHealthReport, EventRecord, RegistrationRecord } from "./types";

/**
 * Computes transparent, rule-based Event Health metrics from real registration records.
 * No opaque AI predictions—every indicator is backed by deterministic seat and deadline thresholds.
 */
export function computeEventHealth(
  event: EventRecord,
  registrations: Pick<RegistrationRecord, "status">[],
  now: Date = new Date()
): EventHealthReport {
  let confirmedOnly = 0;
  let attendedCount = 0;
  let waitlistedCount = 0;
  let pendingCount = 0;

  for (const reg of registrations) {
    if (reg.status === "confirmed") confirmedOnly++;
    else if (reg.status === "attended") attendedCount++;
    else if (reg.status === "waitlisted") waitlistedCount++;
    else if (reg.status === "pending") pendingCount++;
  }

  const confirmedCount = confirmedOnly + attendedCount;
  const remainingSeats = Math.max(0, event.capacity - confirmedCount);
  const seatUtilizationPct =
    event.capacity > 0
      ? Math.min(100, Math.round((confirmedCount / event.capacity) * 100))
      : 0;
  const attendancePct =
    confirmedCount > 0 ? Math.round((attendedCount / confirmedCount) * 100) : 0;

  const deadlineDate = new Date(event.registration_deadline);
  const endDate = new Date(event.end_at);
  const msLeft = deadlineDate.getTime() - now.getTime();
  const isExpired = msLeft <= 0 || now.getTime() > endDate.getTime();
  const isPublished = event.publication_status === "published";

  let deadlineLabel = "Closed";
  if (msLeft > 0) {
    const days = Math.floor(msLeft / (1000 * 60 * 60 * 24));
    const hours = Math.floor((msLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    if (days > 0) {
      deadlineLabel = `${days}d ${hours}h left`;
    } else if (hours > 0) {
      deadlineLabel = `${hours}h left`;
    } else {
      const mins = Math.max(1, Math.floor(msLeft / (1000 * 60)));
      deadlineLabel = `${mins}m left`;
    }
  }

  let status: EventHealthReport["status"];
  let reason: string;

  if (!isPublished || isExpired) {
    status = "Registration Closed";
    reason = !isPublished
      ? `Event status is ${event.publication_status}; new registrations are paused.`
      : "The registration deadline or event end time has passed.";
  } else if (remainingSeats === 0) {
    status = "Fully Booked";
    reason = event.waitlist_enabled
      ? `All ${event.capacity} seats are filled (${waitlistedCount} waitlisted). SmartFlow auto-promotes on cancellation.`
      : `All ${event.capacity} seats are filled and waitlisting is turned off.`;
  } else if (seatUtilizationPct >= 75) {
    status = "Filling Fast";
    reason = `${seatUtilizationPct}% of seats (${confirmedCount}/${event.capacity}) are booked with ${remainingSeats} seat${remainingSeats === 1 ? "" : "s"} left.`;
  } else {
    status = "Healthy";
    reason = `${remainingSeats} of ${event.capacity} seats remain open (${seatUtilizationPct}% utilized) with ${deadlineLabel} to register.`;
  }

  return {
    status,
    reason,
    confirmedCount,
    attendedCount,
    waitlistedCount,
    pendingCount,
    remainingSeats,
    seatUtilizationPct,
    attendancePct,
    deadlineLabel,
    isRegistrationOpen: isPublished && !isExpired && (remainingSeats > 0 || event.waitlist_enabled),
  };
}
