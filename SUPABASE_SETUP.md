# Supabase setup for FINTRACK AI

## 1. Apply database migration
In your Supabase project, open **SQL Editor → New query**, paste the contents of
`supabase/migrations/202612010001_initial_schema.sql`, and run it.

This creates profiles, wallets, categories, transactions, receipts, and budgets.
Row Level Security (RLS) is enabled so authenticated users can only access their own
records. Default categories can be shared (their `user_id` is NULL).

The migration also creates a **private** Storage bucket named `receipts`.
Receipt object paths must start with the signed-in user's UUID, for example:
`<user-uuid>/<receipt-file-name>`.

## 2. Configure app environment
Create `.env.local` in the project root (never commit this file):

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

Use the Project URL and publishable/anon key from **Project Settings → API**.
The publishable/anon key is intended for client use when RLS is correctly configured.
Never expose the `service_role` key in browser code or commit it to GitHub.

## 3. Authentication
In Supabase Dashboard, open **Authentication → URL Configuration** and set:
- Site URL: your local URL during development, `http://localhost:3000`
- Redirect URL: `http://localhost:3000/**`

For production, add the deployed domain separately.

## Important
This migration is the database/security foundation. It does not by itself connect the
existing prototype screens to live data, nor does it activate LLM or OCR providers.
Those are subsequent integration steps and require provider credentials/configuration.
