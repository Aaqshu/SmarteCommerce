import Link from 'next/link';
import type { ReactNode } from 'react';

export interface PolicySection {
  heading: string;
  body: ReactNode;
}

interface PolicyPageProps {
  eyebrow: string;
  title: string;
  intro: string;
  updated?: string;
  sections: PolicySection[];
  children?: ReactNode;
}

export function PolicyPage({ eyebrow, title, intro, updated, sections, children }: PolicyPageProps) {
  return (
    <div className="pb-24">
      <section className="border-b border-[var(--color-border)] bg-gradient-to-b from-[#FAF7F1] to-[var(--color-background)] dark:from-[#12100E] dark:to-[var(--color-background)]">
        <div className="container mx-auto px-4 py-14 md:py-20">
          <nav aria-label="Breadcrumb" className="mb-6 text-[11px] uppercase tracking-[0.22em] text-[var(--color-muted)]">
            <ol className="flex items-center gap-2">
              <li>
                <Link href="/" className="transition-colors hover:text-[var(--color-accent)]">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="text-[var(--color-primary)] dark:text-[var(--color-foreground)]">{title}</li>
            </ol>
          </nav>
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-3 font-serif text-5xl font-semibold text-[var(--color-primary)] dark:text-[var(--color-foreground)] md:text-6xl">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-[var(--color-muted)]">{intro}</p>
          {updated && (
            <p className="mt-3 text-xs uppercase tracking-[0.18em] text-[var(--color-muted)]">
              Last updated: {updated}
            </p>
          )}
        </div>
      </section>

      <div className="container mx-auto px-4 pt-12">
        <div className="mx-auto max-w-3xl space-y-10">
          {sections.map((section) => (
            <section key={section.heading}>
              <h2 className="mb-3 font-serif text-2xl font-semibold text-[var(--color-primary)] dark:text-[var(--color-foreground)]">
                {section.heading}
              </h2>
              <div className="space-y-3 leading-relaxed text-[var(--color-secondary)] dark:text-stone-300">
                {section.body}
              </div>
            </section>
          ))}
          {children}
        </div>
      </div>
    </div>
  );
}
