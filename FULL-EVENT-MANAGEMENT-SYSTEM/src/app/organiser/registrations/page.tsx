import { OrganiserRegistrationsClient } from "@/components/organiser-registrations-client";
import { getCurrentUser } from "@/lib/auth";
import {
  listOrganiserEvents,
  listOrganiserRegistrations,
} from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function OrganiserRegistrationsPage({
  searchParams,
}: {
  searchParams: Promise<{ eventId?: string }>;
}) {
  const params = await searchParams;
  const user = (await getCurrentUser())!;
  const [events, registrations] = await Promise.all([
    listOrganiserEvents(user.id),
    listOrganiserRegistrations(user),
  ]);

  return (
    <OrganiserRegistrationsClient
      registrations={registrations}
      events={events}
      initialEventId={params.eventId ?? "all"}
    />
  );
}
