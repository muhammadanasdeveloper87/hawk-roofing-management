# IRS Team App

Expo SDK 58, React Native and TypeScript. The app is intended for IRS Manager and Worker accounts on Android and iOS.

## Phase 1 foundation

- Live sign-in against the IRS backend (`POST /api/v1/auth/login`).
- Mobile token response selected with `X-IRS-Client: mobile`.
- Access and rotating refresh tokens stored with Expo SecureStore.
- Session restoration when the app is reopened, refresh-on-401 and sign-out/session revocation.
- Role gate for Manager and Worker accounts.
- Initial tab shell: Home, Jobs, Sites and Profile.
- Jobs and active building lists loaded from the existing API.

## Phase 2 job workflow

- Open job details from the Home recent-jobs list or Jobs tab.
- Read the job summary, site/client, assignment, reporter information and type-specific details.
- Change status to New, In Progress, Needs Approval or Completed. The backend records the status history and completion metadata.
- Add work notes. Notes are saved with their author and timestamp and appear in the job's activity history.
- Read original leak-report photos, team work photos and work-document metadata as separate groups.
- Read recent diary activity and completion information.
- Handle access being removed while a job is open by showing an access-changed state and returning to the Jobs list.

The mobile app does not expose editing of original leak-report details/photos to Managers or Workers. Those are Admin-only in the backend. This phase also does not add photo/document upload or inline file viewing; those remain separate follow-up work.

## Configure the API

Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to an address reachable from the device.

Examples:

- Android emulator: `http://10.0.2.2:4000/api/v1`
- iOS simulator: `http://localhost:4000/api/v1`
- Physical phone: `http://YOUR_COMPUTER_LAN_IP:4000/api/v1`

The backend must be running and reachable from the device. A physical phone cannot use the computer's `localhost`; use the computer's LAN IP and ensure the firewall allows the API port.

## Run locally

Node.js 22.13 or newer is required by this Expo SDK.

```bash
npm install
npm run typecheck
npx expo start
```

Install the matching Expo Go version where available, or use an EAS development/preview build for a native device build.

## EAS builds

```bash
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build -p android --profile preview
```

For an iOS device build, use an Apple Developer account and run:

```bash
npx eas-cli@latest build -p ios --profile preview
```

## API/auth notes

- Login uses the backend's `username` field (not email).
- Only `MANAGER` and `WORKER` users can enter this app. Admin, Client and Custodian accounts remain on their respective web/portal experiences.
- The backend access token currently lasts 15 minutes; the refresh token session currently lasts 30 days. The mobile client rotates the refresh token when it restores a session or receives an authenticated `401` response.
- Do not commit `.env` or real API credentials. `.env.example` contains only a local development example.

## App structure

```text
App.tsx
src/
  components/   shared fields, buttons, cards, screen headings and loading state
  context/      authenticated user/session state
  navigation/   Home, Jobs, Sites and Profile tab shell plus selected-job detail view
  screens/      login, home, jobs, sites, profile and job details
  services/     auth/session client and Team API data queries
  theme/        shared color and type tokens
```
