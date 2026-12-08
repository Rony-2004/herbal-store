import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Switch, TextAreaField } from "@/components/form-parts";
import { Aurora, Icon } from "@/components/icons";
import { OrderDetails, OrderTimeline } from "@/components/order-details";
import { Notice, OrderBadge, PageTitle, StoredImage } from "@/components/ui";
import { requireAdmin } from "@/modules/auth";
import { allowedSteps, getOrderForAdmin } from "@/modules/orders";
import { formatDateTime, formatPaise, isUuid } from "@/shared/format";
import {
  acceptOrderAction,
  deliverOrderAction,
  markRefundedAction,
  rejectOrderAction,
  shipOrderAction,
} from "../../../actions";

const actionButton = "btn btn-lime w-full";

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const found = isUuid(id) ? await getOrderForAdmin(id) : null;
  if (!found) notFound();
  const { order, items, payment } = found;

  const steps = allowedSteps(order);
  const isUpi = order.paymentMethod === "upi";
  const amount = formatPaise(order.totalPaise);

  return (
    <div className="space-y-6">
      <PageTitle title={`Order #${order.orderNo}`} subtitle={formatDateTime(order.createdAt)} back={{ href: "/admin", label: "All orders" }}>
        <OrderBadge order={order} />
      </PageTitle>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <OrderTimeline order={order} />

          {order.status === "rejected" && (
            <Notice tone="red" icon="alert" title="Order rejected">
              <p>{order.rejectReason}</p>
            </Notice>
          )}

          {payment.screenshotId && (
            <section className="card grid gap-6 md:grid-cols-[14rem_1fr]">
              <a className="block" href={`/api/images/${payment.screenshotId}`} target="_blank" rel="noopener noreferrer">
                <StoredImage
                  eager
                  id={payment.screenshotId}
                  alt="Customer's payment screenshot. Opens full size."
                  className="max-h-[26rem] w-full rounded-2xl object-contain ring-1 ring-line"
                />
                <span className="mt-2 flex items-center gap-1 text-xs font-bold text-brand">Open full size <Icon name="arrow" className="size-3.5" /></span>
              </a>
              <div className="space-y-4">
                <h2 className="text-2xl">Payment proof</h2>
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-surface p-4">
                    <dt className="text-xs font-bold tracking-wide text-muted uppercase">Amount to find</dt>
                    <dd className="font-display text-3xl font-bold">{amount}</dd>
                  </div>
                  <div className="rounded-2xl bg-surface p-4">
                    <dt className="text-xs font-bold tracking-wide text-muted uppercase">UTR number</dt>
                    <dd className="font-display text-xl font-bold tracking-wide break-all select-all">{payment.utr}</dd>
                  </div>
                </dl>
                {payment.submittedAt && <p className="text-sm text-muted">Sent {formatDateTime(payment.submittedAt)}</p>}
                {order.status === "payment_submitted" && (
                  <Notice tone="orange" icon="alert" title="Check before you accept">
                    <p>Screenshots can be faked. Find this UTR and amount in your bank or UPI app first.</p>
                  </Notice>
                )}
              </div>
            </section>
          )}

          <OrderDetails order={order} items={items} paymentStatus={payment.status} />
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          {payment.status === "refund_due" && (
            <section className="card space-y-3 ring-2 ring-danger/40">
              <h2>Refund due</h2>
              <p className="font-display text-3xl font-bold text-danger">{amount}</p>
              <p className="text-sm text-muted">Send the refund from your bank or UPI app first. This button only records that you sent it.</p>
              <ActionForm
                action={markRefundedAction.bind(null, order.id)}
                submitLabel="Mark as refunded"
                buttonClassName="btn w-full"
                confirmMessage={`Have you already sent the ${amount} refund?`}
              />
            </section>
          )}

          {steps.length > 0 ? (
            <section className="relative isolate overflow-hidden rounded-3xl bg-brand-dark p-5 text-white shadow-lift">
              <Aurora className="opacity-60" />
              <div className="relative space-y-4">
                <p className="eyebrow glass-dark text-lime">Next step</p>
                {isUpi && order.status === "placed" && (
                  <p className="text-sm text-white/80">Waiting for the customer to pay and send the UTR and screenshot.</p>
                )}
                {steps.includes("accept") && (
                  <ActionForm
                    action={acceptOrderAction.bind(null, order.id)}
                    submitLabel={isUpi ? "Payment received, accept" : "Accept order"}
                    buttonClassName={actionButton}
                    confirmMessage={isUpi ? `Have you confirmed that ${amount} arrived in your account?` : undefined}
                  />
                )}
                {steps.includes("ship") && (
                  <ActionForm action={shipOrderAction.bind(null, order.id)} submitLabel="Mark as shipped" buttonClassName={actionButton} />
                )}
                {steps.includes("deliver") && (
                  <ActionForm
                    action={deliverOrderAction.bind(null, order.id)}
                    submitLabel={isUpi ? "Mark as delivered" : "Delivered, cash collected"}
                    buttonClassName={actionButton}
                    confirmMessage={isUpi ? undefined : `Has ${amount} in cash been collected?`}
                  />
                )}
              </div>
            </section>
          ) : (
            <section className="card flex items-center gap-3">
              <span className="icon-tile"><Icon name="check" /></span>
              <p className="text-sm font-semibold">Nothing left to do for this order.</p>
            </section>
          )}

          {steps.includes("reject") && (
            <details className="card group">
              <summary className="flex cursor-pointer list-none items-center justify-between font-bold text-danger">
                Reject this order
                <Icon name="arrow" className="size-4 transition group-open:rotate-90" />
              </summary>
              <ActionForm
                action={rejectOrderAction.bind(null, order.id)}
                submitLabel="Reject order"
                buttonClassName="btn btn-danger w-full"
                className="mt-4 space-y-4"
                confirmMessage="Reject this order? This cannot be undone."
              >
                <TextAreaField label="Reason" hint="The customer will see this." name="reason" rows={3} minLength={3} maxLength={300} required />
                {isUpi && order.status !== "accepted" && (
                  <Switch name="moneyReceived" label="I received money for it" description="The order will be marked as refund due." />
                )}
                {isUpi && order.status === "accepted" && (
                  <p className="text-sm text-muted">This order is paid, so it will be marked as refund due.</p>
                )}
              </ActionForm>
            </details>
          )}
        </aside>
      </div>
    </div>
  );
}
