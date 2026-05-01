"use client";

import { useState } from "react";
import { Loader2, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CheckNewButton() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function checkNewMail() {
    setLoading(true);
    setMessage("");

    const response = await fetch("/api/emails/process", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const payload = await response.json();

    setLoading(false);

    if (!response.ok) {
      setMessage(payload.error || "Unable to check Gmail.");
      return;
    }

    const count = Array.isArray(payload.results) ? payload.results.length : 0;
    setMessage(`Checked Gmail. ${count} message result${count === 1 ? "" : "s"}.`);
    window.location.reload();
  }

  return (
    <div>
      <Button type="button" variant="secondary" onClick={checkNewMail} disabled={loading}>
        {loading ? (
          <Loader2 className="animate-spin" size={17} />
        ) : (
          <RefreshCcw size={17} />
        )}
        Check new mail
      </Button>
      {message ? <p className="mt-2 text-sm text-slate-600">{message}</p> : null}
    </div>
  );
}
