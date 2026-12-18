import Link from "next/link";
import { requirePortfolioAdmin } from "../../lib/projects/repository";
import { isSupabaseConfigured } from "../../lib/supabase/config";
import { SetupNotice } from "../SetupNotice";
import { UpdatePasswordForm } from "./UpdatePasswordForm";

export const dynamic = "force-dynamic";

export default async function UpdatePasswordPage() {
  if (!isSupabaseConfigured()) return <SetupNotice />;
  const { user, isAdmin } = await requirePortfolioAdmin();
  return <main className="admin-auth"><section className="admin-auth-card"><h1>Choose a new password</h1>{user && isAdmin ? <><p>Choose a strong password that you haven’t used elsewhere.</p><UpdatePasswordForm /></> : <><p>Open the recovery link from your email first. If your link has expired, request a new one.</p><Link href="/admin/reset-password">Request a new reset link</Link></>}<Link href="/admin/login">← Back to sign in</Link></section></main>;
}
