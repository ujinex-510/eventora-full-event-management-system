import { ProfileFormClient } from "@/components/profile-form-client";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ParticipantProfilePage() {
  const user = (await getCurrentUser())!;
  return <ProfileFormClient profile={user} />;
}
