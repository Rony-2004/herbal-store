/*
 * Placeholders shown the moment someone taps a link, while the page loads.
 * They match each page's real layout, so nothing jumps when it arrives.
 * Screen readers hear "Loading" once instead of reading empty boxes.
 */

function Loading({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div role="status" aria-label="Loading" className={`animate-page ${className}`}>
      {children}
    </div>
  );
}

const Block = ({ className }: { className: string }) => <div aria-hidden="true" className={`skeleton ${className}`} />;

function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <ul aria-hidden="true" className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className="rounded-[1.75rem] bg-white p-2 ring-1 ring-line">
          <Block className="aspect-square w-full rounded-3xl" />
          <div className="space-y-2 px-3 py-3">
            <Block className="h-3 w-1/3" />
            <Block className="h-4 w-4/5" />
            <Block className="h-6 w-1/2" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function HomeSkeleton() {
  return (
    <Loading className="space-y-14">
      <div className="relative overflow-hidden rounded-[2rem] bg-brand-dark px-6 py-12 sm:px-12 sm:py-16 lg:min-h-[32rem]">
        <div className="max-w-xl space-y-5">
          <div className="h-6 w-48 animate-pulse rounded-full bg-white/15" />
          <div className="h-14 w-full animate-pulse rounded-2xl bg-white/15 sm:h-20" />
          <div className="h-14 w-3/4 animate-pulse rounded-2xl bg-white/15 sm:h-20" />
          <div className="h-5 w-2/3 animate-pulse rounded-full bg-white/10" />
          <div className="flex gap-3 pt-2">
            <div className="h-12 w-36 animate-pulse rounded-2xl bg-lime/60" />
            <div className="h-12 w-36 animate-pulse rounded-2xl bg-white/10" />
          </div>
        </div>
      </div>
      <div className="space-y-5">
        <Block className="h-9 w-64" />
        <ProductGridSkeleton />
      </div>
    </Loading>
  );
}

export function PageSkeleton() {
  return (
    <Loading className="mx-auto max-w-3xl space-y-6">
      <Block className="h-4 w-24" />
      <Block className="h-12 w-2/3" />
      <Block className="h-14 w-full rounded-2xl" />
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="space-y-4 rounded-3xl bg-white p-5 ring-1 ring-line">
          <div className="flex items-center justify-between gap-4">
            <Block className="h-5 w-1/3" />
            <Block className="h-6 w-24 rounded-full" />
          </div>
          <div className="flex gap-2">
            <Block className="size-14" />
            <Block className="size-14" />
          </div>
          <Block className="h-4 w-1/2" />
        </div>
      ))}
    </Loading>
  );
}

export function ProductSkeleton() {
  return (
    <Loading className="space-y-6">
      <Block className="h-4 w-28" />
      <div className="grid gap-6 md:grid-cols-2 lg:gap-12">
        <Block className="aspect-square w-full rounded-[2rem]" />
        <div className="space-y-5">
          <Block className="h-6 w-24 rounded-full" />
          <Block className="h-12 w-full" />
          <Block className="h-12 w-2/3" />
          <div className="space-y-4 rounded-[2rem] bg-white p-6 ring-1 ring-line">
            <Block className="h-12 w-1/2" />
            <Block className="h-12 w-full rounded-2xl" />
            <Block className="h-4 w-2/3" />
          </div>
          <Block className="h-24 w-full" />
        </div>
      </div>
    </Loading>
  );
}

export function AdminSkeleton() {
  return (
    <Loading className="space-y-8">
      <Block className="h-12 w-56" />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => <Block key={index} className="h-32 rounded-3xl" />)}
      </div>
      <div className="space-y-px overflow-hidden rounded-3xl bg-white ring-1 ring-line">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="flex items-center gap-4 p-5">
            <Block className="size-12" />
            <Block className="h-4 flex-1" />
            <Block className="h-6 w-24 rounded-full" />
          </div>
        ))}
      </div>
    </Loading>
  );
}
