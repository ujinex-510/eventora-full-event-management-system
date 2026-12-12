import { AdminUsersClient } from "@/components/admin-users-client";
import { getCurrentUser } from "@/lib/auth";
import { getAdminOverview } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const user = (await getCurrentUser())!;
  const data = await getAdminOverview(user);
  return <AdminUsersClient profiles={data.profiles} currentAdminId={user.id} />;
}
