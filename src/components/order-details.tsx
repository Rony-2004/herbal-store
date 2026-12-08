import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, type Order, type OrderStatus } from "@/modules/orders";
import { PAYMENT_STATUS_LABELS, type PaymentStatus } from "@/modules/payments";
import { formatPaise } from "@/shared/format";
import { Icon } from "./icons";

type Item = { id: string; name: string; batchNo: string; unitPaise: number; quantity: number };

/** Rejected orders have no timeline, because they can stop at different steps. */
export function OrderTimeline({ order }: { order: Order }) {
  if (order.status === "rejected") return null;
  const steps: OrderStatus[] =
    order.paymentMethod === "upi"
      ? ["placed", "payment_submitted", "accepted", "shipped", "delivered"]
      : ["placed", "accepted", "shipped", "delivered"];
  const current = steps.indexOf(order.status);

  return (
    <ol aria-label="Order progress" className="card flex flex-col gap-4 sm:flex-row sm:gap-2">
      {steps.map((step, index) => {
        const done = index <= current;
        return (
          <li key={step} aria-current={index === current ? "step" : undefined} className="flex flex-1 items-center gap-3 sm:flex-col sm:text-center">
            <span className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold ${done ? "bg-brand text-white" : "bg-surface text-muted ring-1 ring-line"}`}>
              {done ? <Icon name="check" /> : index + 1}
            </span>
            <span className={`text-sm ${index === current ? "font-bold text-brand-dark" : done ? "" : "text-muted"}`}>
              {ORDER_STATUS_LABELS[step]}
              {done && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Shared by the customer and admin order pages. */
export function OrderDetails({ order, items, paymentStatus }: { order: Order; items: Item[]; paymentStatus: PaymentStatus }) {
  return (
    <div className="grid gap-5 md:grid-cols-[1.4fr_1fr]">
      <section className="card space-y-4">
        <h2>Items</h2>
        <ul className="divide-y divide-line">
          {items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4 py-3">
              <span className="min-w-0 wrap-anywhere">
                <span className="font-semibold">{item.name}</span>
                <span className="block text-sm text-muted">
                  {formatPaise(item.unitPaise)} × {item.quantity} · Batch {item.batchNo}
                </span>
              </span>
              <span className="font-semibold">{formatPaise(item.unitPaise * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <p className="flex justify-between rounded-xl bg-surface px-4 py-3 text-lg font-bold">
          <span>Total</span>
          <span>{formatPaise(order.totalPaise)}</span>
        </p>
      </section>
      <div className="space-y-5">
        <section className="card flex gap-4">
          <span className="icon-tile"><Icon name={order.paymentMethod === "upi" ? "qr" : "cash"} /></span>
          <div>
            <h2>Payment</h2>
            <p className="mt-1 text-sm">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</p>
            <p className="text-sm font-bold">{PAYMENT_STATUS_LABELS[paymentStatus]}</p>
          </div>
        </section>
        <section className="card flex gap-4">
          <span className="icon-tile"><Icon name="truck" /></span>
          <div className="min-w-0 text-sm wrap-anywhere">
            <h2>Deliver to</h2>
            <p className="mt-1 font-bold">{order.shipName}</p>
            <p>{order.shipPhone}</p>
            <p className="mt-2 whitespace-pre-line">{order.shipAddress}</p>
            <p>{order.shipCity}, {order.shipState} {order.shipPincode}</p>
          </div>
        </section>
      </div>
    </div>
  );
}
