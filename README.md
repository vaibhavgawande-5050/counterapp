# Counter App (Expo)

Offline counter with profile (name, phone, gallery image). Build APK via EAS.

## Setup

1. Install Node.js LTS and Git
2. Install Expo CLI: `npm i -g expo-cli` (optional)
3. In this folder:
   - Install deps: `npm i`
   - Login to Expo (required for EAS): `npx eas login`
   - Initialize EAS (once): `npx eas init --non-interactive --id counter-app`

## Run locally (device)

- `npm run start` and scan QR in Expo Go

## Build APK (no Android Studio needed)

```bash
npx eas build -p android --profile preview
```

- Download the APK from the printed build URL when finished.

## Notes
- Data is stored offline via AsyncStorage
- Image is copied to app documents directory via expo-file-system
- Gallery permissions requested at runtime via expo-image-picker


