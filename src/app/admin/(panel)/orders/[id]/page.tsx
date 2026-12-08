import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { OrderDetails, OrderTimeline } from "@/components/order-details";
import { Notice, OrderBadge, PageTitle, StoredImage, TextArea } from "@/components/ui";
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
      <Link className="link text-sm" href="/admin">All orders</Link>
      <PageTitle title={`Order #${order.orderNo}`} subtitle={formatDateTime(order.createdAt)}>
        <OrderBadge order={order} />
      </PageTitle>

      <OrderTimeline order={order} />

      {order.status === "rejected" && (
        <Notice tone="red" icon="alert" title="Order rejected">
          <p>{order.rejectReason}</p>
        </Notice>
      )}

      {payment.status === "refund_due" && (
        <section className="card space-y-4 border-danger">
          <h2>Refund due: {amount}</h2>
          <p>Send the refund from your bank or UPI app first. This button only records that you sent it.</p>
          <ActionForm
            action={markRefundedAction.bind(null, order.id)}
            submitLabel="Mark as refunded"
            confirmMessage={`Have you already sent the ${amount} refund?`}
          />
        </section>
      )}

      {payment.screenshotId && (
        <section className="card grid gap-6 md:grid-cols-2">
          <a className="block w-fit" href={`/api/images/${payment.screenshotId}`} target="_blank" rel="noopener noreferrer">
            <StoredImage
              eager
              id={payment.screenshotId}
              alt="Customer's payment screenshot. Opens full size."
              className="max-h-[30rem] rounded-xl border border-line"
            />
          </a>
          <div className="space-y-5">
            <h2 className="text-2xl">Payment proof</h2>
            <dl className="space-y-4">
              <div className="rounded-xl bg-surface p-4">
                <dt className="text-sm text-muted">Amount to find</dt>
                <dd className="text-2xl font-bold">{amount}</dd>
              </div>
              <div className="rounded-xl bg-surface p-4">
                <dt className="text-sm text-muted">UTR number</dt>
                <dd className="text-xl font-bold tracking-wide select-all">{payment.utr}</dd>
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

      {steps.length > 0 && (
        <section className="card space-y-5">
          <h2>Next step</h2>
          {isUpi && order.status === "placed" && (
            <p className="text-muted">Waiting for the customer to pay and send the UTR and screenshot.</p>
          )}
          {steps.includes("accept") && (
            <ActionForm
              action={acceptOrderAction.bind(null, order.id)}
              submitLabel={isUpi ? "Payment received, accept order" : "Accept order"}
              confirmMessage={isUpi ? `Have you confirmed that ${amount} arrived in your account?` : undefined}
            />
          )}
          {steps.includes("ship") && <ActionForm action={shipOrderAction.bind(null, order.id)} submitLabel="Mark as shipped" />}
          {steps.includes("deliver") && (
            <ActionForm
              action={deliverOrderAction.bind(null, order.id)}
              submitLabel={isUpi ? "Mark as delivered" : "Delivered and cash collected"}
              confirmMessage={isUpi ? undefined : `Has ${amount} in cash been collected?`}
            />
          )}
          {steps.includes("reject") && (
            <details className="border-t border-line pt-3">
              <summary className="w-fit cursor-pointer py-2 font-semibold text-danger">Reject this order</summary>
              <ActionForm
                action={rejectOrderAction.bind(null, order.id)}
                submitLabel="Reject order"
                buttonClassName="btn btn-danger"
                className="mt-3 max-w-lg space-y-4"
                confirmMessage="Reject this order? This cannot be undone."
              >
                <TextArea label="Reason (the customer will see this)" name="reason" minLength={3} maxLength={300} required />
                {isUpi && order.status !== "accepted" && (
                  <label className="flex items-start gap-3 text-sm">
                    <input type="checkbox" name="moneyReceived" />
                    I received money for this order, so a refund is due
                  </label>
                )}
                {isUpi && order.status === "accepted" && (
                  <p className="text-sm">This order is paid, so it will be marked as refund due.</p>
                )}
              </ActionForm>
            </details>
          )}
        </section>
      )}

      <OrderDetails order={order} items={items} paymentStatus={payment.status} />
    </div>
  );
}
