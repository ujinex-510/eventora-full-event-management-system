import { AdminModerationClient } from "@/components/admin-moderation-client";
import { getCurrentUser } from "@/lib/auth";
import { getAdminOverview } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function AdminEventsPage() {
  const user = (await getCurrentUser())!;
  const data = await getAdminOverview(user);
  return <AdminModerationClient events={data.events} />;
}
