import { OrganiserCheckInClient } from "@/components/organiser-checkin-client";
import { getCurrentUser } from "@/lib/auth";
import { listOrganiserRegistrations } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function OrganiserCheckInPage() {
  const user = (await getCurrentUser())!;
  const registrations = await listOrganiserRegistrations(user);
  return <OrganiserCheckInClient registrations={registrations} />;
}
