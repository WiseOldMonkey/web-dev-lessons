# Booking demo — Supabase + GitHub Pages

A minimal appointment-booking page: visitors pick an open time slot, enter their
name and email, and the booking is saved to a Supabase database. GitHub Pages
hosts the static files; Supabase is the database + API.

## What's in this folder

- `index.html` — the page structure (slot list + booking form)
- `style.css` — styling
- `app.js` — talks to Supabase: loads taken slots, submits new bookings
- `schema.sql` — run once in Supabase to create the database table

## Setup

**1. Create the Supabase project**
Go to [supabase.com](https://supabase.com), sign up free, and create a new project.

**2. Create the table**
In the Supabase dashboard: **SQL Editor → New query**, paste the contents of
`schema.sql`, and run it. This creates the `bookings` table and the security
rules described below.

**3. Get your API keys**
**Project Settings → API**. Copy the **Project URL** and the **anon public** key.

**4. Wire them into the page**
Open `app.js` and replace:
```js
const SUPABASE_URL = "https://YOUR-PROJECT-REF.supabase.co";
const SUPABASE_ANON_KEY = "YOUR-ANON-PUBLIC-KEY";
```
with your actual values. It's fine to commit the anon key to a public GitHub
repo — see "Why the anon key is safe" below.

**5. Publish with GitHub Pages**
Push this folder to a GitHub repo, then in the repo: **Settings → Pages →
Deploy from branch**, pick `main` and the folder this lives in. GitHub gives
you a live URL a minute or two later.

**6. Test it**
Open the page, book a slot, then reload — it should now show as taken. Try
booking the same slot from two browser tabs to see the "that slot was just
taken" message, which comes from the database's own uniqueness rule, not the
JavaScript.

## Why the anon key is safe to publish

Supabase's anon key identifies your *project*, not a trusted user — it's
designed to be embedded in frontend code, the same way a shop's street
address is public. What it's *allowed to do* is controlled separately by the
**Row Level Security (RLS)** policies in `schema.sql`:

- Anyone can **insert** a booking (so the form works for the public).
- Nobody can **select** from the `bookings` table directly — so no one can
  pull a list of every name and email that's ever booked.
- A separate `available_slots` **view** exposes only `slot_date`/`slot_time`,
  which is what the page actually needs to grey out taken slots.

The key that must *never* appear in frontend code is the **service_role**
key (also on the API settings page) — it bypasses RLS entirely and has full
admin access to the database.

## Known limitations (intentional, for a first version)

- No confirmation email is actually sent (the message on the page is a stand-in).
- No login — anyone can book with any name/email, and there's no way to
  cancel your own booking yet.
- Slot times are hardcoded in `app.js` (`TIMES`) rather than configurable
  from a dashboard.

These are natural "next steps" once the basic flow is working end to end.
