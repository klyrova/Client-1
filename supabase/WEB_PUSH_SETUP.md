# Admin Web Push setup

The app's existing `admin_notifications` table receives rows for new student
signups and counselling requests. The Edge Function is intended to receive a
Supabase Database Webhook for `public.admin_notifications` inserts.

## 1. Apply the subscription-table SQL

Apply `supabase/migrations/20261225230000_admin_push_subscriptions.sql` with
`npx supabase db push --project-ref YOUR_PROJECT_REF`, or run that file in the
Supabase SQL Editor (choose one method). The existing `public.is_admin()`
helper is used for row-level security. Do not create a separate admins table.

The existing `supabase/admin_notifications.sql` must also have been applied so
the app's notification triggers create the events that Web Push forwards.

## 2. Configure the app's public VAPID key

Set `VITE_VAPID_PUBLIC_KEY` to the same VAPID public key as
`VAPID_PUBLIC_KEY` in the local environment and in the Vercel project's
environment variables, then rebuild/redeploy the React app. This key is public
and is safe for the browser.

## 3. Deploy the Edge Function

From the project root, authenticate and link the Supabase CLI if not already
done:

```sh
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
```

Set these Edge Function secrets using the matching VAPID key pair and a
separate long random webhook secret:

```sh
npx supabase secrets set VAPID_PUBLIC_KEY=YOUR_VAPID_PUBLIC_KEY VAPID_PRIVATE_KEY=YOUR_VAPID_PRIVATE_KEY VAPID_SUBJECT=mailto:guidance@arthaprakriya.in WEBHOOK_SECRET=YOUR_LONG_RANDOM_WEBHOOK_SECRET
```

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided to hosted Supabase
Edge Functions by the platform. Never add the service-role key or VAPID private
key to Vercel frontend variables or client code.

Deploy without JWT verification because Database Webhooks authenticate with
the dedicated `x-webhook-secret` header instead. The function's
`verify_jwt = false` setting is in `supabase/config.toml`; the function still
validates `WEBHOOK_SECRET` itself:

```sh
npx supabase functions deploy send-push-notification --no-verify-jwt
```

## 4. Configure the Database Webhook after deployment

In Supabase Dashboard, open **Database → Webhooks** and create a webhook with:

- Table: `public.admin_notifications`
- Event: `INSERT`
- Method: `POST`
- URL: `https://YOUR_PROJECT_REF.supabase.co/functions/v1/send-push-notification`
- Header: `x-webhook-secret: YOUR_LONG_RANDOM_WEBHOOK_SECRET`

Use the same secret value configured as `WEBHOOK_SECRET`. Do not put that value
in the React app or commit it to the repository.

## 5. Enable and test

Deploy the React app with `VITE_VAPID_PUBLIC_KEY` configured. Sign in as an
admin, open the bell menu, choose **Enable notifications**, and grant the
browser permission. Create a test student signup or counselling request. The
existing in-app notification and sound remain active while the admin page is
visible; the service worker shows a system notification when it is not.

For delivery while Chrome is closed on Windows, Chrome's background-app
setting and Windows notification permissions must allow it. Browser/OS
settings can still affect delivery.
