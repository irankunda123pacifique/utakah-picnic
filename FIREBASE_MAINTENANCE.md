# UTAKAH — Firebase Maintenance Guide

Project: `utakah-picnic` (Firestore + Auth + Storage + Hosting, Spark plan).

This guide covers the admin **Maintenance** tab, quota warnings, backups, and the
rules that must never be broken. It is written for the site owner/administrator.

---

## 1. What the Maintenance tab measures

Open `https://utakah-picnic.web.app/admin` → **Maintenance**. Every figure is
measured only when you press a button; nothing runs in the background and
nothing is deleted automatically.

| Action | What it reads | Notes |
|---|---|---|
| Refresh Firestore stats | Collection counts (aggregation `count()`, fallback `limit(300)`), 20-document size sample per collection | Document counts are exact when aggregation is available; stored size is an estimate. |
| Scan Storage | Recursively lists `profilePictures/`, `profilePhotos/`, `admin/`, `messageAttachments/` and reads object metadata | One metadata request per file. Capped at 5,000 files. |
| Check data quality | First 500 documents per collection | Reports duplicate keys and incomplete records. Never modifies data. |
| Rebuild worker ratings | Approved `workerReviews` + `workers` | Recomputes only `ratingAvg`, `ratingCount`, `ratingUpdatedAt`. |
| Download JSON backup | Up to 2,000 docs per collection, up to 2,000 messages per conversation (200 conversations) | Client-side export, not a managed backup. |
| Export maintenance report | Last measured stats + quality/unused reports | JSON, useful for support. |
| Delete unreferenced images | Re-scans every reference first | Requires typing `DELETE UNUSED`; only `profilePictures/`, `profilePhotos/`, `admin/`. |

### Not measurable from a browser

The client SDK does **not** expose:

- daily document reads / writes / deletes,
- Storage download bandwidth,
- the project's actual quota consumption,
- Firestore billed storage size.

The dashboard deliberately shows these as “not measured” instead of inventing
numbers. Use **Firebase Console → Usage and billing**
(`https://console.firebase.google.com/project/utakah-picnic/usage`) for the
authoritative daily figures.

### Quota warning levels

The bars compare measured estimates with **Spark free-tier reference limits**:
1 GiB Firestore stored data and 5 GiB Cloud Storage.

- **70%** — review growth, unused images, and old records.
- **85%** — clean up unreferenced files; plan an upgrade or archive.
- **95%** — act immediately; writes/uploads may start failing.

If the project is on Blaze, the console limits apply instead of these reference
values.

---

## 2. Storage hygiene

> **Current project status:** Firebase Storage is **not initialized** on
> `utakah-picnic` (no bucket exists). Image uploads currently fall back to
> manual URL entry. To enable uploads and this dashboard's Storage scans:
> Firebase Console → **Storage** → **Get Started** → choose a location, then
> run `firebase deploy --only storage` so `storage.rules` is applied.

New uploads are compressed in the browser before they reach Storage:

| Preset | Max dimensions | Format | Quality |
|---|---|---|---|
| Profile photo | 512 × 512 | WebP (JPEG fallback) | 0.85 |
| Service image | 1200 × 800 | WebP (JPEG fallback) | 0.82 |
| Gallery image | 1600 × 1600 | WebP (JPEG fallback) | 0.82 |
| Message attachment | 1600 × 1600 | WebP (JPEG fallback) | 0.80 |

Files are named by content hash (`<sha256>.<ext>`). Re-uploading identical
content reuses the existing object instead of storing a duplicate.

### Unused-file safety

- A file counts as unused only when no Firestore document references its
  download URL.
- References are scanned with pagination across users, workers, services,
  gallery, reservations and settings.
- **Message attachments are excluded from unused detection and deletion**
  because their references live in per-conversation subcollections.
- Deletion is disabled if any collection could not be fully scanned (rule
  error, 5,000-file cap, or a reference scan cap), so a partial scan can never
  delete a referenced file.
- The cleanup button re-checks all references again immediately before deleting.

---

## 3. Backups and recovery

### Option A — Client-side JSON export (available on Spark)

Admin → Maintenance → **Download JSON backup**. Contains users, workers,
services, reservations, reviews, gallery, conversations, settings, logs,
password-reset requests and conversation messages. Limits are shown in the
export file. Keep the file private: it contains customer contact details.

This is a data export, not a restorable Firestore backup.

### Option B — Managed Firestore export (requires Blaze)

Managed backups are a Google Cloud feature, not a Firebase Spark feature.
With billing enabled:

```bash
gcloud firestore export gs://YOUR_BACKUP_BUCKET/utakah-$(date +%Y%m%d-%H%M)
```

Restore into the same or a new project:

```bash
gcloud firestore import gs://YOUR_BACKUP_BUCKET/utakah-YYYYMMDD-HHMM
```

Recommended schedule: daily export with a 30-day lifecycle rule on the bucket.
For point-in-time recovery, enable Firestore PITR in the console (Blaze only).

### Recovery checklist

1. Stop admin edits and customer messaging if data is being corrupted.
2. Export the current state before restoring anything.
3. Import the chosen export into a staging project first; verify counts and a
   sample of reservations.
4. Restore production only after the staging check passes.
5. Re-run **Refresh Firestore stats** and **Scan Storage** and compare with the
   pre-incident report.

---

## 4. Security model (post-hardening)

- Customers read/write only their own `users/{uid}`, `users/{uid}/bookings`,
  favorites, and their own conversation.
- Role escalation is blocked: a user can never change their own `role`; only a
  super admin can create staff or change roles.
- Customer self-updates cannot change `email` (Auth owns it). Profile-picture
  updates are allowed on `profilePicture`.
- Reviews require a completed reservation owned by the customer; the document
  ID is deterministic, so one review per reservation/worker.
- Storage: profile pictures are owner-writable; `admin/**` is admin-only for
  writes; message attachments are owner/admin readable and owner/admin writable;
  admins may read and delete objects for maintenance.
- `communicationLogs` are admin-readable and admin-created; only super admins
  may update or delete them.
- Users list is readable by admins (needed for customer management and
  statistics); the customer table remains an admin-only page.

---

## 5. What must never be deleted from the Maintenance tab

The dashboard never deletes accounts, reservations, reviews, services, workers,
gallery records or messages. Cleanup is limited to Storage objects that are
provably unreferenced. Business records are only ever reported, never removed.

---

## 6. Known limitations

- Firestore counts and sizes are read client-side; very large collections may
  require aggregation support and a full scan for exact totals.
- Data-quality checks inspect the first 500 documents per collection.
- Message attachment references are not part of unused detection.
- External image URLs (non-Firebase) are not checked for broken links.
- Browser-based exports are size-limited; use managed exports for large data.
