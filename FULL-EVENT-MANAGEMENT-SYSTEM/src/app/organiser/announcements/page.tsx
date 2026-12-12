import { OrganiserAnnouncementsClient } from "@/components/organiser-announcements-client";
import { getCurrentUser } from "@/lib/auth";
import { listOrganiserAnnouncements, listOrganiserEvents } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function OrganiserAnnouncementsPage() {
  const user = (await getCurrentUser())!;
  const [events, announcements] = await Promise.all([
    listOrganiserEvents(user.id),
    listOrganiserAnnouncements(user),
  ]);

  return (
    <OrganiserAnnouncementsClient events={events} announcements={announcements} />
  );
}
