const signatureMarkers = [
  "\n-- ",
  "\nthanks,",
  "\nthank you,",
  "\nregards,",
  "\nbest,",
  "\nsincerely,",
  "\nsent from my iphone",
  "\nsent from my android",
];

const quotedReplyPatterns = [
  /\nOn .+ wrote:\s*[\s\S]*$/i,
  /\nFrom:\s.+\nSent:\s.+\nTo:\s.+[\s\S]*$/i,
  /\n-{2,}\s*Original Message\s*-{2,}[\s\S]*$/i,
  /\n_{5,}[\s\S]*$/i,
];

export function decodeBase64Url(value?: string | null) {
  if (!value) {
    return "";
  }

  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(
    normalized.length + ((4 - (normalized.length % 4)) % 4),
    "=",
  );

  return Buffer.from(padded, "base64").toString("utf8");
}

export function stripHtml(html: string) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"');
}

export function cleanEmailBody(body: string) {
  let cleaned = body.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  for (const pattern of quotedReplyPatterns) {
    cleaned = cleaned.replace(pattern, "");
  }

  const lower = cleaned.toLowerCase();
  const signatureIndex = signatureMarkers
    .map((marker) => lower.indexOf(marker))
    .filter((index) => index > 30)
    .sort((a, b) => a - b)[0];

  if (signatureIndex) {
    cleaned = cleaned.slice(0, signatureIndex);
  }

  return cleaned
    .split("\n")
    .map((line) => line.replace(/^>\s?/, "").trimEnd())
    .join("\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 12000);
}

export function extractEmailAddress(value?: string | null) {
  if (!value) {
    return "";
  }

  const match = value.match(/<([^>]+)>/);
  return (match?.[1] || value).trim().toLowerCase();
}

export function getEmailDomain(email: string) {
  return email.split("@")[1]?.toLowerCase() || "";
}
