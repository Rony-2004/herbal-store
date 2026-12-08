import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Icon } from "@/components/icons";
import { EmptyState, OrderBadge, PageTitle, StoredImage } from "@/components/ui";
import { requireCustomer } from "@/modules/auth";
import { PAYMENT_METHOD_LABELS, listCustomerOrders, type OrdersTab } from "@/modules/orders";
import { formatDateTime, formatPaise } from "@/shared/format";
import { single, type SearchParams } from "@/shared/request";
import { buyAgainAction } from "../actions";

const TABS: { value: OrdersTab; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "past", label: "Past orders" },
];

export default async function OrdersPage({ searchParams }: { searchParams: SearchParams }) {
  const tab: OrdersTab = single((await searchParams).tab) === "past" ? "past" : "active";
  const user = await requireCustomer(tab === "past" ? "/orders?tab=past" : "/orders");
  const orders = await listCustomerOrders(user.id, tab);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageTitle title="My orders" subtitle="Track your orders and buy again." />

      <nav aria-label="Order lists" className="grid grid-cols-2 rounded-2xl bg-white p-1 shadow-soft">
        {TABS.map((item) => (
          <Link
            key={item.value}
            href={item.value === "past" ? "/orders?tab=past" : "/orders"}
            aria-current={tab === item.value ? "page" : undefined}
            className="flex min-h-11 items-center justify-center rounded-xl text-sm font-bold text-muted aria-[current]:bg-brand aria-[current]:text-white"
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {orders.length === 0 ? (
        <EmptyState icon="box" title={tab === "past" ? "No past orders" : "No active orders"}>
          <p className="text-muted">
            {tab === "past" ? "Delivered and rejected orders will appear here." : "Orders you place will appear here until they are delivered."}
          </p>
          <Link className="btn" href="/">Start shopping</Link>
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {orders.map((order) => {
            const extra = order.imageIds.length < order.names.length ? order.names.length - order.imageIds.length : 0;
            return (
              <li key={order.id} className="card space-y-4 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-extrabold">Order #{order.orderNo}</p>
                    <p className="text-sm text-muted">{formatDateTime(order.createdAt)}</p>
                  </div>
                  <OrderBadge order={order} />
                </div>

                <div className="flex items-center gap-2">
                  {order.imageIds.map((imageId, index) => (
                    <StoredImage key={index} id={imageId} alt="" className="size-14 rounded-xl border border-line object-cover" />
                  ))}
                  {extra > 0 && <span className="grid size-14 place-items-center rounded-xl bg-surface text-sm font-bold text-muted">+{extra}</span>}
                </div>
                <p className="line-clamp-1 text-sm text-muted">{order.names.join(", ")}</p>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  <p className="text-sm">
                    <span className="text-base font-extrabold">{formatPaise(order.totalPaise)}</span>
                    <span className="text-muted"> · {order.itemCount} {order.itemCount === 1 ? "item" : "items"} · {PAYMENT_METHOD_LABELS[order.paymentMethod]}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {tab === "past" && (
                      <ActionForm action={buyAgainAction.bind(null, order.id)} submitLabel="Buy again" className="" buttonClassName="btn btn-outline btn-sm" />
                    )}
                    <Link className="btn btn-sm" href={`/orders/${order.id}`}>
                      {order.status === "placed" && order.paymentMethod === "upi" ? "Pay now" : tab === "past" ? "View details" : "Track order"}
                      <Icon name="arrow" className="size-4" />
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
