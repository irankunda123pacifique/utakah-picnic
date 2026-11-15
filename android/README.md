# UTAKAH Android app (Trusted Web Activity)

This project packages the live UTAKAH site (https://utakah-picnic.web.app) as a
real Android app using a Trusted Web Activity (TWA). The installed APK opens
UTAKAH full-screen without browser UI — it is an app, not a bookmark shortcut.

## Build the APK

1. Install Android Studio (with SDK 34 and JDK 17+).
2. Open this `android/` folder as a project.
3. Generate a signing key:
   - Build > Generate Signed Bundle / APK > APK > Create new keystore.
   - Or from a terminal:
     `keytool -genkeypair -v -keystore utakah-release.jks -alias utakah -keyalg RSA -keysize 2048 -validity 10000`
4. Create `android/keystore.properties`:
   ```
   storeFile=utakah-release.jks
   storePassword=YOUR_PASSWORD
   keyAlias=utakah
   keyPassword=YOUR_PASSWORD
   ```
5. Build the release APK: `./gradlew assembleRelease`
   (or Build > Build APK(s) in Android Studio).
6. The APK is written to `app/build/outputs/apk/release/app-release.apk`.
   Rename it to `UTAKAH.apk` and copy it to `public/download/UTAKAH.apk`.

## Verify app links (removes the URL bar)

1. Get the signing fingerprint:
   `keytool -list -v -keystore utakah-release.jks -alias utakah`
2. Put the SHA-256 fingerprint in **both**:
   - `public/.well-known/assetlinks.json` (served at
     https://utakah-picnic.web.app/.well-known/assetlinks.json)
   - `app/src/main/res/values/strings.xml` (`asset_statements`)
3. Deploy hosting, then install the APK. If the URL bar still shows, the
   fingerprint or package name does not match.

## Notes

- The TWA uses the user's Chrome/Chromium browser engine, so the site keeps
  working exactly as deployed (Firebase Auth, Firestore, PWA updates).
- `local.properties` is intentionally not included; Android Studio creates it.
- Never publish `utakah-release.jks` or `keystore.properties` — they are the
  app signing identity.
- Alternative: https://www.pwabuilder.com can generate a TWA APK from the live
  URL without maintaining this project.
