import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ORDER_STATUS_LABELS, type Order, type OrderStatus } from "@/modules/orders";
import { formatPaise } from "@/shared/format";
import { Icon, type IconName } from "./icons";

export function Field({ label, hint, ...input }: { label: string; hint?: string } & ComponentProps<"input">) {
  return (
    <label className="field">
      {label}
      <input className="input" {...input} />
      {hint && <span className="mt-1.5 block text-xs font-medium text-muted">{hint}</span>}
    </label>
  );
}

export function TextArea({ label, ...input }: { label: string } & ComponentProps<"textarea">) {
  return (
    <label className="field">
      {label}
      <textarea className="input" rows={3} {...input} />
    </label>
  );
}

type StoredImageProps = {
  id: string | null;
  alt: string;
  className?: string;
  /** Load straight away. Use it for payment images, which must always appear. */
  eager?: boolean;
};

/**
 * A plain <img> is used because pictures come from our own private-aware route
 * and are already resized when uploaded.
 */
export function StoredImage({ id, alt, className, eager = false }: StoredImageProps) {
  if (!id) {
    return (
      <div className={`grid place-items-center bg-brand-soft text-brand/40 ${className ?? ""}`} aria-hidden="true">
        <Icon name="leaf" className="size-1/3" />
      </div>
    );
  }
  return <img src={`/api/images/${id}`} alt={alt} className={className} loading={eager ? "eager" : "lazy"} decoding="async" />;
}

type PriceValues = { pricePaise: number; mrpPaise: number };

/** Rounded down, so the shop never claims a bigger discount than it gives. */
export const discountPercent = ({ pricePaise, mrpPaise }: PriceValues): number =>
  Math.floor(((mrpPaise - pricePaise) * 100) / mrpPaise);

export function Price({ pricePaise, mrpPaise, large = false }: PriceValues & { large?: boolean }) {
  const discount = discountPercent({ pricePaise, mrpPaise });
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span className={`font-display font-bold ${large ? "text-5xl" : "text-lg"}`}>{formatPaise(pricePaise)}</span>
      {mrpPaise > pricePaise && (
        <>
          <span className={`text-muted ${large ? "text-base" : "text-xs"}`}>
            MRP <s>{formatPaise(mrpPaise)}</s>
          </span>
          {large && discount > 0 && <span className="rounded-full bg-lime px-3 py-1 text-sm font-extrabold text-brand-dark">−{discount}%</span>}
        </>
      )}
    </p>
  );
}

const TONES = {
  green: "bg-brand-soft text-brand-dark",
  orange: "bg-accent-soft text-orange-800",
  red: "bg-danger-soft text-danger",
  dark: "bg-ink text-white",
  grey: "bg-surface text-muted",
} as const;
export type Tone = keyof typeof TONES;

export function Badge({ tone = "green", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`badge ${TONES[tone]}`}>{children}</span>;
}

const STATUS_TONES: Record<OrderStatus, Tone> = {
  placed: "orange",
  payment_submitted: "orange",
  accepted: "green",
  shipped: "green",
  delivered: "grey",
  rejected: "red",
};

export function OrderBadge({ order }: { order: Pick<Order, "status" | "paymentMethod"> }) {
  const needsPayment = order.status === "placed" && order.paymentMethod === "upi";
  return (
    <Badge tone={needsPayment ? "red" : STATUS_TONES[order.status]}>
      {needsPayment ? "Payment needed" : ORDER_STATUS_LABELS[order.status]}
    </Badge>
  );
}

export function Notice({ tone = "green", icon, title, children }: { tone?: Tone; icon: IconName; title?: string; children: ReactNode }) {
  return (
    <div className={`flex gap-3 rounded-2xl p-4 ${TONES[tone]}`}>
      <Icon name={icon} className="mt-0.5 size-5" />
      <div className="min-w-0 space-y-1 text-sm wrap-anywhere">
        {title && <p className="text-base font-bold">{title}</p>}
        {children}
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-4 py-16 text-center">
      <span className="grid size-24 rotate-[-8deg] place-items-center rounded-[1.75rem] bg-lime text-brand-dark shadow-lift"><Icon name={icon} className="size-10" /></span>
      <h2 className="text-3xl">{title}</h2>
      {children}
    </div>
  );
}

export function PageTitle({ title, subtitle, back, children }: { title: string; subtitle?: string; back?: { href: string; label: string }; children?: ReactNode }) {
  return (
    <div className="space-y-3">
      {back && (
        <Link href={back.href} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-muted hover:text-brand">
          <Icon name="back" className="size-4" /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {title && <h1 className="text-4xl wrap-anywhere sm:text-5xl">{title}</h1>}
          {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}

type PagerProps = { path: string; query: Record<string, string | undefined>; page: number; hasMore: boolean };

export function Pager({ path, query, page, hasMore }: PagerProps) {
  if (page === 1 && !hasMore) return null;
  const href = (target: number) => {
    const params = new URLSearchParams({ page: String(target) });
    for (const [key, value] of Object.entries(query)) if (value) params.set(key, value);
    return `${path}?${params}`;
  };
  return (
    <nav aria-label="Pages" className="mt-10 flex items-center justify-center gap-4">
      {page > 1 && <Link className="btn btn-outline" href={href(page - 1)}>Previous</Link>}
      <span className="text-sm font-bold">Page {page}</span>
      {hasMore && <Link className="btn btn-outline" href={href(page + 1)}>Next</Link>}
    </nav>
  );
}
