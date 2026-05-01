import fs from "node:fs";
import path from "node:path";

const envPath = path.join(process.cwd(), ".env.local");

if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);

  for (const line of lines) {
    const match = line.match(/^\s*([^#][^=]+)=(.*)$/);

    if (match) {
      process.env[match[1].trim()] = match[2].trim();
    }
  }
}

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const secret = process.env.APP_CRON_SECRET || process.env.CRON_SECRET;
const intervalMs = Number(process.env.MAILPILOT_POLL_INTERVAL_MS || 60_000);

if (!secret) {
  console.error("Missing APP_CRON_SECRET or CRON_SECRET in .env.local.");
  process.exit(1);
}

async function pollOnce() {
  const startedAt = new Date();

  try {
    const response = await fetch(`${appUrl}/api/gmail/check-new?secret=${secret}`, {
      method: "GET",
    });
    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error(
        `[${startedAt.toLocaleTimeString()}] Mail poll failed: ${
          payload.error || response.statusText
        }`,
      );
      return;
    }

    const processed = Array.isArray(payload.results)
      ? payload.results.reduce((count, inbox) => count + (inbox.results?.length || 0), 0)
      : 0;

    console.log(
      `[${startedAt.toLocaleTimeString()}] Mail poll complete. ${processed} result${
        processed === 1 ? "" : "s"
      }.`,
    );
  } catch (error) {
    console.error(
      `[${startedAt.toLocaleTimeString()}] Mail poll error: ${
        error instanceof Error ? error.message : "Unknown error"
      }`,
    );
  }
}

console.log(`MailPilot local poller running every ${intervalMs / 1000}s.`);
console.log(`Polling ${appUrl}/api/gmail/check-new`);

await pollOnce();
setInterval(pollOnce, intervalMs);
