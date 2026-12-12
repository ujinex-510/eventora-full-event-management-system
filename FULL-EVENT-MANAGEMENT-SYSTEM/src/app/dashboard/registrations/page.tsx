import { ParticipantRegistrationsClient } from "@/components/participant-registrations-client";
import { getCurrentUser } from "@/lib/auth";
import { listParticipantRegistrations } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function MyRegistrationsPage() {
  const user = (await getCurrentUser())!;
  const registrations = await listParticipantRegistrations(user.id);
  return <ParticipantRegistrationsClient registrations={registrations} />;
}
