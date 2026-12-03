"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";

export function AuthPanel({ supabaseEnabled }: { supabaseEnabled: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<"magic" | "google" | "demo" | null>(null);

  async function sendMagicLink() {
    setBusy("magic");
    setMessage(null);

    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        throw error;
      }

      setMessage("Magic link sent. Check your inbox, then return to the dossier.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Sign-in failed.");
    } finally {
      setBusy(null);
    }
  }

  async function signInWithGoogle() {
    setBusy("google");
    setMessage(null);

    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        throw error;
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "OAuth sign-in failed.");
      setBusy(null);
    }
  }

  async function enterDemoMode() {
    setBusy("demo");
    setMessage(null);

    try {
      const response = await fetch("/api/demo/session", { method: "POST" });

      if (!response.ok) {
        throw new Error("Unable to start demo mode.");
      }

      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to start demo mode.");
      setBusy(null);
    }
  }

  return (
    <div className="paper-panel-strong grain fade-in-up rounded-[28px] p-6 sm:p-8">
      <div className="section-label">Access the Casefile</div>
      <h2 className="display-type mt-3 text-4xl text-[var(--foreground)]">
        Return with your memory intact
      </h2>
      <p className="mt-3 max-w-xl text-sm leading-7 text-[var(--muted)]">
        {supabaseEnabled
          ? "Sign in to keep your clues, timeline, and endings. The house remembers what you found, even when you leave."
          : "Supabase is optional for now. You can jump straight into a local demo dossier and start playing immediately."}
      </p>

      {supabaseEnabled ? (
        <div className="mt-6 grid gap-3">
          <label className="section-label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className="rounded-2xl border border-[var(--line)] bg-black/15 px-4 py-3 text-sm outline-none transition focus:border-[var(--accent)]"
          />
        </div>
      ) : null}

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        {supabaseEnabled ? (
          <>
            <button
              type="button"
              onClick={sendMagicLink}
              disabled={!email || busy !== null}
              className={cn(
                "rounded-full px-5 py-3 text-sm font-semibold transition",
                "bg-[var(--accent)] text-[#24170f] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45",
              )}
            >
              {busy === "magic" ? "Sending..." : "Send magic link"}
            </button>
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={busy !== null}
              className="rounded-full border border-[var(--line)] px-5 py-3 text-sm font-semibold text-[var(--foreground)] transition hover:border-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {busy === "google" ? "Redirecting..." : "Continue with Google"}
            </button>
          </>
        ) : null}
        <button
          type="button"
          onClick={enterDemoMode}
          disabled={busy !== null}
          className={cn(
            "rounded-full px-5 py-3 text-sm font-semibold transition",
            supabaseEnabled
              ? "border border-[var(--line)] text-[var(--foreground)] hover:border-[var(--accent)]"
              : "bg-[var(--accent)] text-[#24170f] hover:brightness-105",
            "disabled:cursor-not-allowed disabled:opacity-45",
          )}
        >
          {busy === "demo" ? "Opening demo..." : "Enter demo mode"}
        </button>
      </div>

      {message ? (
        <p className="mt-4 rounded-2xl border border-[var(--line)] bg-black/15 px-4 py-3 text-sm text-[var(--muted)]">
          {message}
        </p>
      ) : null}

      {supabaseEnabled ? (
        <button
          type="button"
          onClick={() => router.refresh()}
          className="mt-4 text-xs uppercase tracking-[0.18em] text-[var(--muted)]"
        >
          Refresh after sign-in
        </button>
      ) : null}
    </div>
  );
}
