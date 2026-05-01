import { google } from "googleapis";
import type { gmail_v1 } from "googleapis";
import { decryptSecret } from "@/lib/crypto";
import { cleanEmailBody, decodeBase64Url, stripHtml } from "@/lib/email-cleaner";
import { getAppUrl, requireEnv } from "@/lib/env";

const gmailScopes = [
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.modify",
  "https://www.googleapis.com/auth/gmail.send",
  "https://www.googleapis.com/auth/gmail.compose",
  "https://www.googleapis.com/auth/userinfo.email",
];

export function getGoogleOAuthClient() {
  return new google.auth.OAuth2(
    requireEnv("GOOGLE_CLIENT_ID"),
    requireEnv("GOOGLE_CLIENT_SECRET"),
    process.env.GOOGLE_REDIRECT_URI ||
      `${getAppUrl()}/api/auth/callback/google`,
  );
}

export function buildGmailOAuthUrl(state: string) {
  const client = getGoogleOAuthClient();

  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: gmailScopes,
    state,
  });
}

export async function getGmailProfile(accessToken: string) {
  const client = getGoogleOAuthClient();
  client.setCredentials({ access_token: accessToken });

  const gmail = google.gmail({ version: "v1", auth: client });
  const { data } = await gmail.users.getProfile({ userId: "me" });

  if (!data.emailAddress) {
    throw new Error("Gmail account did not return an email address.");
  }

  return data;
}

type StoredInbox = {
  access_token_encrypted: string;
  refresh_token_encrypted: string;
};

export function getAuthorizedGmailClient(inbox: StoredInbox) {
  const client = getGoogleOAuthClient();
  client.setCredentials({
    access_token: decryptSecret(inbox.access_token_encrypted),
    refresh_token: decryptSecret(inbox.refresh_token_encrypted),
  });

  return google.gmail({ version: "v1", auth: client });
}

export async function listRecentInboxMessages(
  gmail: gmail_v1.Gmail,
  maxResults = 10,
) {
  const { data } = await gmail.users.messages.list({
    userId: "me",
    labelIds: ["INBOX"],
    q: "newer_than:14d -from:me",
    maxResults,
  });

  return data.messages || [];
}

export async function getGmailMessage(gmail: gmail_v1.Gmail, messageId: string) {
  const { data } = await gmail.users.messages.get({
    userId: "me",
    id: messageId,
    format: "full",
  });

  return data;
}

export async function listGmailHistoryMessageIds(
  gmail: gmail_v1.Gmail,
  startHistoryId: string,
) {
  const messageIds = new Set<string>();
  let pageToken: string | undefined;
  let latestHistoryId = startHistoryId;

  do {
    const { data } = await gmail.users.history.list({
      userId: "me",
      startHistoryId,
      historyTypes: ["messageAdded"],
      labelId: "INBOX",
      pageToken,
    });

    for (const history of data.history || []) {
      if (history.id) {
        latestHistoryId = history.id;
      }

      for (const added of history.messagesAdded || []) {
        if (added.message?.id) {
          messageIds.add(added.message.id);
        }
      }
    }

    if (data.historyId) {
      latestHistoryId = data.historyId;
    }

    pageToken = data.nextPageToken || undefined;
  } while (pageToken);

  return {
    messageIds: [...messageIds],
    latestHistoryId,
  };
}

export async function startGmailWatch(gmail: gmail_v1.Gmail) {
  const { data } = await gmail.users.watch({
    userId: "me",
    requestBody: {
      topicName: requireEnv("GMAIL_PUBSUB_TOPIC"),
      labelIds: ["INBOX"],
      labelFilterBehavior: "include",
    },
  });

  return data;
}

function getHeader(message: gmail_v1.Schema$Message, name: string) {
  return (
    message.payload?.headers?.find(
      (header) => header.name?.toLowerCase() === name.toLowerCase(),
    )?.value || ""
  );
}

function collectBodyParts(part?: gmail_v1.Schema$MessagePart): {
  text: string[];
  html: string[];
} {
  if (!part) {
    return { text: [], html: [] };
  }

  const text: string[] = [];
  const html: string[] = [];

  if (part.mimeType === "text/plain" && part.body?.data) {
    text.push(decodeBase64Url(part.body.data));
  }

  if (part.mimeType === "text/html" && part.body?.data) {
    html.push(stripHtml(decodeBase64Url(part.body.data)));
  }

  for (const child of part.parts || []) {
    const collected = collectBodyParts(child);
    text.push(...collected.text);
    html.push(...collected.html);
  }

  return { text, html };
}

export function parseGmailMessage(message: gmail_v1.Schema$Message) {
  const parts = collectBodyParts(message.payload || undefined);
  const bodyText = (parts.text.join("\n\n") || parts.html.join("\n\n")).trim();
  const subject = getHeader(message, "Subject") || "(No subject)";

  return {
    providerMessageId: message.id || "",
    providerThreadId: message.threadId || "",
    historyId: message.historyId || "",
    subject,
    from: getHeader(message, "From"),
    to: getHeader(message, "To"),
    date: getHeader(message, "Date"),
    messageIdHeader: getHeader(message, "Message-ID"),
    referencesHeader: getHeader(message, "References"),
    bodyText,
    cleanedBodyText: cleanEmailBody(bodyText),
  };
}

function encodeBase64Url(value: string) {
  return Buffer.from(value)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function buildReplyRaw({
  to,
  from,
  subject,
  body,
  threadMessageId,
  references,
}: {
  to: string;
  from: string;
  subject: string;
  body: string;
  threadMessageId?: string | null;
  references?: string | null;
}) {
  const normalizedSubject = /^re:/i.test(subject) ? subject : `Re: ${subject}`;
  const headers = [
    `To: ${to}`,
    `From: ${from}`,
    `Subject: ${normalizedSubject}`,
    "Content-Type: text/plain; charset=utf-8",
    "MIME-Version: 1.0",
  ];

  if (threadMessageId) {
    headers.push(`In-Reply-To: ${threadMessageId}`);
    headers.push(`References: ${[references, threadMessageId].filter(Boolean).join(" ")}`);
  }

  return encodeBase64Url(`${headers.join("\r\n")}\r\n\r\n${body}`);
}

export async function sendGmailThreadReply({
  gmail,
  to,
  from,
  subject,
  body,
  threadId,
  messageIdHeader,
  referencesHeader,
}: {
  gmail: gmail_v1.Gmail;
  to: string;
  from: string;
  subject: string;
  body: string;
  threadId: string;
  messageIdHeader?: string | null;
  referencesHeader?: string | null;
}) {
  const raw = buildReplyRaw({
    to,
    from,
    subject,
    body,
    threadMessageId: messageIdHeader,
    references: referencesHeader,
  });

  const { data } = await gmail.users.messages.send({
    userId: "me",
    requestBody: {
      raw,
      threadId,
    },
  });

  return data;
}

export async function createGmailDraftReply({
  gmail,
  to,
  from,
  subject,
  body,
  threadId,
  messageIdHeader,
  referencesHeader,
}: {
  gmail: gmail_v1.Gmail;
  to: string;
  from: string;
  subject: string;
  body: string;
  threadId: string;
  messageIdHeader?: string | null;
  referencesHeader?: string | null;
}) {
  const raw = buildReplyRaw({
    to,
    from,
    subject,
    body,
    threadMessageId: messageIdHeader,
    references: referencesHeader,
  });

  const { data } = await gmail.users.drafts.create({
    userId: "me",
    requestBody: {
      message: {
        raw,
        threadId,
      },
    },
  });

  return data;
}
