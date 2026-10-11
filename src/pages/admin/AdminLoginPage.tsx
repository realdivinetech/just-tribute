import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2, LockKeyhole } from "lucide-react";
import { getSupabase, isSupabaseConfigured } from "../../lib/supabase";
import { AdminAuthProvider, useAdminAuth } from "./AdminAuth";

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
    <div className="flex min-h-screen items-center justify-center bg-ivory px-5 py-14">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-1.5 text-sm text-ink-soft transition hover:text-burgundy"
        >
          <ArrowLeft size={15} aria-hidden /> Back to the memorial page
        </Link>

        <div className="card p-8 sm:p-10">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-cream text-burgundy">
            <LockKeyhole size={19} strokeWidth={1.7} aria-hidden />
          </span>
          <h1 className="mt-5 font-display text-3xl text-burgundy-deep">
            Family administration
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Sign in to review tributes, approve them for the burial programme,
            and export the finished document.
          </p>

          {!isSupabaseConfigured && (
            <p className="mt-5 rounded-lg border border-burgundy/25 bg-burgundy/5 px-4 py-3 text-sm text-burgundy">
              Supabase is not configured. Add your keys to <code>.env</code>{" "}
              first.
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
            <div>
              <label htmlFor="email" className="text-sm font-medium text-ink">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field-input mt-2"
              />
            </div>

            <div>
              <label htmlFor="password" className="text-sm font-medium text-ink">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field-input mt-2"
              />
            </div>

            {error && (
              <p role="alert" className="text-sm text-burgundy">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="btn btn-primary w-full py-3"
              disabled={submitting || !isSupabaseConfigured}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" aria-hidden />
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
