import Link from "next/link";
import { isSupabaseConfigured } from "../../lib/supabase/config";
import { SetupNotice } from "../SetupNotice";
import { ResetForm } from "./ResetForm";

export default function ResetPasswordPage() {
  if (!isSupabaseConfigured()) return <SetupNotice />;
  return <main className="admin-auth"><section className="admin-auth-card"><h1>Reset password</h1><p>Enter your administrator email to receive a secure recovery link.</p><ResetForm /><Link href="/admin/login">← Back to sign in</Link></section></main>;
}
