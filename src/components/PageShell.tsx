interface PageShellProps {
  title: string;
}

export function PageShell({ title }: PageShellProps) {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
        {title}
      </h1>
    </section>
  );
}
