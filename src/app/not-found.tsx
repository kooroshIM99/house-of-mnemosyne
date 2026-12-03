export default function NotFoundPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 items-center justify-center px-5 py-16">
      <div className="paper-panel-strong rounded-[30px] p-8 text-center">
        <div className="section-label">Missing Dossier</div>
        <h1 className="display-type mt-3 text-5xl text-[var(--foreground)]">
          This file is gone.
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-7 text-[var(--muted)]">
          The requested run could not be found, or it does not belong to the
          current account.
        </p>
      </div>
    </main>
  );
}
