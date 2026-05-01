# Gmail Pub/Sub Setup

Oryna Reply can process new mail in two ways:

1. Manual or scheduled polling through `/api/gmail/check-new`.
2. Gmail push notifications through Pub/Sub into `/api/pubsub/gmail`.

For local testing, polling is usually enough. For automatic production behavior, configure Pub/Sub push.

## Local Automatic Polling

Vercel Cron does not run on your laptop, and Pub/Sub cannot push to `localhost`.
To make local development process mail automatically, run two terminals:

```bash
npm run dev
```

```bash
npm run poll:mail
```

The poller checks `/api/gmail/check-new` every 60 seconds by default. You can
change the interval in `.env.local`:

```env
MAILPILOT_POLL_INTERVAL_MS=30000
```

## Topic

Use this value in `.env.local`:

```env
GMAIL_PUBSUB_TOPIC=projects/mailpilot-ai-495009/topics/mailpilot-gmail-watch
```

The topic must grant this principal publish access:

```text
gmail-api-push@system.gserviceaccount.com
```

Role:

```text
Pub/Sub Publisher
```

## Push Subscription

Create a Pub/Sub subscription attached to the topic.

Subscription type:

```text
Push
```

Push endpoint:

```text
https://YOUR_DEPLOYED_DOMAIN/api/pubsub/gmail?token=YOUR_APP_CRON_SECRET
```

For local testing with a tunnel, it would look like:

```text
https://YOUR_NGROK_DOMAIN.ngrok-free.app/api/pubsub/gmail?token=YOUR_APP_CRON_SECRET
```

Google Pub/Sub cannot push to `localhost`, so local automatic push needs a tunnel or a Vercel deployment.

## Vercel Cron

`vercel.json` runs:

- `/api/cron/renew-gmail-watch` daily to renew Gmail watches.
- `/api/gmail/check-new` every 10 minutes as a fallback poller.

In Vercel, set `CRON_SECRET` to the same value as `APP_CRON_SECRET`.

## Why Auto-Reply Might Not Fire

Oryna Reply will only auto-reply when all of these are true:

- Gmail is connected.
- Inbox monitoring was started successfully.
- Pub/Sub push subscription or polling route has processed the message.
- Business `auto_reply_enabled` is true.
- The AI classifier returns `auto_reply` with confidence at least `0.78`.
- Backend safety rules do not downgrade it to `draft_only` or `ignore`.

Complaints, refunds, legal messages, internal mail, invoices, no-reply senders,
newsletters, spam, job applications, unclear messages, and low-confidence replies
are intentionally not auto-sent.
