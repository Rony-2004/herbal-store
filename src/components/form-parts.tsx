import type { ComponentProps, ReactNode } from "react";

/**
 * One block of a long form: the title and a short explanation on the left,
 * the fields on the right. On phones they stack.
 */
export function FormSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="grid gap-5 border-b border-line py-8 first:pt-2 last:border-b-0 lg:grid-cols-[17rem_1fr] lg:gap-10">
      <div className="lg:sticky lg:top-8 lg:self-start">
        <h2 className="text-xl">{title}</h2>
        {description && <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>}
      </div>
      <div className="space-y-5 rounded-3xl bg-white p-5 shadow-soft ring-1 ring-line sm:p-6">{children}</div>
    </section>
  );
}

type FieldProps = { label: string; hint?: string; optional?: boolean } & ComponentProps<"input">;

/** A text box with a label, an optional "Optional" tag and a hint below. */
export function TextField({ label, hint, optional, ...input }: FieldProps) {
  return (
    <label className="field">
      <span className="flex items-center gap-2">
        {label}
        {optional && <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-bold text-muted">Optional</span>}
      </span>
      <input className="input" {...input} />
      {hint && <span className="mt-1.5 block text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

/** A box with a fixed mark in front, such as ₹ for prices. */
export function PrefixField({ label, prefix, hint, ...input }: FieldProps & { prefix: string }) {
  return (
    <label className="field">
      {label}
      <span className="relative mt-2 block">
        <span className="pointer-events-none absolute inset-y-0 left-0 grid w-11 place-items-center font-display text-lg font-bold text-muted">{prefix}</span>
        <input className="input mt-0 pl-11 font-display text-lg font-bold tabular-nums" {...input} />
      </span>
      {hint && <span className="mt-1.5 block text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

export function TextAreaField({ label, hint, ...input }: { label: string; hint?: string } & ComponentProps<"textarea">) {
  return (
    <label className="field">
      {label}
      <textarea className="input" rows={4} {...input} />
      {hint && <span className="mt-1.5 block text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

/**
 * An on/off switch. It is a real checkbox underneath, so it is sent with the
 * form and works with the keyboard and screen readers.
 */
export function Switch({ label, description, ...input }: { label: string; description?: string } & Omit<ComponentProps<"input">, "type">) {
  return (
    <label className="group flex cursor-pointer items-center justify-between gap-5 rounded-2xl bg-surface p-4 ring-1 ring-line transition hover:ring-brand/40">
      <span>
        <span className="block font-bold">{label}</span>
        {description && <span className="text-sm text-muted">{description}</span>}
      </span>
      <span className="relative inline-flex shrink-0">
        <input type="checkbox" role="switch" className="peer sr-only" {...input} />
        <span className="h-7 w-12 rounded-full bg-stone-300 transition-colors peer-checked:bg-brand peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand" />
        <span className="absolute top-1 left-1 size-5 rounded-full bg-white shadow-soft transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}
