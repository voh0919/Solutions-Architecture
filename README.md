# Solutions Architecture Capstone

A full-stack web app for managing school district construction projects across the pre-referendum and post-referendum phases, with Google Sheets export and Auth0 sign-in. Built for Solutions Architecture as our senior-year capstone, Sep 2025 to June 2026.

**Team:** Vivian Oh ([@voh0919](https://github.com/voh0919)), Liam Strauser ([@liamstrauser](https://github.com/liamstrauser)) and Martina Lipczyk ([@martinalipczyk](https://github.com/martinalipczyk)). Shared here with the team's and the client's permission; the original repository is private.

### What's not in this copy

To keep credentials and client records private, this copy leaves out:

- `deploy.zip`, a build artifact that bundled a service-account key
- the district seed scripts (`seed-districts.js`, `seed-postref.js`, `seed-preref-fairlawn.js`) and the reference budget spreadsheets, screenshots and PDF reports they came from
- `error.txt` and other local files

The app still builds and runs; you just start with an empty database (or `server/prisma/seed.js`) instead of real district data, and the report-download endpoint expects you to supply your own PDFs. The certbot email in `server/.ebextensions/https.config` is a placeholder.

---

A web application for managing school district construction project data across Pre-Referendum and Post-Referendum phases, with Google Sheets export and Auth0 authentication.

## Tech Stack

- **Frontend:** React 19, Vite, Material UI, React Router
- **Backend:** Node.js, Express 5
- **Database:** PostgreSQL via Prisma ORM
- **Auth:** Auth0
- **Google Integration:** Google Sheets API + Google Drive API (OAuth2)
- **AI:** Google Gemini
- **Deployment:** AWS Elastic Beanstalk + nginx reverse proxy

---

## Project Structure

```
rapid_prototype/
├── src/                  # React frontend
│   ├── components/       # Shared components (Nav, modals, etc.)
│   ├── pages/            # Page components (preRef, postRef, etc.)
│   ├── hooks/            # Custom hooks
│   └── context/          # React context (color mode, etc.)
├── server/
│   ├── src/
│   │   ├── server.js     # Express app entry point
│   │   ├── prisma.js     # Prisma client singleton
│   │   ├── seed-districts.js
│   │   ├── seed-preref-fairlawn.js
│   │   └── seed-postref.js
│   └── prisma/
│       ├── schema.prisma
│       └── migrations/
├── deploy.sh             # Build + zip script for EB deployment
└── package.json
```

---

## Local Development Setup

### Prerequisites

- Node.js 18+
- PostgreSQL database (local or hosted)
- An Auth0 account and application configured
- Google Cloud project with Sheets and Drive APIs enabled

### 1. Clone the repo

```bash
git clone <repo-url>
cd rapid_prototype
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Install backend dependencies

```bash
cd server
npm install
```

### 4. Configure environment variables

Create a `.env` file inside `server/`:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/yourdb

GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=http://localhost:3001/oauth2callback
GOOGLE_REFRESH_TOKEN=your-google-refresh-token

GEMINI_API_KEY=your-gemini-api-key
```

> **Getting the Google refresh token:** Run `node src/get-refresh-token.mjs` from the `server/` directory and follow the prompts. This performs the one-time OAuth consent flow and prints the refresh token to copy into your `.env`.

### 5. Set up the database

Run Prisma migrations to create the schema:

```bash
cd server
npx prisma migrate deploy
```


### 6. Run the development servers

In one terminal, start the backend:

```bash
cd server
npm run dev
```

In another terminal, start the frontend:

```bash
cd rapid_prototype
npm run dev
```

The frontend runs on `http://localhost:5173` and proxies API calls to the backend at `http://localhost:3001`.

---

## Deployment (AWS Elastic Beanstalk)

### First-time setup

```bash
cd server
eb init    # configure your EB application
eb create  # create the environment
```

Set environment variables on EB:

```bash
eb setenv \
  DATABASE_URL=... \
  GOOGLE_CLIENT_ID=... \
  GOOGLE_CLIENT_SECRET=... \
  GOOGLE_REDIRECT_URI=... \
  GOOGLE_REFRESH_TOKEN=... \
  GEMINI_API_KEY=...
```

### Deploying updates

From the `rapid_prototype/` root, run the deploy script:

```bash
bash deploy.sh
```

This will:
1. Build the React frontend (`npm run build`)
2. Copy the `dist/` output into `server/dist/`
3. Zip the server directory (excluding `node_modules`, `.env`, uploads, and other ignored files)
4. Run `eb deploy` to upload and deploy to Elastic Beanstalk

### nginx

The app uses a custom nginx config at `server/.platform/nginx/conf.d/https.conf` which Elastic Beanstalk picks up automatically. nginx handles HTTPS termination using an SSL certificate for `solutionsarch-capstone.com` and reverse-proxies all traffic to the Express server running on port 8080.

---

## Auth0 Configuration

Auth0 is configured directly in `src/main.jsx`. The domain and client ID are hardcoded for the project's Auth0 tenant. To use a different Auth0 application, update those values and ensure the following are configured in the Auth0 dashboard:

- **Allowed Callback URLs:** `https://solutionsarch-capstone.com/home`
- **Allowed Logout URLs:** `https://solutionsarch-capstone.com/login`
- **Allowed Web Origins:** `https://solutionsarch-capstone.com`

The Express backend validates Auth0 JWTs using the `express-oauth2-jwt-bearer` middleware, configured to accept tokens for audience `https://solutions-architecture-api`.
