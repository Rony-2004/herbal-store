"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import type { FormAction, FormState } from "@/shared/action";
import { Icon, type IconName } from "./icons";

/** Sends a form through a server action, including which button was pressed. */
function submitWith(dispatch: (data: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const data = new FormData(event.currentTarget, submitter);
    startTransition(() => dispatch(data));
  };
}

export function HeaderSearch() {
  const search = useSearchParams().get("search") ?? "";
  return (
    <form action="/" role="search" className="relative w-full">
      <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" />
      <input
        // A new key refreshes the text after moving to another search.
        key={search}
        className="input mt-0 rounded-full border-line/80 bg-white/80 pl-12 shadow-none"
        type="search"
        name="search"
        aria-label="Search products or ingredients"
        placeholder="Search for products or ingredients"
        defaultValue={search}
        maxLength={100}
      />
    </form>
  );
}

type NavItem = { href: string; icon: IconName; label: string; matches?: string[]; count?: number };

function useIsCurrent({ href, matches = [] }: NavItem) {
  const pathname = usePathname();
  return pathname === href || matches.some((prefix) => pathname.startsWith(prefix));
}

/** The floating tab bar at the bottom of the screen on phones. */
export function BottomNav({ items }: { items: NavItem[] }) {
  return (
    <nav aria-label="Main" className="glass fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 rounded-3xl md:hidden">
      <ul className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((item) => <BottomNavLink key={item.href} item={item} />)}
      </ul>
    </nav>
  );
}

function BottomNavLink({ item }: { item: NavItem }) {
  const isCurrent = useIsCurrent(item);
  return (
    <li>
      <Link
        href={item.href}
        aria-current={isCurrent ? "page" : undefined}
        className="group relative flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-bold text-muted aria-[current]:text-brand-dark"
      >
        <span className="relative rounded-full px-4 py-1 transition-colors group-aria-[current]:bg-lime">
          <Icon name={item.icon} className="size-6" />
          {item.count ? (
            <span className="absolute -top-2 -right-3 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] text-white">
              {item.count}
              <span className="sr-only"> items</span>
            </span>
          ) : null}
        </span>
        {item.label}
      </Link>
    </li>
  );
}

export function AdminNavLink(item: NavItem) {
  const isCurrent = useIsCurrent(item);
  return (
    <Link
      href={item.href}
      aria-current={isCurrent ? "page" : undefined}
      className="flex min-h-11 items-center gap-3 rounded-2xl px-3 text-sm font-bold whitespace-nowrap text-white/75 transition hover:bg-white/10 hover:text-white aria-[current]:bg-lime aria-[current]:text-brand-dark aria-[current]:shadow-lift lg:px-4"
    >
      <Icon name={item.icon} />
      {item.label}
    </Link>
  );
}

export function QuantityInput({ max, defaultValue = 1 }: { max: number; defaultValue?: number }) {
  const [value, setValue] = useState(String(defaultValue));
  const step = (change: number) => {
    const current = Number.parseInt(value, 10) || 1;
    setValue(String(Math.min(max, Math.max(1, current + change))));
  };
  const button = "grid size-11 cursor-pointer place-items-center rounded-lg text-brand hover:bg-brand-soft";
  return (
    <div className="flex w-fit items-center rounded-xl border border-line bg-white p-0.5">
      <button type="button" className={button} aria-label="Decrease quantity" onClick={() => step(-1)}><Icon name="minus" /></button>
      <input
        className="h-11 w-10 [appearance:textfield] bg-transparent text-center text-lg font-extrabold [&::-webkit-inner-spin-button]:appearance-none"
        type="number"
        name="quantity"
        aria-label="Quantity"
        min={1}
        max={max}
        required
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <button type="button" className={button} aria-label="Increase quantity" onClick={() => step(1)}><Icon name="plus" /></button>
    </div>
  );
}

/** The green − 2 + control in the cart. Each press saves straight away. */
export function CartStepper({ action, productId, quantity, max, name }: { action: FormAction; productId: string; quantity: number; max: number; name: string }) {
  const [state, dispatch, pending] = useActionState(action, {});
  const button = "grid size-9 cursor-pointer place-items-center rounded-lg hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50";
  return (
    <form onSubmit={submitWith(dispatch)} className="space-y-1">
      <input type="hidden" name="productId" value={productId} />
      <div className={`flex w-fit items-center rounded-xl bg-brand text-white ${pending ? "opacity-70" : ""}`} aria-busy={pending}>
        <button type="submit" name="quantity" value={quantity - 1} disabled={pending} className={button} aria-label={quantity === 1 ? `Remove ${name}` : `One less ${name}`}>
          <Icon name={quantity === 1 ? "trash" : "minus"} className="size-4" />
        </button>
        <span className="w-8 text-center font-extrabold" aria-live="polite">{quantity}</span>
        <button type="submit" name="quantity" value={quantity + 1} disabled={pending || quantity >= max} className={button} aria-label={`One more ${name}`}>
          <Icon name="plus" className="size-4" />
        </button>
      </div>
      {state.error && <p role="alert" className="text-xs font-bold text-danger">{state.error}</p>}
    </form>
  );
}

