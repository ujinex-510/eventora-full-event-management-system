import { redirect } from "next/navigation";
import { ParticipantShell } from "@/components/participant-shell";
import { getCurrentUser } from "@/lib/auth";
import { listUserNotifications } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?redirect=/dashboard");
  }

  const notifData = await listUserNotifications(user.id);
  const unreadCount = notifData.notifications.filter((n) => !n.read_at).length;

  return (
    <ParticipantShell user={user} unreadCount={unreadCount}>
      {children}
    </ParticipantShell>
  );
}
