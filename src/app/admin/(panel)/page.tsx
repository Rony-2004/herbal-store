import Link from "next/link";
import { Aurora, Icon, type IconName } from "@/components/icons";
import { EmptyState, OrderBadge, PageTitle, Pager } from "@/components/ui";
import { requireAdmin } from "@/modules/auth";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  countOrdersByStatus,
  listOrdersForAdmin,
  type OrderStatus,
} from "@/modules/orders";
import { formatDateTime, formatPaise } from "@/shared/format";
import { pageNumber, single, type SearchParams } from "@/shared/request";

const SUMMARY: { status: OrderStatus; label: string; icon: IconName }[] = [
  { status: "payment_submitted", label: "Payments to check", icon: "qr" },
  { status: "placed", label: "New or unpaid orders", icon: "box" },
  { status: "accepted", label: "Ready to ship", icon: "truck" },
  { status: "shipped", label: "On the way", icon: "arrow" },
];

export default async function AdminOrdersPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const status = ORDER_STATUSES.find((value) => value === single(params.status));
  const page = pageNumber(params.page);
  const [{ items, hasMore }, counts] = await Promise.all([
    listOrdersForAdmin({ status, page }),
    countOrdersByStatus(),
  ]);

  return (
    <div className="space-y-8">
      <PageTitle title="Orders" subtitle="See what needs your attention." />

      <ul className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {SUMMARY.map((item) => {
          const total = counts[item.status] ?? 0;
          const isUrgent = item.status === "payment_submitted" && total > 0;
          return (
            <li key={item.status}>
              <Link
                href={`/admin?status=${item.status}`}
                className={`group relative isolate flex h-full flex-col gap-6 overflow-hidden rounded-3xl p-5 shadow-soft ring-1 transition duration-300 hover:-translate-y-1 hover:shadow-lift ${
                  isUrgent ? "bg-brand-dark text-white ring-brand-dark" : "bg-white ring-line"
                }`}
              >
                {isUrgent && <Aurora className="opacity-70" />}
                <span className="relative flex items-start justify-between gap-3">
                  <span className={`grid size-11 place-items-center rounded-2xl ${isUrgent ? "bg-lime text-brand-dark" : "bg-brand-soft text-brand"}`}>
                    <Icon name={item.icon} />
                  </span>
                  {isUrgent && <span className="eyebrow glass-dark text-lime">Needs you</span>}
                </span>
                <span className="relative">
                  <span className="block font-display text-5xl leading-none font-bold">{total}</span>
                  <span className={`mt-1 block text-sm font-semibold ${isUrgent ? "text-white/80" : "text-muted"}`}>{item.label}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <nav aria-label="Filter orders" className="scroll-row -mx-4 gap-2 px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Link className="chip" aria-current={status ? undefined : "page"} href="/admin">All</Link>
        {ORDER_STATUSES.map((value) => (
          <Link key={value} className="chip" aria-current={status === value ? "page" : undefined} href={`/admin?status=${value}`}>
            {ORDER_STATUS_LABELS[value]} ({counts[value] ?? 0})
          </Link>
        ))}
      </nav>

      {items.length === 0 ? (
        <EmptyState icon="box" title="No orders here">
          <p className="text-muted">{status ? "No orders have this status." : "New orders will appear here."}</p>
        </EmptyState>
      ) : (
        <div className="overflow-hidden rounded-3xl bg-white shadow-soft ring-1 ring-line">
          <div aria-hidden="true" className="hidden grid-cols-[1.6fr_1fr_1fr_auto] gap-x-4 border-b border-line bg-surface/70 px-5 py-3 text-xs font-bold tracking-wide text-muted uppercase sm:grid">
            <span>Order</span><span>Payment</span><span>Total</span><span className="w-28 text-right">Status</span>
          </div>
        <ul className="divide-y divide-line">
          {items.map((order) => (
            <li key={order.id}>
              <Link href={`/admin/orders/${order.id}`} className="grid gap-x-4 gap-y-2 p-5 transition-colors hover:bg-surface sm:grid-cols-[1.6fr_1fr_1fr_auto] sm:items-center">
                <span className="min-w-0">
                  <span className="block font-bold wrap-anywhere">#{order.orderNo} · {order.shipName}</span>
                  <span className="text-sm text-muted">{formatDateTime(order.createdAt)}</span>
                </span>
                <span className="text-sm">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</span>
                <span className="font-display text-lg font-bold">{formatPaise(order.totalPaise)}</span>
                <span className="sm:w-28 sm:text-right"><OrderBadge order={order} /></span>
              </Link>
            </li>
          ))}
        </ul>
        </div>
      )}
      <Pager path="/admin" query={{ status }} page={page} hasMore={hasMore} />
    </div>
  );
}
