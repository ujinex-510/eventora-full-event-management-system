import { ManageEventsClient } from "@/components/manage-events-client";
import { getCurrentUser } from "@/lib/auth";
import { listOrganiserEvents } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function OrganiserManageEventsPage() {
  const user = (await getCurrentUser())!;
  const events = await listOrganiserEvents(user.id);
  return <ManageEventsClient events={events} />;
}
