import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { isSupabaseConfigured } from "../../lib/supabase";
import { AdminAuthProvider, useAdminAuth } from "./AdminAuth";

function Guard({ children }: { children: ReactNode }) {
  const { session, loading, isAdmin } = useAdminAuth();
  const location = useLocation();

  if (!isSupabaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory px-6">
        <div className="card max-w-md p-8 text-center">
          <h1 className="font-display text-2xl text-burgundy-deep">
            Database not configured
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            Copy <code>.env.example</code> to <code>.env</code>, add your
            Supabase project URL and anon key, then restart the development
            server. See <code>docs/SUPABASE_SETUP.md</code>.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory">
        <Loader2 size={24} className="animate-spin text-gold" aria-hidden />
        <span className="sr-only">Checking administrator session…</span>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory px-6">
        <div className="card max-w-md p-8 text-center">
          <h1 className="font-display text-2xl text-burgundy-deep">
            Not an authorised administrator
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            This account can sign in, but it has not been granted administrator
            access. A family administrator must add it using the provisioning
            steps in <code>docs/ADMIN_PROVISIONING.md</code>.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export default function RequireAdmin({ children }: { children: ReactNode }) {
  return (
    <AdminAuthProvider>
      <Guard>{children}</Guard>
    </AdminAuthProvider>
  );
}
