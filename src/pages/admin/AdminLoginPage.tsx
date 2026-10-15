import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import { getSupabase, isSupabaseConfigured } from "../../lib/supabase";
import { AdminAuthProvider, useAdminAuth } from "./AdminAuth";
import { AlertBox } from "./AdminUi";

function LoginForm() {
  const navigate = useNavigate();
  const { session, isAdmin, loading } = useAdminAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && session && isAdmin) {
      navigate("/admin/tributes", { replace: true });
    }
  }, [loading, session, isAdmin, navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    const { error: signInError } = await getSupabase().auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setSubmitting(false);

    if (signInError) {
      setError(
        signInError.message.toLowerCase().includes("invalid login")
          ? "That email and password combination was not recognised."
          : signInError.message,
      );
      return;
    }

    navigate("/admin/tributes", { replace: true });
  }

  return (
    <div className="admin-root min-h-screen bg-canvas lg:flex">
      {/* Brand panel */}
      <div className="hidden bg-side px-12 py-14 text-white lg:flex lg:w-[42%] lg:flex-col lg:justify-between xl:px-16">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-side-text transition hover:text-white">
          <ArrowLeft size={15} aria-hidden /> Back to the memorial page
        </Link>

        <div className="py-10">
          <span
            aria-hidden
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-base font-semibold text-white"
          >
            A
          </span>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight text-white">
            Family administration
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-side-text">
            A private workspace for reviewing tributes, approving them for the
            burial programme, and exporting the finished document.
          </p>
          <div className="mt-8 space-y-2.5 text-sm text-side-text">
            <p className="flex items-center gap-2.5">
              <ShieldCheck size={16} className="shrink-0 text-accent" aria-hidden />
              Accounts are created by the family, never registered publicly.
            </p>
            <p className="flex items-center gap-2.5">
              <ShieldCheck size={16} className="shrink-0 text-accent" aria-hidden />
              Telephone numbers and email addresses are never exported.
            </p>
          </div>
        </div>

        <p className="text-[0.6875rem] leading-relaxed text-side-text">
          In loving memory of Mama Lydia Aderonke Abike Ojo (Née Ariyibi)
        </p>
      </div>

      {/* Form panel */}
      <div className="flex flex-1 items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <Link
            to="/"
            className="mb-8 inline-flex items-center gap-1.5 text-sm text-ink-soft transition hover:text-ink-strong lg:hidden"
          >
            <ArrowLeft size={15} aria-hidden /> Back to the memorial page
          </Link>

          <h2 className="text-2xl font-semibold tracking-tight text-ink-strong">
            Sign in
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
            Use the administrator account your family has provisioned.
          </p>

          {!isSupabaseConfigured && (
            <AlertBox tone="error" className="mt-5">
              Supabase is not configured. Add your keys to <code>.env</code> first.
            </AlertBox>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
            <div>
              <label htmlFor="email" className="admin-label">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="admin-input"
              />
            </div>

            <div>
              <label htmlFor="password" className="admin-label">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="admin-input"
              />
            </div>

            {error && (
              <AlertBox tone="error">
                <p>{error}</p>
              </AlertBox>
            )}

            <button
              type="submit"
              className="admin-btn admin-btn-primary w-full py-2.5"
              disabled={submitting || !isSupabaseConfigured}
            >
              {submitting ? (
                <>
                  <Loader2 size={15} className="animate-spin" aria-hidden />
                  Signing in…
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          <p className="mt-7 text-xs leading-relaxed text-ink-faint">
            Administrator accounts are created by the family, not registered
            publicly. If you need access, ask an existing administrator to
            provision your account.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <AdminAuthProvider>
      <LoginForm />
    </AdminAuthProvider>
  );
}
