import { Link } from "react-router-dom";
import SiteLayout from "../components/SiteLayout";

export default function NotFoundPage() {
  return (
    <SiteLayout>
      <div className="shell max-w-xl py-24 text-center">
        <p className="eyebrow">404</p>
        <h1 className="mt-3 font-display text-[2rem] tracking-[-0.025em] text-ink">
          This page could not be found
        </h1>
        <p className="mt-4 text-ink-soft">
          The link may be out of date. Return to the memorial page, or use the
          button below to leave a tribute.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn btn-outline">
            Memorial page
          </Link>
          <Link to="/submit" className="btn btn-primary">
            Submit a Tribute
          </Link>
        </div>
      </div>
    </SiteLayout>
  );
}
