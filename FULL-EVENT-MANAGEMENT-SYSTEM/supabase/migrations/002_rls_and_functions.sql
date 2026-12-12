-- EVENTORA Row Level Security & SmartFlow Transactional RPCs (002_rls_and_functions.sql)

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.registrations enable row level security;
alter table public.tickets enable row level security;
alter table public.announcements enable row level security;
alter table public.notifications enable row level security;
alter table public.check_ins enable row level security;
alter table public.audit_logs enable row level security;
alter table public.platform_settings enable row level security;

-- Helper: get current user's role safely
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- PROFILES POLICIES
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (
    id = auth.uid()
    or public.current_user_role() = 'admin'
    or exists (
      select 1 from public.registrations r
      join public.events e on e.id = r.event_id
      where r.participant_id = profiles.id
        and e.organiser_id = auth.uid()
    )
  );

create policy "profiles_insert_self" on public.profiles
  for insert with check (
    id = auth.uid()
    and role in ('participant', 'organiser')
  );

create policy "profiles_update_own_safe" on public.profiles
  for update using (id = auth.uid() or public.current_user_role() = 'admin')
  with check (
    (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()))
    or public.current_user_role() = 'admin'
  );

-- EVENTS POLICIES
create policy "events_select_public_or_owner" on public.events
  for select using (
    publication_status = 'published'
    or organiser_id = auth.uid()
    or public.current_user_role() = 'admin'
  );

create policy "events_insert_organiser_or_admin" on public.events
  for insert with check (
    organiser_id = auth.uid()
    and public.current_user_role() in ('organiser', 'admin')
  );

create policy "events_update_owner_or_admin" on public.events
  for update using (
    organiser_id = auth.uid()
    or public.current_user_role() = 'admin'
  );

create policy "events_delete_owner_or_admin" on public.events
  for delete using (
    organiser_id = auth.uid()
    or public.current_user_role() = 'admin'
  );

-- REGISTRATIONS POLICIES
create policy "registrations_select_scoped" on public.registrations
  for select using (
    participant_id = auth.uid()
    or public.current_user_role() = 'admin'
    or exists (
      select 1 from public.events e
      where e.id = registrations.event_id and e.organiser_id = auth.uid()
    )
  );

-- Direct client inserts/updates blocked in favor of SmartFlow SECURITY DEFINER RPCs
create policy "registrations_no_direct_insert" on public.registrations
  for insert with check (false);

create policy "registrations_no_direct_update" on public.registrations
  for update using (false);

-- TICKETS POLICIES
create policy "tickets_select_scoped" on public.tickets
  for select using (
    exists (
      select 1 from public.registrations r
      join public.events e on e.id = r.event_id
      where r.id = tickets.registration_id
        and (
          r.participant_id = auth.uid()
          or e.organiser_id = auth.uid()
          or public.current_user_role() = 'admin'
        )
    )
  );

-- ANNOUNCEMENTS POLICIES
create policy "announcements_select_published_or_scoped" on public.announcements
  for select using (
    exists (
      select 1 from public.events e
      where e.id = announcements.event_id
        and (
          e.publication_status = 'published'
          or e.organiser_id = auth.uid()
          or public.current_user_role() = 'admin'
        )
    )
  );

create policy "announcements_insert_owner" on public.announcements
  for insert with check (
    organiser_id = auth.uid()
    and exists (
      select 1 from public.events e
      where e.id = announcements.event_id and e.organiser_id = auth.uid()
    )
  );

-- NOTIFICATIONS POLICIES
create policy "notifications_select_own" on public.notifications
  for select using (user_id = auth.uid());

create policy "notifications_update_own" on public.notifications
  for update using (user_id = auth.uid());

-- CHECK_INS POLICIES
create policy "check_ins_select_scoped" on public.check_ins
  for select using (
    public.current_user_role() = 'admin'
    or exists (
      select 1 from public.tickets t
      join public.registrations r on r.id = t.registration_id
      join public.events e on e.id = r.event_id
      where t.id = check_ins.ticket_id
        and (e.organiser_id = auth.uid() or r.participant_id = auth.uid())
    )
  );

-- AUDIT LOGS & SETTINGS POLICIES
create policy "audit_logs_admin_only" on public.audit_logs
  for select using (public.current_user_role() = 'admin');

create policy "platform_settings_read_all" on public.platform_settings
  for select using (true);

create policy "platform_settings_admin_update" on public.platform_settings
  for update using (public.current_user_role() = 'admin');

-- HELPER: opaque unguessable ticket code generator
create or replace function public.generate_ticket_code()
returns text
language plpgsql
as $$
declare
  raw_hex text;
