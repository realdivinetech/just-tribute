import { Link, useLocation, Navigate } from "react-router-dom";
import { CheckCircle2, Home, PenLine } from "lucide-react";
import SiteLayout from "../components/SiteLayout";

interface ConfirmationState {
  referenceNo: string;
  fullName?: string;
}

export default function ConfirmationPage() {
  const location = useLocation();
  const state = location.state as ConfirmationState | null;

  if (!state?.referenceNo) {
    return <Navigate to="/submit" replace />;
  }

  return (
    <SiteLayout>
      <div className="shell max-w-2xl py-16 md:py-24">
        <div className="card p-8 text-center sm:p-12">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sage-mist text-sage-deep">
            <CheckCircle2 size={30} strokeWidth={1.6} aria-hidden />
          </span>

          <p className="eyebrow mt-7">Thank you</p>
          <h1 className="mt-3 font-display text-[1.85rem] tracking-[-0.025em] text-ink sm:text-[2.25rem]">
            Your tribute has been received
          </h1>

          {state.fullName && (
            <p className="mt-4 text-ink-soft">
              With our thanks, {state.fullName}.
            </p>
          )}

          <div className="mx-auto mt-8 max-w-sm rounded-xl border border-sage/30 bg-sage-mist/50 px-6 py-5">
            <p className="eyebrow text-[0.6rem]">Your reference number</p>
            <p className="mt-2 font-display text-[1.7rem] font-semibold tracking-[-0.01em] tabular-nums text-sage-deep">
              {state.referenceNo}
            </p>
          </div>

          <p className="mx-auto mt-8 max-w-md text-sm leading-relaxed text-ink-soft">
            Please keep this reference number. It is the only way we can trace
            your tribute if you need to ask the family to amend or withdraw it.
          </p>

          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ink-soft">
            A family administrator will now read your tribute. Approved tributes
            are typeset into the printed burial programme for 17–18 December 2026.
            Nothing appears publicly on this website.
          </p>

          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link to="/submit" className="btn btn-outline">
              <PenLine size={15} aria-hidden /> Submit another tribute
            </Link>
            <Link to="/" className="btn btn-ghost">
              <Home size={15} aria-hidden /> Return home
            </Link>
          </div>
        </div>
      </div>
    </SiteLayout>
  );
}
