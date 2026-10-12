import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { isSupabaseConfigured } from "../../lib/supabase";
import { AdminAuthProvider, useAdminAuth } from "./AdminAuth";

function GuardScreen(props: {
  title: string;
  body: ReactNode;
  tone: "error" | "info";
}) {
  return (
    <div className="admin-root flex min-h-screen items-center justify-center bg-canvas px-6 py-14">
      <div className="panel w-full max-w-md">
        <div className="panel-body p-8 text-center">
          <span
            aria-hidden
            className={`mx-auto flex h-11 w-11 items-center justify-center rounded-xl ${
              props.tone === "error"
                ? "bg-danger-soft text-danger"
                : "bg-accent-mist text-accent"
            }`}
          >
            <ShieldAlert size={20} strokeWidth={1.7} />
          </span>
          <h1 className="mt-5 text-xl font-semibold tracking-tight text-ink-strong">
            {props.title}
          </h1>
          <div className="mt-2.5 text-sm leading-relaxed text-ink-soft">
            {props.body}
          </div>
        </div>
      </div>
    </div>
  );
}

function Guard({ children }: { children: ReactNode }) {
  const { session, loading, isAdmin } = useAdminAuth();
  const location = useLocation();

  if (!isSupabaseConfigured) {
    return (
      <GuardScreen
        title="Database not configured"
        tone="error"
        body={
          <>
            Copy <code>.env.example</code> to <code>.env</code>, add your
            Supabase project URL and anon key, then restart the development
            server. See <code>docs/SUPABASE_SETUP.md</code>.
          </>
        }
      />
    );
  }

  if (loading) {
    return (
      <div className="admin-root flex min-h-screen items-center justify-center bg-canvas">
        <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />
        <span className="sr-only">Checking administrator session…</span>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  if (!isAdmin) {
    return (
      <GuardScreen
        title="Not an authorised administrator"
        tone="error"
        body={
          <>
            This account can sign in, but it has not been granted administrator
            access. A family administrator must add it using the provisioning
            steps in <code>docs/ADMIN_PROVISIONING.md</code>.
          </>
        }
      />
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
