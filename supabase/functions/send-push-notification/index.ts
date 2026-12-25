import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

interface WebPushSubscription {
  endpoint: string;
  expirationTime?: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
}

interface WebhookRecord {
  id?: string | number;
  type?: string;
}

interface DatabaseWebhookPayload {
  type?: string;
  schema?: string;
  table?: string;
  record?: WebhookRecord | null;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isWebPushSubscription(value: unknown): value is WebPushSubscription {
  if (!isRecord(value) || typeof value.endpoint !== 'string' || !isRecord(value.keys)) {
    return false;
  }
  return (
    typeof value.keys.p256dh === 'string' &&
    typeof value.keys.auth === 'string'
  );
}

function getStatusCode(error: unknown): number | null {
  if (!isRecord(error) || typeof error.statusCode !== 'number') return null;
  return error.statusCode;
}

function secretsMatch(expected: string, supplied: string): boolean {
  const expectedBytes = new TextEncoder().encode(expected);
  const suppliedBytes = new TextEncoder().encode(supplied);
  if (expectedBytes.length !== suppliedBytes.length) return false;

  let difference = 0;
  for (let index = 0; index < expectedBytes.length; index += 1) {
    difference |= expectedBytes[index] ^ suppliedBytes[index];
  }
  return difference === 0;
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  const webhookSecret = Deno.env.get('WEBHOOK_SECRET');
  const suppliedSecret = request.headers.get('x-webhook-secret');
  if (!webhookSecret || !suppliedSecret || !secretsMatch(webhookSecret, suppliedSecret)) {
    return jsonResponse({ error: 'Unauthorized.' }, 401);
  }

  const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY');
  const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY');
  const vapidSubject = Deno.env.get('VAPID_SUBJECT');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (
    !vapidPublicKey ||
    !vapidPrivateKey ||
    !vapidSubject ||
    !supabaseUrl ||
    !serviceRoleKey
  ) {
    console.error('Web Push function is missing one or more required environment variables.');
    return jsonResponse({ error: 'Push notification service is not configured.' }, 500);
  }

  let payload: DatabaseWebhookPayload;
  try {
    const body: unknown = await request.json();
    if (!isRecord(body)) {
      return jsonResponse({ error: 'Invalid webhook payload.' }, 400);
    }
    payload = body as DatabaseWebhookPayload;
  } catch {
    return jsonResponse({ error: 'Webhook payload must be valid JSON.' }, 400);
  }

  if (
    payload.type !== 'INSERT' ||
    payload.schema !== 'public' ||
    payload.table !== 'admin_notifications' ||
    !payload.record
  ) {
    return jsonResponse({ skipped: true, reason: 'Unsupported database event.' });
  }

  const notificationType = payload.record.type;
  if (notificationType !== 'signup' && notificationType !== 'counselling_request') {
    return jsonResponse({ skipped: true, reason: 'Unsupported admin notification type.' });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

    const { data, error } = await supabase
      .from('admin_push_subscriptions')
      .select('endpoint, subscription');
    if (error) {
      console.error('Could not load admin push subscriptions:', error.message);
      return jsonResponse({ error: 'Could not load push subscriptions.' }, 500);
    }

    const subscriptions = new Map<string, WebPushSubscription>();
    for (const row of data ?? []) {
      if (typeof row.endpoint === 'string' && isWebPushSubscription(row.subscription)) {
        subscriptions.set(row.endpoint, row.subscription);
      }
    }

    const title =
      notificationType === 'signup'
        ? 'New student signup'
        : 'New counselling request';
    const message = JSON.stringify({
      title,
      body: 'Open the Arthaprakriya admin portal to review it.',
      tag: `arthaprakriya-admin-${String(payload.record.id ?? 'update')}`,
    });

    let sent = 0;
    let failed = 0;
    await Promise.all(
      [...subscriptions.entries()].map(async ([endpoint, subscription]) => {
        try {
          await webpush.sendNotification(subscription, message);
          sent += 1;
        } catch (sendError) {
          failed += 1;
          const statusCode = getStatusCode(sendError);
          if (statusCode === 404 || statusCode === 410) {
            const { error: deleteError } = await supabase
              .from('admin_push_subscriptions')
              .delete()
              .eq('endpoint', endpoint);
            if (deleteError) {
              console.error('Could not remove an expired push subscription:', deleteError.message);
            }
          } else {
            console.error('Push delivery failed:', statusCode ?? 'unknown status');
          }
        }
      }),
    );

    return jsonResponse({ sent, failed });
  } catch (error) {
    console.error(
      'Push notification delivery failed:',
      error instanceof Error ? error.message : 'Unknown error',
    );
    return jsonResponse({ error: 'Push notification delivery failed.' }, 500);
  }
});
