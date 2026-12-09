# LifeLog App

Expo (development build) client for the private LifeLog asset vault.

## Stack

- Expo Router + TypeScript
- TanStack Query, Zustand
- React Hook Form + Zod
- expo-secure-store (tokens)
- expo-local-authentication + PIN lock
- expo-screen-capture (screenshot blocking)

## Setup

1. Start the backend: `cd ../backend && make run`
2. Copy env and set your API URL:

```bash
cp .env.example .env
```

- iOS Simulator: `http://127.0.0.1:4100/api/v1`
- Android Emulator: `http://10.0.2.2:4100/api/v1`
- Physical device: `http://YOUR_LAN_IP:4100/api/v1`

3. Run the app:

```bash
make run
# or: npx expo start
```

Then press `i` / `a`, or scan the QR with a dev client / Expo Go.

## Features in this phase

- Login / first-time register (setup secret)
- PIN + biometric unlock, auto-lock in background, screenshot blocking
- Dashboard (totals, value by type, upcoming dates with BS+AD)
- Asset list with type / status / tag / search filters
- Dynamic create/edit forms driven by AssetType field definitions
- Unit helpers (ropani / bigha / tola) on detail screens

## Later phases

Attachments, encrypted backup/restore, local reminder notifications, custom type builder UI, CSV export.
