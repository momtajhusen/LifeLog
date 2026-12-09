# LifeLog

Private personal & family asset vault.

```
LifeLog/
├── backend/   # Node + Express + Mongo API
└── app/       # React Native (Expo Router)
```

## Quick start

Terminal 1 — API:

```bash
cd backend
cp .env.example .env   # first time
make install && make run
```

Terminal 2 — App:

```bash
cd app
cp .env.example .env   # set EXPO_PUBLIC_API_URL if needed
make run
```

From repo root: `make run` (backend) · `make run-app` (Expo).

## Login (dev)

- email: `lifelog@gmail.com`
- password: `password123`

Otherwise register once with the backend `SETUP_SECRET`.
