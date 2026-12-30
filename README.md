# Rabin Portfolio Pro — Cloud Ready

Responsive portfolio website and private CMS. Uses Supabase Postgres for persistent content and Supabase Storage for uploaded assets. See **START_HERE.txt** for setup, deployment, and verification steps.

## Local run

```bash
cp .env.example .env
# Fill the environment variables in .env
npm install
npm start
```

Public site: `http://localhost:3000`  
Admin: `http://localhost:3000/admin`

## Required environment variables

`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `SESSION_SECRET` (at least 32 characters). See `.env.example`.

Run `sql/setup.sql` once in Supabase SQL Editor before starting the app.

## Security notes

Never expose the Supabase service-role key in browser code or a public repository. Set environment variables in the hosting dashboard. Use HTTPS in production. Keep the Supabase project and storage within quota and back up content/assets regularly.
