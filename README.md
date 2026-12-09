# Check RO — Product Inspection Checklist

React Native + Expo app for recording RO machine product names, colours, optional descriptions and checked/pending inspection status.

## Features
- Create products with a required name and one or more colours.
- Add an optional product description.
- Preview colour swatches for common colour names.
- Tick products as Checked or leave them Pending.
- Total, Checked and Pending dashboard counts.
- Search and filter products.
- Delete individual products and clear all records with confirmation.
- Inspection completion report.
- Local device persistence with AsyncStorage.
- Starts with an empty product list; no mock products are added.

## Run locally
Requires Node.js 22+ and npm.

```bash
npm install
npx expo start
```

## Download Android APK
Every push to main or master triggers the workflow at `.github/workflows/android-apk.yml`.

1. Open the repository's Actions tab.
2. Select the latest Build Android APK run.
3. When the run succeeds, download the `check-ro-debug-apk` artifact.
4. Extract the downloaded ZIP and install `app-debug.apk` on Android.

This is a debug-signed APK for internal testing, not a Play Store production release.

## Data storage
Records are saved locally on the device. Cloud sync, user accounts, barcode scanning and multi-device sync are not included.
