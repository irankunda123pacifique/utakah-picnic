# UTAKAH — Setup and Data Model

Firebase project: `utakah-picnic` — live site: https://utakah-picnic.web.app

Static site (plain HTML + Firebase compat JS SDK v10.7.1, loaded with `<script>` tags).
No build step, no framework. Everything the browser needs lives in `public/`.

## Pages

| Path | Purpose | Needs sign-in |
|---|---|---|
| `/` | Home: services, gallery, contact, EN/RW/FR switcher | no |
| `/reservation.html` | Booking form, writes to Firestore | no |
| `/track.html` | Booking status lookup | no |
| `/account.html` | Create account, sign in, password reset, profile | yes (to see profile) |
| `/bookings.html` | The signed-in customer's own booking history | yes |
| `/admin/` | Administrator dashboard | yes |

`/admin` is rewritten to `/admin/index.html` in `firebase.json`.

## Firestore collections

**`reservations/{autoId}`** — the real booking record, with customer contact details.
Anyone may create one (validated, always `status: 'pending'`). Only admins can read,
list, update or delete. Fields: `bookingRef`, `fullName`, `phone`, `phoneNormalised`,
`whatsapp`, `email`, `service`, `eventDate`, `eventTime`, `guests`, `location`,
`budget`, `requirements`, `status`, `statusHistory[]`, `createdAt`, `updatedAt`, `source`.

Statuses: `pending`, `awaiting_response`, `alternative_proposed`, `confirmed`,
`rejected`, `completed`, `cancelled`. A submitted request is never auto-confirmed.

**`tracking/{hash}`** — public status view for one booking.
`hash = sha256(BOOKINGREF + "|" + last-9-digits-of-phone)`.
Deliberately excludes phone, WhatsApp and email. This exists because Firestore rules
cannot filter a `list` operation, so an anonymous "find my booking" query is not
possible — instead the path itself is the capability. Knowing the reference *and* the
phone number is what grants access.

**`guards/{hash}`** — duplicate-submission block.
`hash = sha256(last-9-digits-of-phone + "|" + eventDate)`. Holds only a timestamp.
Writes are create-only, so a second booking for the same phone and date is rejected.

**`reviews/{id}`** — customer ratings. Admin-only read; authenticated customers may
create a `pending` review. No public list, which would expose unmoderated reviews.

**`services`, `workers`** — admin-only for now. The public pages render curated
defaults from `app.js`; making them database-driven is a later stage.

**`users/{uid}`** — role record (`admin`, `worker`, `customer`). Only a `super_admin`
can create accounts or change a role, so nobody can promote themselves. A new
customer may create *their own* document, but the rules force `role: 'customer'` and
allow only the six profile fields.

**`users/{uid}/bookings/{bookingRef}`** — the customer's own booking history, mirrored
from the reservation when a signed-in customer submits a request. It lives under the
owner's uid because that is the only way rules can enforce "show me my bookings": a
query on `reservations` filtered by `uid` would be a `list`, and rules cannot see
query filters. It carries status and event details only — no phone, email or WhatsApp.
Admins update it whenever the booking status changes.

**`reservations`** gains one optional field: `uid`, accepted only when it equals the
signed-in caller, so a booking can never be attached to someone else's account.

**`communicationLogs`, `settings`** — admin-written; `settings` is readable by `get`.

## Security rules notes

`firestore.rules` is heavily commented. Two things worth knowing before editing it:

1. In Firestore rules, `resource` is **null** during `list` and `create`. Writing
   `allow read: if resource == null || <field check>` silently opens the whole
   collection to anonymous listing. The previous version of this file had that bug on
   `reviews`, `services` and `workers`.
2. A client-side query (`.where(...)`) is a `list`, not a `get`. Rules cannot see the
   query's filter values, so a lookup-by-field flow must use a capability path
   (like `tracking`) rather than a query.

Deploy rules and indexes with:

```
npx firebase-tools deploy --only firestore
```

## What still needs the Firebase Console

These cannot be done from the CLI or the API with a normal user account:

1. **Authentication → Get started.** This project's Auth has never been provisioned,
   which surfaces as `auth/configuration-not-found`. Once you are on the Authentication
   tab: **Sign-in method → Email/Password → Enable → Save**.
2. **Create the first admin account**, then add a matching `users/{uid}` document with
   `role: "super_admin"`. Without that document no one can pass `isAdmin()`, so the
   admin dashboard at `/admin/` stays locked. Steps:
   - Authentication → Users → **Add user** (email + password).
   - Firestore → Start collection `users` → document ID = the new account's UID
     (copy it from the Users list) → fields: `role` (string) `super_admin`,
     `fullName` (string), `email` (string), `createdAt` (timestamp).
   - Sign out of the customer account you used, sign in at `/admin/` with the admin
     credentials.

The Web API key is **no longer** on this list: the copy in
`public/firebase-config.js` had an uppercase `L` where Google's real key has a
lowercase `l` (one character, position 11), which made every Authentication call fail
with `API key not valid`. The correct value was read from the Firebase Management API
and is now deployed. If sign-in ever fails again with that code, re-copy the whole
config from **Project settings → Your apps → Web app** — the key is case-sensitive.

## Storage plan notes

Cloud Functions are not used anywhere: they require the Blaze plan, and the duplicate
guard and status mirror are enforced with rules alone so this stays on Spark.

## Seeing your own changes live

Firebase Hosting serves the HTML with `no-cache`, but a browser can still restore the
previous page from its back/forward cache. If an edit does not appear, open the page
with a throwaway query string (`/reservation.html?fresh=1`) or hard-reload. The
service worker keeps its own copy too: bump `CACHE_NAME` in `public/sw.js` whenever
page structure changes.
