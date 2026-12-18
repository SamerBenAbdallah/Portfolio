"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";

export function UpdatePasswordForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    if (password.length < 12 || password !== form.get("confirm")) {
      setError("Choose a password of at least 12 characters and make sure both entries match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      router.replace("/admin?password=updated");
      router.refresh();
    } catch {
      setError("Password could not be updated. Your link may have expired; request a new link if needed.");
      setBusy(false);
    }
  }

  return <form onSubmit={submit}>
    <label>New password<input name="password" type="password" autoComplete="new-password" minLength={12} required /></label>
    <label>Confirm new password<input name="confirm" type="password" autoComplete="new-password" minLength={12} required /></label>
    {error && <p className="admin-status error" role="alert">{error}</p>}
    <button type="submit" disabled={busy}>{busy ? "Updating…" : "Update password"}</button>
  </form>;
}
