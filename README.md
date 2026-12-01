# LagID Auth

Android mobile frontend for the Lagos identity authentication and consent prototype. React Native, Expo SDK 54 and TypeScript. A working backend is required to access the app: no local sample accounts, mock API responses or standalone mode. Demo onboarding uses an operator activation code and a simulated face scan. No server or third-party website is included.

## Features

- Existing account sign-in with a username/password or backend-issued one-time code and native Android screen-lock confirmation.
- Dashboard and digital identity using the backend-returned profile.
- Camera QR scanning and screenshot import, request review, approval/denial and local authorisation receipts.
- Offline challenge-response after backend provisioning; the phone generates codes without a network call, while the server verifies them.
- Encrypted local credentials/profile, activity history, device lock and sign-out.

Use a provisioned one-time sign-in code, username/password, or the patched backend's activation-gated two-stage signup. It is not a production identity-proofing system.

## Setup (Windows, Android)

Install Node.js 22, npm, Android Studio, Android SDK/platform-tools and a compatible JDK for the Expo Android build. Android 11+ with a configured screen lock is required. From the project folder:

```powershell
npm install
Copy-Item .env.example .env
```

Start your backend on port 9090. Follow [BACKEND-CONTRACT.md](BACKEND-CONTRACT.md) for the required API and request/response types. For a physical Android phone connected via USB, enable USB debugging, approve the laptop and run:

```powershell
adb devices
adb reverse tcp:9090 tcp:9090
npm run android
```

`.env` for local loopback:

```env
EXPO_PUBLIC_API_URL=http://127.0.0.1:9090
LAGID_AUTH_LOCAL_HTTP=1
```

For the Android emulator use `http://10.0.2.2:9090`. For HTTPS use your API origin and set `LAGID_AUTH_LOCAL_HTTP=0`. Use a custom native build for cleartext loopback and custom URI scheme; rebuild after changing native config. Use only authorised synthetic sandbox data over loopback. Restart Metro with `npx expo start --clear` after public environment changes. Never put API keys or account secrets in Expo public environment variables.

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
