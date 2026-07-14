-- Run this once in the Supabase SQL Editor (Project → SQL Editor → New query → Run).
-- It creates the booking table and locks it down so strangers on the internet
-- can add a booking, but cannot read anyone else's name or email.

create table bookings (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  slot_date date not null,
  slot_time text not null,
  created_at timestamptz not null default now(),

  -- Stops two people from booking the same slot, even if they click
  -- "submit" at the exact same moment. This is enforced by the database
  -- itself, not by the JavaScript, so it can't be bypassed.
  unique (slot_date, slot_time)
);

alter table bookings enable row level security;

-- Anyone (even without logging in) is allowed to INSERT a new booking...
create policy "anyone can create a booking"
  on bookings for insert
  to anon
  with check (true);

-- ...but there is no policy allowing SELECT on this table, so with row
-- level security on, anon requests to read `bookings` directly return
-- nothing. Names and emails stay private.

-- To let the page know which slots are already taken, expose a narrow
-- view instead of the raw table. Views run with the *owner's* permissions,
-- so it can see the full table even though the public can't query it directly.
create view available_slots as
  select slot_date, slot_time
  from bookings;

grant select on available_slots to anon;
