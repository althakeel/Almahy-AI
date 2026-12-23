# Almahy AI

Dashboard and WhatsApp assistant for Almahy for Legal Services.

## Run locally

1. Copy `.env.example` to `.env.local` and fill in the values.
2. Install and start:

```bash
npm install
npm run dev
```

The dashboard runs at `http://localhost:3000/`.

## Private files

Do not commit `.env.local` or the `data` folder. Those hold passwords, API keys, chats, and uploaded files.

Keys saved on the Connections page are stored in `data/connections.json`.
