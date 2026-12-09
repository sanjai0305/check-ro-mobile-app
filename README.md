# Check RO — Offline Product Inspection App

React Native + Expo Android app. One product contains its own independent colour list, checklist items, and optional extra details. All data is stored locally on the device using AsyncStorage.

## Product workflow
1. Create one product using its name and optional description.
2. Open that product.
3. Add as many colours as needed. Every colour has its own checkbox; tick it when that colour has been checked.
4. Add as many checklist items as needed under the same product. Tick each item independently when completed.
5. Add optional extra details such as model number, serial number, or notes.
6. Changes are saved automatically on the phone.

## Offline storage
- No login, cloud database, backend, or sync is used.
- Network permissions are blocked in the Android app configuration.
- Existing local records are migrated from earlier Check RO storage keys when possible.
- Uninstalling the app removes its local data; use caution before uninstalling.

## Run locally
Requires Node.js 22+ and npm.

```bash
npm install
npx expo start
```

## Android APK
Every push to `main` or `master` triggers `.github/workflows/android-apk.yml`.

1. Open the repository's Actions tab.
2. Open the latest successful **Build Offline Android APK** run.
3. Download the `check-ro-offline-release-apk` artifact.
4. Extract the ZIP and install `app-release.apk`.

The workflow builds a release APK with the JavaScript bundle embedded and checks that the bundle is present inside the APK before uploading it.
