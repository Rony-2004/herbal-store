import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { ImageInput } from "@/components/client-ui";
import { Icon } from "@/components/icons";
import { OrderDetails, OrderTimeline } from "@/components/order-details";
import { Field, Notice, OrderBadge, PageTitle, StoredImage } from "@/components/ui";
import { requireCustomer } from "@/modules/auth";
import { PAST_STATUSES, getCustomerOrder } from "@/modules/orders";
import { whatsappLink } from "@/modules/payments";
import { getSettingsCached } from "@/modules/settings";
import { formatDateTime, formatPaise, isUuid } from "@/shared/format";
import { buyAgainAction, submitPaymentAction } from "../../actions";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireCustomer(`/orders/${id}`);
  const found = isUuid(id) ? await getCustomerOrder(user.id, id) : null;
  if (!found) notFound();
  const { order, items, payment } = found;
  const settings = await getSettingsCached();

  const isPast = PAST_STATUSES.includes(order.status);
  const needsPayment = order.paymentMethod === "upi" && order.status === "placed";
  const whatsapp =
    order.status === "payment_submitted" && payment.utr
      ? whatsappLink(settings.whatsappNumber, { ...order, utr: payment.utr })
      : null;

  return (
    <div className="space-y-6">
      <PageTitle title={`Order #${order.orderNo}`} subtitle={formatDateTime(order.createdAt)} back={{ href: isPast ? "/orders?tab=past" : "/orders", label: "My orders" }}>
        <div className="flex flex-wrap items-center gap-3">
          <OrderBadge order={order} />
          {isPast && <ActionForm action={buyAgainAction.bind(null, order.id)} submitLabel="Buy again" className="" buttonClassName="btn btn-sm" />}
        </div>
      </PageTitle>

      <OrderTimeline order={order} />

      {needsPayment && (
        <section className="grid overflow-hidden rounded-3xl border border-line bg-white shadow-soft md:grid-cols-2">
          <div className="space-y-4 bg-gradient-to-br from-brand to-brand-dark p-6 text-center text-white sm:p-10">
            <h2 className="text-white">1. Scan and pay</h2>
            <p className="text-4xl font-extrabold text-white">{formatPaise(order.totalPaise)}</p>
            {settings.qrImageId ? (
              <StoredImage eager id={settings.qrImageId} alt="UPI payment QR code" className="mx-auto w-full max-w-72 rounded-2xl bg-white p-3" />
            ) : (
              <p className="font-semibold text-white">The QR code is not available right now. Please check again later.</p>
            )}
            {settings.payeeName && (
              <p className="wrap-anywhere">Before paying, check that the name is <strong className="text-white">{settings.payeeName}</strong></p>
            )}
            <p className="text-sm">Enter this exact amount in your UPI app, then take a screenshot.</p>
          </div>
          <div className="space-y-6 p-6 sm:p-10">
            <h2>2. Send your payment details</h2>
            <ActionForm action={submitPaymentAction.bind(null, order.id)} submitLabel="Submit payment details" buttonClassName="btn w-full">
              <Field label="UTR number" name="utr" inputMode="numeric" autoComplete="off" hint="The 12-digit number in your UPI app. Check it carefully, because you can't change it later." required />
              <ImageInput label="Payment screenshot" name="screenshot" hint="JPG, PNG or WebP, up to 5 MB" required />
            </ActionForm>
          </div>
        </section>
      )}

      {order.status === "payment_submitted" && (
        <section className="card space-y-5">
          <Notice icon="check" title="We have your payment details">
            <p>We will check that the money arrived, then update your order.</p>
          </Notice>
          {whatsapp && (
            <div className="flex flex-wrap items-center justify-between gap-5">
              <p className="max-w-xl">
                Please also send the screenshot on WhatsApp. The message is ready, but{" "}
                <strong>you need to attach the screenshot yourself</strong> before you tap Send.
              </p>
              <a className="btn" href={whatsapp} target="_blank" rel="noopener noreferrer"><Icon name="chat" /> Open WhatsApp</a>
            </div>
          )}
        </section>
      )}

      {order.status === "placed" && order.paymentMethod === "cod" && (
        <Notice icon="cash" title="Your order is placed">
          <p>We will review it soon. If it is accepted, pay in cash when it arrives.</p>
        </Notice>
      )}

      {order.status === "rejected" && (
        <Notice tone="red" icon="alert" title="This order was rejected">
          <p>{order.rejectReason}</p>
        </Notice>
      )}

      <OrderDetails order={order} items={items} paymentStatus={payment.status} />

      {payment.screenshotId && (
        <section className="card space-y-4">
          <div>
            <h2>Your payment proof</h2>
            <p className="text-sm text-muted">UTR {payment.utr}</p>
          </div>
          <StoredImage eager id={payment.screenshotId} alt="Your payment screenshot" className="max-h-96 rounded-xl border border-line" />
        </section>
      )}
    </div>
  );
}
