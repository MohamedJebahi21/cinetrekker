import type { ReactNode } from "react";

export function BrowseHeader({ title, description, icon }: { title: string; description: string; icon?: ReactNode }) {
  return (
    <header className="mb-5 flex items-start gap-3 border-b border-border/60 pb-4">
      {icon && <span className="mt-1 shrink-0 text-primary" aria-hidden="true">{icon}</span>}
      <div className="min-w-0">
        <h1 className="section-title mb-0">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
    </header>
  );
}
