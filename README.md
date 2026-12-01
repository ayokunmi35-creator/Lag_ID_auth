# LagID Auth

Android mobile frontend for the Lagos identity authentication and consent prototype. React Native, Expo SDK 54 and TypeScript. A working backend is required to access the app: no local sample accounts, mock API responses, standalone mode, onboarding or face scanning. No server or third-party website is included.

## Features

- Existing account sign-in with a backend-issued one-time code and native Android screen-lock confirmation.
- Dashboard and digital identity using the backend-returned profile.
- Camera QR scanning and screenshot import, request review, approval/denial and local authorisation receipts.
- Offline challenge-response after backend provisioning; the phone generates codes without a network call, while the server verifies them.
- Encrypted local credentials/profile, activity history, device lock and sign-out.

The temporary sign-in flow is for existing operator-provisioned accounts only; onboarding will be added separately. It is not a production identity-proofing system.

## Setup (Windows, Android)

Install Node.js 22, npm, Android Studio, Android SDK/platform-tools and a compatible JDK for the Expo Android build. Android 11+ with a configured screen lock is required. From the project folder:

```powershell
npm install
Copy-Item .env.example .env
```

Start your backend on port 8080. Follow [BACKEND-CONTRACT.md](BACKEND-CONTRACT.md) for the required API and request/response types. For a physical Android phone connected via USB, enable USB debugging, approve the laptop and run:

```powershell
adb devices
adb reverse tcp:8080 tcp:8080
npm run android
```

`.env` for local loopback:

```env
EXPO_PUBLIC_API_URL=http://127.0.0.1:8080
LAGID_AUTH_LOCAL_HTTP=1
```

For the Android emulator use `http://10.0.2.2:8080`. For HTTPS use your API origin and set `LAGID_AUTH_LOCAL_HTTP=0`. Use a custom native build for cleartext loopback and custom URI scheme; rebuild after changing native config. Use only authorised synthetic sandbox data over loopback. Restart Metro with `npx expo start --clear` after public environment changes. Never put API keys or account secrets in Expo public environment variables.

Without a backend, the app can display the sign-in screen but cannot create a session or enter the dashboard. There is no bypass. Existing backend-issued cached sessions may unlock and generate offline responses; online operations still require the backend. Clear local session if the server state has been lost.

## Structure

| File | Responsibility |
|---|---|
| `App.tsx` | UI, navigation, native prompts and state |
| `src/service.ts` | Required API adapter and validation |
| `src/model.ts` | Shared DTOs |
| `src/protocol.ts` | HMAC, OCRA and strict QR parsing |
| `src/security.ts` | Android native authentication |
| `src/storage.ts` | SecureStore and local authorisation receipts |
| `BACKEND-CONTRACT.md` | Backend wiring and security requirements |
| `tests/protocol.test.mjs` | Independent cryptographic and parser tests; test vectors are not runtime credentials |

## Verification

```powershell
npm test
npm run typecheck
npx expo export --platform android
```

CI runs the same checks; it does not deploy. Protocol unit tests and source syntax checks are performed at handoff. A complete dependency install, full app typecheck, native build, physical-device test and backend integration test remain to be completed. No APK is included. The UI is a prototype, not an official identity credential or production authentication system. Native screen-lock success is not remotely attested; see the backend contract for limitations.

## Standalone Android test APK

The `Build Android APK` GitHub Actions workflow runs on mobile source changes and can also be started manually. Open its successful run and download `LagID-Auth-Android-APK` from Artifacts, extract the zip and install `app-release.apk` on Android 11+. This is a test-signed release-mode build, not a Play Store release. On sign-in tap Backend address, enter the exact trusted Render HTTPS origin and save it. The runtime address is stored in SecureStore; it can be changed only with no saved session. Set a device screen lock, then use an operator-issued code. There is no standalone authentication mode. Never enter a sign-in code into an unfamiliar server.
