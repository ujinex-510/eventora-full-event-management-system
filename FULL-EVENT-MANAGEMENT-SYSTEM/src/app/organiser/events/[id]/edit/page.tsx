import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EventFormClient } from "@/components/event-form-client";
import { getCurrentUser } from "@/lib/auth";
import { getEventForEditing } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = (await getCurrentUser())!;

  let event;
  try {
    event = await getEventForEditing(id, user);
  } catch {
    notFound();
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <Link
          href="/organiser/events"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D356D] hover:text-[#C23E73]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Manage Events</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1D356D] mt-2">
          Edit Event: {event.title}
        </h1>
      </div>

      <EventFormClient
        mode="edit"
        initialEvent={event}
        defaultContactEmail={user.email}
        defaultOrganiserName={user.organization || user.full_name}
      />
    </div>
  );
}
