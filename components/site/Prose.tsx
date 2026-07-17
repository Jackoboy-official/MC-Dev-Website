import { Container } from "@/components/ui/Container";

/** Page header for content/legal/info pages. */
export function PageHeader({
  title,
  intro,
  meta,
}: {
  title: string;
  intro?: string;
  meta?: string;
}) {
  return (
    <header className="mb-10 border-b border-line pb-8">
      {meta && (
        <p className="mb-3 font-mono text-[0.68rem] font-bold uppercase tracking-[0.12em] text-ink-faint">
          {meta}
        </p>
      )}
      <h1 className="font-display text-[clamp(2rem,4vw,3rem)] font-extrabold leading-[1.05] tracking-[-0.03em] text-ink">
        {title}
      </h1>
      {intro && (
        <p className="mt-4 max-w-2xl text-[1.05rem] leading-relaxed text-ink-muted">{intro}</p>
      )}
    </header>
  );
}

/**
 * Long-form content column with brand-tuned typography. Wraps headings, prose,
 * lists, and links from content pages (legal, news, about) at a readable
 * measure (~68ch).
 */
export function Prose({ children }: { children: React.ReactNode }) {
  return (
    <Container className="py-10 md:py-14">
      <div className="mx-auto max-w-[68ch]">{children}</div>
    </Container>
  );
}

/** A titled section used inside legal/info pages. */
export function ProseSection({
  heading,
  children,
}: {
  heading: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8 first:mt-0">
      <h2 className="mb-3 font-display text-xl font-bold text-ink">{heading}</h2>
      <div className="flex flex-col gap-3 text-[0.98rem] leading-relaxed text-ink-muted [&_a]:text-grove-300 [&_a:hover]:text-lime [&_strong]:text-ink">
        {children}
      </div>
    </section>
  );
}
