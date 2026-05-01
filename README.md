# Oryna Reply

Oryna Reply is a beta-ready customer email assistant for small businesses.

It connects to a Gmail inbox, reviews new customer emails, and decides whether
to auto-reply, prepare a draft, or ignore the message. Sensitive or unclear
messages are held for human review.

## Local Development

```bash
npm install
npm run dev
```

For local automatic polling:

```bash
npm run poll:mail
```

## Production

Use the values in `.env.example`, configure Gmail OAuth, and attach the Pub/Sub
push subscription described in `docs/gmail-pubsub-setup.md`.
