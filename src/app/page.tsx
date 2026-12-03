import { redirect } from "next/navigation";
import { ArrowRight, Bell, NotebookTabs, Orbit } from "lucide-react";

import { AuthPanel } from "@/components/auth-panel";
import { getCurrentUser } from "@/lib/auth";
import { hasSupabaseConfig } from "@/lib/env";

export default async function HomePage() {
  const user = await getCurrentUser();

  if (user) {
    redirect("/dashboard");
  }

  const configured = hasSupabaseConfig();

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 py-8 sm:px-8 lg:px-10">
      <section className="paper-panel-strong grain rounded-[34px] px-6 py-10 sm:px-10 sm:py-12">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_420px] lg:items-start">
          <div className="fade-in-up">
            <div className="section-label">Surreal Mystery · Persistent Memory</div>
            <h1 className="display-type mt-4 max-w-4xl text-6xl leading-none text-[var(--foreground)] sm:text-7xl">
              The house lies.
              <br />
              Your dossier doesn&apos;t.
            </h1>
            <p className="mt-6 max-w-3xl text-base leading-8 text-[var(--muted)] sm:text-lg">
              House of Mnemosyne is a single-player AI mystery where every clue,
              recovered witness fragment, and suspicious bargain persists across
              sessions. Talk in free text. Push the suspects. Break the ritual
              if you can prove who curated the lie.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                {
                  icon: Bell,
                  title: "One crafted campaign",
                  body: "Eight scenes, three endings, and deterministic rails around the model.",
                },
                {
                  icon: NotebookTabs,
                  title: "Real memory timeline",
                  body: "The game stores episodic summaries so later turns can recall what mattered.",
                },
                {
                  icon: Orbit,
                  title: "Account-backed saves",
                  body: "Leave mid-investigation and return with the casefile intact.",
                },
              ].map(({ icon: Icon, title, body }) => (
                <article
                  key={title}
                  className="rounded-[24px] border border-[var(--line)] bg-black/10 p-5"
                >
                  <Icon className="text-[var(--accent)]" size={18} />
                  <h2 className="mt-4 text-sm font-semibold text-[var(--foreground)]">
                    {title}
                  </h2>
                  <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{body}</p>
                </article>
              ))}
            </div>

            <div className="mt-8 rounded-[24px] border border-[var(--line)] bg-black/10 p-5 text-sm leading-7 text-[var(--muted)]">
              <span className="section-label">System status</span>
              <p className="mt-2">
                {configured
                  ? "Supabase env vars detected. Sign in to start playing."
                  : "Supabase env vars are missing. Add them from .env.example, apply supabase/schema.sql, and reload."}
              </p>
            </div>
          </div>

          <div className="fade-in-up">
            <AuthPanel supabaseEnabled={configured} />
          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-4 lg:grid-cols-3">
        {[
          "The atrium clocks hum your childhood lullaby.",
          "The red archive breathes when it lies.",
          "Every ending asks what truth should cost the city.",
        ].map((line) => (
          <div
            key={line}
            className="paper-panel rounded-[26px] px-5 py-4 text-sm text-[var(--muted)]"
          >
            {line}
          </div>
        ))}
      </section>

      <footer className="mt-8 flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
        Enter the dossier
        <ArrowRight size={14} />
      </footer>
    </main>
  );
}
