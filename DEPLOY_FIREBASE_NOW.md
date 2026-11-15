# UTAKAH — Firebase hosting checklist (Path 3: Firebase Auth + Firestore)

## I already did in the code
- Migrated `public/account.html`, `reservation.html`, `track.html`, `bookings.html` to Firebase Auth + Firestore (no /api backend).
- Verified `public/firebase-config.js` matches your web app config (project `utakah-picnic`).
- Bumped `public/sw.js` cache to `utakah-v4-firebase`.

## You must do in Firebase Console (I cannot do this)
1. **Authentication** → Get started → Sign-in method → **Email/Password** → Enable → Save.
2. **Firestore Database** → Create database → choose region → Production mode (rules will be deployed).
3. Confirm **Project settings → Your apps → Web app** config matches `public/firebase-config.js` (it does, based on what you sent).

## Deploy from your PC (PowerShell, in project folder)
```powershell
cd C:\Users\USER\Pictures\utakah
npx --yes firebase-tools@15.35.0 login
npx --yes firebase-tools@15.35.0 use utakah-picnic
npx --yes firebase-tools@15.35.0 deploy --only firestore:rules,firestore:indexes
npx --yes firebase-tools@15.35.0 deploy --only hosting
```
If you already have Firebase CLI logged in globally, `firebase` works instead of `npx --yes firebase-tools@15.35.0`.

## Create first admin (required for /admin/)
1. Authentication → Users → Add user (email + password). Copy **UID**.
2. Firestore → `users` collection → document ID = **UID**:
   - `role` (string): `super_admin`
   - `fullName` (string)
   - `email` (string)
   - `createdAt` (timestamp)

## Test
- https://utakah-picnic.web.app/account.html — register/login
- https://utakah-picnic.web.app/reservation.html — submit (creates Firestore docs)
- https://utakah-picnic.web.app/track.html — track with booking ref + phone
- https://utakah-picnic.web.app/bookings.html — signed-in history
If stale: hard refresh or `?fresh=1`.

## If something fails
Paste the exact error text (I can’t read images). Common: auth/configuration-not-found = Email/Password not enabled; permission-denied = rules/Auth/field mismatch.
