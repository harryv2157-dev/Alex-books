# Your Library, phone app

One Expo app for iPhone and Android. It talks to the website's server (`/api/app/*`), so books, notes and accounts are shared.
Everything is native except the 3D shelf, which is the website's own shelf shown in a frame.

## Before the first build

1. `npm install`, then `npx eas-cli login` and `npx eas-cli init`.
2. Settle the app's id in `app.config.ts` (`com.vassiliou.library`). It can't change after the first upload.
3. **Google**: in the same Google Cloud project as the website, create an Android client (package name plus the SHA-1 from
   `npx eas-cli credentials`) and an iOS client (bundle id). Then set, for each EAS environment:
   - `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`: the website's client id, the same value as the server's `GOOGLE_CLIENT_ID`
   - `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`: the new iOS client id
4. **Apple**: turn on Sign in with Apple for the app id, and create a key for it. On the server set `APPLE_APP_ID` to the app id,
   plus `APPLE_TEAM_ID`, `APPLE_KEY_ID` and `APPLE_PRIVATE_KEY` so deleting an account also revokes Apple's side.

## Building

- To try on a phone: `npx eas-cli build --profile preview --platform android` (gives an installable file) or `--platform ios`.
- For the stores: `npx eas-cli build --profile production --platform all`, then `npx eas-cli submit`.

Sign-in and voice notes use native code, so they don't run in Expo Go.

## Checks

`npm run typecheck`, `npx expo-doctor`, `npx expo export -p ios -p android`.
