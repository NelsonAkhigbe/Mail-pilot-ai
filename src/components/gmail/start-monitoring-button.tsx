"use client";

import { useState } from "react";
import { Loader2, Radar } from "lucide-react";
import { Button } from "@/components/ui/button";

export function StartMonitoringButton() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function startMonitoring() {
    setLoading(true);
    setMessage("");

    const response = await fetch("/api/gmail/watch", {
      method: "POST",
    });
    const body = await response.json();

    setLoading(false);

    if (!response.ok) {
      setMessage(body.error || "Unable to start monitoring.");
      return;
    }

    setMessage("Inbox monitoring is enabled.");
    window.location.reload();
  }

  return (
    <div>
      <Button type="button" onClick={startMonitoring} disabled={loading}>
        {loading ? <Loader2 className="animate-spin" size={17} /> : <Radar size={17} />}
        Start monitoring inbox
      </Button>
      {message ? <p className="mt-2 text-sm text-slate-600">{message}</p> : null}
    </div>
  );
}
