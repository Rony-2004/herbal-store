import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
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
              <Link href={`/admin?status=${item.status}`} className={`card card-link flex h-full flex-col gap-4 ${isUrgent ? "border-accent bg-accent-soft" : ""}`}>
                <span className="flex items-center justify-between">
                  <span className="icon-tile"><Icon name={item.icon} /></span>
                  <span className="text-3xl font-extrabold text-ink">{total}</span>
                </span>
                <span className="text-sm font-semibold">{item.label}</span>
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
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
          {items.map((order) => (
            <li key={order.id}>
              <Link href={`/admin/orders/${order.id}`} className="grid gap-x-4 gap-y-2 p-5 transition-colors hover:bg-surface sm:grid-cols-[1.6fr_1fr_1fr_auto] sm:items-center">
                <span className="min-w-0">
                  <span className="block font-bold wrap-anywhere">#{order.orderNo} · {order.shipName}</span>
                  <span className="text-sm text-muted">{formatDateTime(order.createdAt)}</span>
                </span>
                <span className="text-sm">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</span>
                <span className="font-bold">{formatPaise(order.totalPaise)}</span>
                <OrderBadge order={order} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pager path="/admin" query={{ status }} page={page} hasMore={hasMore} />
    </div>
  );
}