/** The round + button on product cards. It turns into a tick once added. */
export function AddButton({ action, productId, name }: { action: FormAction; productId: string; name: string }) {
  const [state, dispatch, pending] = useActionState(action, {});
  const [justAdded, setJustAdded] = useState(false);
  useEffect(() => {
    if (!state.success) return;
    setJustAdded(true);
    const timer = setTimeout(() => setJustAdded(false), 1800);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <form onSubmit={submitWith(dispatch)} className="relative">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="quantity" value="1" />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Add ${name} to cart`}
        className={`grid size-12 cursor-pointer place-items-center rounded-full shadow-lift transition duration-300 hover:scale-110 active:scale-95 disabled:opacity-60 ${
          justAdded ? "bg-lime text-brand-dark" : "bg-brand-dark text-white hover:bg-brand"
        }`}
      >
        {pending ? (
          <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : (
          <Icon name={justAdded ? "check" : "plus"} className="size-6" />
        )}
      </button>
      <p role="status" className="sr-only">{state.success}</p>
      {state.error && (
        <p role="alert" className="absolute right-0 bottom-14 w-48 rounded-xl bg-ink px-3 py-2 text-xs font-bold text-white shadow-lift">
          {state.error}
        </p>
      )}
    </form>
  );
}

export function Gallery({ imageIds, name }: { imageIds: string[]; name: string }) {
  const [selected, setSelected] = useState(0);
  const current = imageIds[selected] ?? imageIds[0];
  if (!current) return <div className="aspect-square rounded-3xl bg-brand-soft" />;
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-soft via-white to-accent-soft p-3 shadow-soft ring-1 ring-line">
        <img src={`/api/images/${current}`} alt={name} className="aspect-square w-full rounded-3xl object-contain" />
      </div>
      {imageIds.length > 1 && (
        <div className="flex gap-3">
          {imageIds.map((id, index) => (
            <button
              key={id}
              type="button"
              aria-label={`Show picture ${index + 1}`}
              aria-pressed={index === selected}
              onClick={() => setSelected(index)}
              className="cursor-pointer overflow-hidden rounded-xl border-2 border-line bg-white aria-pressed:border-brand"
            >
              <img src={`/api/images/${id}`} alt="" className="size-18 object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type ImageInputProps = { label: string; name: string; hint: string; required?: boolean; multiple?: boolean; showCover?: boolean };

/**
 * A large drop area for pictures. The real file input covers the whole box,
 * so clicking it or dragging files onto it both work, with no extra code.
 * Chosen pictures are previewed before they are uploaded.
 */
export function ImageInput({ label, hint, showCover = false, ...input }: ImageInputProps) {
  const [previews, setPreviews] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const urls = useRef<string[]>([]);

  const replace = (next: string[]) => {
    for (const url of urls.current) URL.revokeObjectURL(url);
    urls.current = next;
    setPreviews(next);
  };
  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  return (
    <div className="space-y-3">
      <span className="field">{label}</span>
      <label
        className={`relative flex min-h-40 cursor-pointer flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed p-6 text-center transition ${
          dragging ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-brand/50 hover:bg-brand-soft/50"
        }`}
      >
        <span className="grid size-14 place-items-center rounded-2xl bg-white text-brand shadow-soft">
          <Icon name="plus" className="size-7" />
        </span>
        <span>
          <span className="block font-bold">Click to choose, or drag pictures here</span>
          <span className="text-sm text-muted">{hint}</span>
        </span>
        <input
          className="absolute inset-0 cursor-pointer opacity-0"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label={label}
          onDragEnter={() => setDragging(true)}
          onDragLeave={() => setDragging(false)}
          onDrop={() => setDragging(false)}
          onChange={(event) => replace([...(event.target.files ?? [])].map((file) => URL.createObjectURL(file)))}
          {...input}
        />
      </label>
      {previews.length > 0 && (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {previews.map((url, index) => (
            <li key={url} className="relative overflow-hidden rounded-2xl bg-white ring-1 ring-line">
              <img src={url} alt={`Chosen picture ${index + 1}`} className="aspect-square w-full object-cover" />
              {showCover && index === 0 && (
                <span className="absolute top-2 left-2 rounded-full bg-lime px-2 py-0.5 text-[11px] font-extrabold text-brand-dark">Cover</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
