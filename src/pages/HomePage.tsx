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

const WRITING_PROMPTS = [
  "How you knew Mama, and for how long.",
  "A quality you remember — her laughter, her faith, her cooking, her counsel.",
  "A word of comfort for the family she leaves behind.",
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
        <div className="border-b border-line bg-sage-mist">
          <div className="shell py-3 text-center text-sm text-ink-soft">
            Could not load the family announcement. Showing the default text.
          </div>
        </div>
      )}

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line bg-gradient-to-b from-paper to-sage-mist/60">
        <div className="shell relative grid items-center gap-12 py-20 md:grid-cols-[1.15fr_auto] md:gap-16 md:py-28">
          <div className="max-w-2xl animate-fade-up">
            <p className="eyebrow">In loving memory</p>
            <h1 className="mt-5 font-display text-[2.4rem] leading-[1.08] tracking-[-0.03em] text-ink sm:text-5xl md:text-[3.5rem]">
              Mama Aderonke
              <br />
              <span className="text-sage-deep">Lydia Abike Ojo</span>
            </h1>

            <div className="rule mt-8 max-w-52" />

            <dl className="mt-10 flex flex-wrap gap-x-14 gap-y-6">
              <div>
                <dt className="eyebrow text-[0.58rem]">Date of passing</dt>
                <dd className="mt-1.5 font-display text-[1.3rem] font-semibold leading-none tracking-[-0.02em] text-ink">
                  5 October 2026
                </dd>
              </div>
              <div>
                <dt className="eyebrow text-[0.58rem]">Burial ceremony</dt>
                <dd className="mt-1.5 font-display text-[1.3rem] font-semibold leading-none tracking-[-0.02em] text-ink">
                  17 – 18 December 2026
                </dd>
              </div>
            </dl>

            <p className="mt-10 max-w-xl text-[1.05rem] leading-[1.75] text-ink-soft">
              {announcement}
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-5">
              <Link to="/submit" className="btn btn-primary px-8 py-3.5 text-base">
                Submit a Tribute
              </Link>
              <span className="text-sm text-ink-faint">
                Takes about five minutes. No account required.
              </span>
            </div>
          </div>

          <div className="justify-self-center md:justify-self-end">
            {portraitUrl ? (
              <figure className="w-60 overflow-hidden rounded-full border border-sage/30 bg-surface p-1.5 shadow-[0_24px_60px_-30px_rgba(43,47,40,0.4)] sm:w-72">
                <img
                  src={portraitUrl}
                  alt="Family-approved portrait of Mama Aderonke Lydia Abike Ojo"
                  className="aspect-[4/5] w-full rounded-full object-cover"
                />
              </figure>
            ) : (
              <div
                aria-hidden
                className="flex h-52 w-52 items-center justify-center rounded-full border border-dashed border-sage/40 bg-surface/70 sm:h-64 sm:w-64"
              >
                <span className="font-display text-7xl text-sage/50">A</span>
              </div>
            )}
            <p className="mt-4 text-center text-xs text-ink-faint">
              {portraitUrl ? "" : "Portrait to be added by the family"}
            </p>
          </div>
        </div>
      </section>

      {/* About */}
      <section className="shell py-20 md:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">About this page</p>
          <h2 className="mt-4 font-display text-[2rem] tracking-[-0.025em] text-ink sm:text-[2.4rem]">
            A quiet place to leave a word
          </h2>
          <p className="mt-6 text-[1.05rem] leading-[1.75] text-ink-soft">
            Rather than gathering memories across many WhatsApp threads, the
            family has set up this page so that every tribute arrives in one
            place — private, organised, and ready to be typeset into the burial
            programme booklet.
          </p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <div key={step.title} className="card p-8">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sage-mist text-sage-deep">
                <step.icon size={22} strokeWidth={1.6} aria-hidden />
              </span>
              <div className="mt-5 flex items-baseline gap-2.5">
                <span className="font-display text-sm font-semibold tabular-nums text-sage">
                  0{i + 1}
                </span>
                <h3 className="font-display text-[1.15rem] font-semibold tracking-[-0.02em] text-ink">
                  {step.title}
                </h3>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">
                {step.body}
              </p>
            </div>
          ))}
        </div>

        {/* What to write */}
        <div className="card mt-14 overflow-hidden">
          <div className="grid gap-0 md:grid-cols-[1.2fr_1fr]">
            <div className="p-9 md:p-12">
              <p className="eyebrow">A gentle guide</p>
              <h3 className="mt-3 font-display text-[1.5rem] font-semibold tracking-[-0.02em] text-ink">
                What to write
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-ink-soft">
                There is no right length. A few sincere sentences are as
                welcome as a full page. Many families find it helpful to
                mention:
              </p>
              <ul className="mt-6 space-y-3.5 text-[0.95rem] leading-relaxed text-ink-soft">
                {WRITING_PROMPTS.map((prompt) => (
                  <li key={prompt} className="flex gap-3">
                    <span
                      aria-hidden
                      className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sage"
                    />
                    {prompt}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col justify-center gap-5 border-t border-line bg-sage-mist/50 p-9 md:border-l md:border-t-0 md:p-12">
              <p className="font-display text-[1.3rem] font-semibold leading-tight tracking-[-0.02em] text-ink">
                Ready to begin?
              </p>
              <p className="text-sm leading-relaxed text-ink-soft">
                You do not need an account. You will only need your name, how
                you knew Mama, and your words.
              </p>
              <Link to="/submit" className="btn btn-primary mt-2 self-start">
                Submit a Tribute
              </Link>
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
