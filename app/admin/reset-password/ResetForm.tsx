"use client";

import { type FormEvent, useState } from "react";
import { createClient } from "../../lib/supabase/client";

export function ResetForm() {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim().toLowerCase();
    setBusy(true);
    setError("");
    try {
      // The existing allowlisted callback exchanges the PKCE code securely.
      const { error } = await createClient().auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback`,
      });
      if (error) throw error;
      setSent(true);
    } catch {
      setError("Unable to send a reset email right now. Please wait a moment and try again.");
    } finally {
      setBusy(false);
    }
  }

  return sent ? <p className="admin-status" role="status">If the email is registered, a reset link is on its way. Open it in this same browser, then choose a new password.</p> : (
    <form onSubmit={submit}>
      <label>Email<input type="email" name="email" autoComplete="email" required /></label>
      {error && <p className="admin-status error" role="alert">{error}</p>}
      <button type="submit" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
    </form>
  );
}
