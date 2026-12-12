import { NotificationsCentreClient } from "@/components/notifications-centre-client";
import { getCurrentUser } from "@/lib/auth";
import { listUserNotifications } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function ParticipantNotificationsPage() {
  const user = (await getCurrentUser())!;
  const data = await listUserNotifications(user.id);
  return (
    <NotificationsCentreClient
      notifications={data.notifications}
      announcements={data.announcements}
    />
  );
}
