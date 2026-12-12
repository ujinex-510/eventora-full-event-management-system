import { EventFormClient } from "@/components/event-form-client";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function CreateEventPage() {
  const user = (await getCurrentUser())!;
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#86396E]">
          Organiser Studio
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1D356D] mt-0.5">
          Create New Event
        </h1>
        <p className="text-xs text-[#585C75] mt-1">
          Save a draft to refine later, or publish immediately with SmartFlow capacity rules.
        </p>
      </div>

      <EventFormClient
        mode="create"
        defaultContactEmail={user.email}
        defaultOrganiserName={user.organization || user.full_name}
      />
    </div>
  );
}