begin
  raw_hex := upper(encode(gen_random_bytes(8), 'hex'));
  return 'EVT-' || substr(raw_hex, 1, 4) || '-' || substr(raw_hex, 5, 4) || '-' || substr(raw_hex, 9, 4) || '-' || substr(raw_hex, 13, 4);
end;
$$;

-- SMARTFLOW RPC 1: Atomic Registration with Capacity Guard & Waitlist
create or replace function public.smartflow_register(
  p_event_id uuid,
  p_participant_id uuid,
  p_notes text default null,
  p_organization text default null,
  p_phone text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event record;
  v_existing record;
  v_occupied integer;
  v_status text;
  v_reg_id uuid;
  v_ticket_code text;
begin
  if auth.uid() is not null and auth.uid() <> p_participant_id and public.current_user_role() <> 'admin' then
    raise exception 'Unauthorised registration attempt';
  end if;

  select * into v_event from public.events where id = p_event_id for update;
  if not found then
    raise exception 'Event not found';
  end if;

  if v_event.publication_status <> 'published' then
    raise exception 'Registration is only available for published events';
  end if;

  if now() > v_event.registration_deadline then
    raise exception 'Registration deadline has passed';
  end if;

  if now() > v_event.end_at then
    raise exception 'This event has already ended';
  end if;

  select * into v_existing from public.registrations
    where event_id = p_event_id and participant_id = p_participant_id;
  if found and v_existing.status <> 'cancelled' and v_existing.status <> 'rejected' then
    raise exception 'You are already registered for this event';
  end if;

  select count(*) into v_occupied from public.registrations
    where event_id = p_event_id and status in ('confirmed', 'attended');

  if v_event.approval_required then
    v_status := 'pending';
  elsif v_occupied < v_event.capacity then
    v_status := 'confirmed';
  elsif v_event.waitlist_enabled then
    v_status := 'waitlisted';
  else
    raise exception 'Event is full and waitlisting is disabled';
  end if;

  if found then
    update public.registrations
      set status = v_status, notes = p_notes, organization = p_organization, phone = p_phone, registered_at = now()
      where id = v_existing.id
      returning id into v_reg_id;
  else
    insert into public.registrations (event_id, participant_id, status, notes, organization, phone)
      values (p_event_id, p_participant_id, v_status, p_notes, p_organization, p_phone)
      returning id into v_reg_id;
  end if;

  if v_status = 'confirmed' then
    v_ticket_code := public.generate_ticket_code();
    insert into public.tickets (registration_id, unique_ticket_code, status)
      values (v_reg_id, v_ticket_code, 'active')
      on conflict (registration_id) do update set unique_ticket_code = excluded.unique_ticket_code, status = 'active';
  end if;

  insert into public.notifications (user_id, title, message, type, link_url)
    values (
      p_participant_id,
      case
        when v_status = 'confirmed' then 'Registration Confirmed'
        when v_status = 'waitlisted' then 'Added to SmartFlow Waitlist'
        else 'Registration Pending Approval'
      end,
      case
        when v_status = 'confirmed' then 'Your seat for ' || v_event.title || ' is confirmed. Your QR SmartPass is ready.'
        when v_status = 'waitlisted' then v_event.title || ' is currently at capacity. You have been placed on the priority waitlist.'
        else 'Your registration for ' || v_event.title || ' has been received and awaits organiser approval.'
      end,
      case when v_status = 'waitlisted' then 'waitlist' else 'registration' end,
      '/dashboard/registrations'
    );

  insert into public.notifications (user_id, title, message, type, link_url)
    values (
      v_event.organiser_id,
      'New Registration: ' || v_event.title,
      'A participant registered with status: ' || v_status || '.',
      'registration',
      '/organiser/registrations'
    );

  if v_status = 'confirmed' and (v_occupied + 1) >= v_event.capacity then
    insert into public.notifications (user_id, title, message, type, link_url)
      values (
        v_event.organiser_id,
        'Capacity Reached: ' || v_event.title,
        'Your event has reached 100% capacity (' || v_event.capacity || ' seats). New registrations will enter the waitlist.',
        'capacity',
        '/organiser/events'
      );
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    values (p_participant_id, 'registration.' || v_status, 'registration', v_reg_id::text, jsonb_build_object('event_id', p_event_id));

  return jsonb_build_object('registration_id', v_reg_id, 'status', v_status, 'ticket_code', v_ticket_code);
end;
$$;

-- SMARTFLOW RPC 2: Atomic Cancellation + Waitlist Auto-Promotion
create or replace function public.smartflow_cancel_registration(
  p_registration_id uuid,
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reg record;
  v_event record;
  v_actor_role text;
  v_was_confirmed boolean;
  v_next_wait record;
  v_promoted_ticket text;
begin
  select * into v_reg from public.registrations where id = p_registration_id for update;
  if not found then
    raise exception 'Registration not found';
  end if;

  select * into v_event from public.events where id = v_reg.event_id for update;
  select role into v_actor_role from public.profiles where id = p_actor_id;

  if p_actor_id <> v_reg.participant_id and p_actor_id <> v_event.organiser_id and v_actor_role <> 'admin' then
    raise exception 'Unauthorised cancellation';
  end if;

  if v_reg.status in ('cancelled', 'attended') then
    raise exception 'Registration cannot be cancelled in current state: %', v_reg.status;
  end if;

  v_was_confirmed := (v_reg.status = 'confirmed');

  update public.registrations set status = 'cancelled' where id = p_registration_id;
  update public.tickets set status = 'cancelled' where registration_id = p_registration_id;

  insert into public.notifications (user_id, title, message, type, link_url)
    values (v_reg.participant_id, 'Registration Cancelled', 'Your registration for ' || v_event.title || ' was cancelled.', 'cancellation', '/dashboard/registrations');

  insert into public.notifications (user_id, title, message, type, link_url)
    values (v_event.organiser_id, 'Participant Cancelled', 'A participant cancelled their registration for ' || v_event.title || '.', 'cancellation', '/organiser/registrations');

  if v_was_confirmed and v_event.waitlist_enabled and not v_event.approval_required then
    select * into v_next_wait from public.registrations
      where event_id = v_event.id and status = 'waitlisted'
      order by registered_at asc
      limit 1
      for update skip locked;

    if found then
      update public.registrations set status = 'confirmed' where id = v_next_wait.id;
      v_promoted_ticket := public.generate_ticket_code();
      insert into public.tickets (registration_id, unique_ticket_code, status)
        values (v_next_wait.id, v_promoted_ticket, 'active')
        on conflict (registration_id) do update set unique_ticket_code = excluded.unique_ticket_code, status = 'active';

      insert into public.notifications (user_id, title, message, type, link_url)
        values (v_next_wait.participant_id, 'Waitlist Promoted!', 'A seat opened up for ' || v_event.title || '. Your registration is now confirmed and your QR SmartPass is active.', 'waitlist', '/dashboard/tickets');
    end if;
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    values (p_actor_id, 'registration.cancelled', 'registration', p_registration_id::text, jsonb_build_object('promoted_registration_id', v_next_wait.id));

  return jsonb_build_object('cancelled_id', p_registration_id, 'promoted_registration_id', v_next_wait.id);
end;
$$;

-- SMARTFLOW RPC 3: QR SmartPass Verification & Duplicate-Safe Check-in
create or replace function public.smartflow_verify_checkin(
  p_ticket_code text,
  p_organiser_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ticket record;
  v_reg record;
  v_event record;
  v_actor_role text;
begin
  select role into v_actor_role from public.profiles where id = p_organiser_id;
  if v_actor_role not in ('organiser', 'admin') then
    raise exception 'Only authorised organisers can check in participants';
  end if;

  select * into v_ticket from public.tickets where unique_ticket_code = trim(p_ticket_code) for update;
  if not found then
    raise exception 'Invalid ticket code: pass does not exist';
  end if;

  select * into v_reg from public.registrations where id = v_ticket.registration_id for update;
  select * into v_event from public.events where id = v_reg.event_id;

  if v_event.organiser_id <> p_organiser_id and v_actor_role <> 'admin' then
    raise exception 'Unauthorised: you do not own this event';
  end if;

  if v_ticket.status = 'used' or v_reg.status = 'attended' then
    raise exception 'Duplicate check-in blocked: ticket has already been scanned';
  end if;

  if v_ticket.status <> 'active' or v_reg.status <> 'confirmed' then
    raise exception 'Ticket is not active (status: % / %)', v_ticket.status, v_reg.status;
  end if;

  insert into public.check_ins (ticket_id, checked_in_by) values (v_ticket.id, p_organiser_id);
  update public.tickets set status = 'used' where id = v_ticket.id;
  update public.registrations set status = 'attended' where id = v_reg.id;

  insert into public.notifications (user_id, title, message, type, link_url)
    values (v_reg.participant_id, 'Checked In: ' || v_event.title, 'Welcome! Your QR SmartPass was verified at the venue.', 'checkin', '/dashboard/tickets');

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    values (p_organiser_id, 'ticket.checked_in', 'ticket', v_ticket.id::text, jsonb_build_object('event_id', v_event.id));

  return jsonb_build_object('ticket_id', v_ticket.id, 'registration_id', v_reg.id, 'event_title', v_event.title);
end;
$$;
