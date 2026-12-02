# LoveDoes

Personalized love-page generator: React + Vite frontend, Node.js/Express API, MySQL.

## Stack

- Frontend: React, Vite, React Router
- Backend: Node.js, Express, Multer
- Database: MySQL (`mylove_db`)

## Setup

1. Start MySQL locally.
2. Copy credentials into `backend/.env` (already set for local development).
   For MySQL TLS, set `DB_SSL=true` and `DB_SSL_CA=./certs/ca.pem`; the CA path is relative to `backend`.
3. Install and initialize:

```bash
cd backend
npm install
npm run db:init
npm run dev
```

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

The Vite dev server proxies `/api` and `/uploads` to http://localhost:4000.

## Admin

Open http://localhost:5173/admin/login (or the port Vite prints).

Default local admin (change in `backend/.env`):

- Email: `admin@lovedoes.local`
- Password: `LoveAdmin@123`

## Flow

Landing → Create (names, occasion, photos, memories, message, personal song, theme) → unique URL `/love/:slug` → recipient:

Welcome → Our Story → Memories → Letter → Heart pause → “Are you ready to be my Valentine?” (YES / runaway NO) → celebration + 30s 9:16 love status download.

Free pages expire after 30 days. Photos: JPEG/PNG/WEBP. Personal audio: MP3/WAV/M4A up to 12 MB. If a browser cannot record video, a story-card image is offered instead.


## Production notes

Keep the frontend on Netlify and point it at the hosted API. Production API requests default to `https://lovedoes.onrender.com`; set the frontend build variable `VITE_API_URL` to a different backend origin if needed. In local development, the existing Vite proxy still routes requests to `http://localhost:4000`. The backend's `FRONTEND_ORIGIN` must match the deployed frontend origin for cross-origin requests. Never commit real production secrets. Put `DB_PASSWORD` only in server environment variables.

The backend runs the Unicode migration before starting. You can also run `npm run db:migrate:unicode` from the backend directory manually. Re-enter any message that was already stored as question marks; those original characters cannot be recovered from the corrupted value.

For production admin recovery, set `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` (at least 12 characters) in the backend host. To create or reactivate that account without reseeding other tables, run `npm run admin:sync` once against the production database. On Render Free, temporarily set the Build Command to `npm install && npm run admin:sync`, deploy once, then restore the Build Command to `npm install` and deploy again. Do not leave the admin sync command in the normal build, because it resets the admin password to the environment value on every build.

Production file uploads require persistent storage. Configure `CLOUDINARY_URL` or all three `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` variables on the backend host. Alternatively, attach a persistent disk to the Render service, set `UPLOAD_DIR` to an absolute path on its mount (for example, `/var/data/uploads` for a disk mounted at `/var/data`), and set `PERSISTENT_UPLOADS=true`. Without Cloudinary or an explicitly configured persistent disk, uploads are rejected in production rather than saved to Render's temporary filesystem. Re-upload photos for pages whose old local files were already removed.
