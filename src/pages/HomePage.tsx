import { Link } from "react-router-dom";
import { Feather, ShieldCheck, BookOpenText } from "lucide-react";
import SiteLayout from "../components/SiteLayout";
import { useProgrammeConfig } from "../lib/useProgrammeConfig";
import { isSupabaseConfigured } from "../lib/supabase";

const STEPS = [
  {
    icon: Feather,
    title: "Write a tribute",
    body: "Share a memory, a word of comfort, or a few lines of thanks. No account is needed.",
  },
  {
    icon: ShieldCheck,
    title: "The family reviews it",
    body: "Every tribute is read by a family administrator before it appears in the programme.",
  },
  {
    icon: BookOpenText,
    title: "It reaches the programme",
    body: "Approved tributes are compiled into the printed burial programme booklet.",
  },
];

export default function HomePage() {
  const { config, portraitUrl, error } = useProgrammeConfig();
  const announcement =
    config.family_announcement?.trim() ||
    "The family of Mama Aderonke Lydia Abike Ojo invites you to honour her memory.";

  return (
    <SiteLayout>
      {!isSupabaseConfigured && (
        <div className="border-b border-gold/30 bg-gold/10">
          <div className="shell py-3 text-center text-sm text-gold-deep">
            Database not configured yet — copy <code>.env.example</code> to{" "}
            <code>.env</code> and add your Supabase keys to enable submissions.
          </div>
        </div>
      )}

      {error && (
        <div className="border-b border-burgundy/20 bg-burgundy/5">
          <div className="shell py-3 text-center text-sm text-burgundy">
            Could not load the family announcement. Showing the default text.
          </div>
        </div>
      )}

      <section className="relative overflow-hidden border-b border-cream-deep">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(217,196,143,0.35),transparent_60%)]"
        />
        <div className="shell relative grid items-center gap-10 py-16 md:grid-cols-[1fr_auto] md:py-24">
          <div className="max-w-2xl animate-fade-up">
            <p className="eyebrow">In loving memory</p>
            <h1 className="mt-4 font-display text-4xl leading-[1.05] text-burgundy-deep sm:text-5xl md:text-6xl">
              Mama Aderonke
              <br />
              Lydia Abike Ojo
            </h1>

            <div className="rule-gold mt-7 max-w-56" />

            <dl className="mt-8 flex flex-wrap gap-x-12 gap-y-5">
              <div>
                <dt className="eyebrow text-[0.6rem]">Date of passing</dt>
                <dd className="mt-1 font-display text-2xl text-ink">
                  5 October 2026
                </dd>
              </div>
              <div>
                <dt className="eyebrow text-[0.6rem]">Burial ceremony</dt>
                <dd className="mt-1 font-display text-2xl text-ink">
                  17 – 18 December 2026
                </dd>
              </div>
            </dl>

            <p className="mt-9 max-w-xl text-[1.02rem] leading-relaxed text-ink-soft">
              {announcement}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link to="/submit" className="btn btn-primary px-7 py-3 text-base">
                Submit a Tribute
              </Link>
              <span className="text-sm text-ink-faint">
                Takes about five minutes. No account required.
              </span>
            </div>
          </div>

          <div className="justify-self-center md:justify-self-end">
            {portraitUrl ? (
              <figure className="w-64 overflow-hidden rounded-full border-4 border-gold/40 bg-cream shadow-[0_18px_50px_-24px_rgba(75,18,27,0.5)] sm:w-72">
                <img
                  src={portraitUrl}
                  alt="Family-approved portrait of Mama Aderonke Lydia Abike Ojo"
                  className="aspect-[4/5] w-full object-cover"
                />
              </figure>
            ) : (
              <div
                aria-hidden
                className="flex h-56 w-56 items-center justify-center rounded-full border-2 border-dashed border-gold/40 bg-cream/60 sm:h-64 sm:w-64"
              >
                <span className="font-display text-7xl text-gold/60">A</span>
              </div>
            )}
            <p className="mt-3 text-center text-xs text-ink-faint">
              {portraitUrl ? "" : "Portrait to be added by the family"}
            </p>
          </div>
        </div>
      </section>

      <section className="shell py-16 md:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">About this page</p>
          <h2 className="mt-3 font-display text-3xl text-burgundy-deep sm:text-4xl">
            A quiet place to leave a word
          </h2>
          <p className="mt-5 leading-relaxed text-ink-soft">
            Rather than gathering memories across many WhatsApp threads, the
            family has set up this page so that every tribute arrives in one
            place — private, organised, and ready to be typeset into the burial
            programme booklet.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((step) => (
            <div key={step.title} className="card p-7">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-cream text-burgundy">
                <step.icon size={20} strokeWidth={1.6} aria-hidden />
              </span>
              <h3 className="mt-5 font-display text-xl text-burgundy-deep">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {step.body}
              </p>
            </div>
          ))}
        </div>

        <div className="card mt-12 overflow-hidden">
          <div className="grid gap-0 md:grid-cols-[1.2fr_1fr]">
            <div className="p-8 md:p-10">
              <h3 className="font-display text-2xl text-burgundy-deep">
                What to write
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                There is no right length. A few sincere sentences are as
                welcome as a full page. Many families find it helpful to
                mention:
              </p>
              <ul className="mt-4 space-y-2 text-sm text-ink-soft">
                <li className="flex gap-2">
                  <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gold" />
                  How you knew Mama, and for how long.
                </li>
                <li className="flex gap-2">
                  <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gold" />
                  A quality you remember — her laughter, her faith, her cooking, her counsel.
                </li>
                <li className="flex gap-2">
                  <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gold" />
                  A word of comfort for the family she leaves behind.
                </li>
              </ul>
            </div>
            <div className="flex flex-col justify-center gap-4 border-t border-cream-deep bg-cream/60 p-8 md:border-l md:border-t-0 md:p-10">
              <p className="font-display text-xl text-burgundy-deep">
                Ready to begin?
              </p>
              <p className="text-sm leading-relaxed text-ink-soft">
                You do not need an account. You will only need your name, how you
                knew Mama, and your words.
              </p>
              <Link to="/submit" className="btn btn-gold mt-2 self-start">
                Submit a Tribute
              </Link>
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
