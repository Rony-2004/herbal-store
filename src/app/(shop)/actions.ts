"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireCustomer, updateName } from "@/modules/auth";
import { addToCart, removeFromCart, setCartQuantity } from "@/modules/cart";
import { getOrderLinesForReorder, placeOrder, submitUpiPayment } from "@/modules/orders";
import { attempt, formFields, formFiles, type FormState } from "@/shared/action";
import { CACHE_TAGS } from "@/shared/cache-tags";
import { AppError } from "@/shared/errors";
import { isUuid } from "@/shared/format";

export async function updateNameAction(_state: FormState, form: FormData): Promise<FormState> {
  const user = await requireCustomer();
  return attempt(async () => {
    await updateName(user.id, form.get("name"));
    revalidatePath("/", "layout");
    return { success: "Your name is saved." };
  });
}

export async function addToCartAction(_state: FormState, form: FormData): Promise<FormState> {
  const user = await requireCustomer();
  return attempt(async () => {
    await addToCart(user.id, formFields(form));
    revalidatePath("/", "layout");
    return { success: "Added to your cart." };
  });
}

export async function setQuantityAction(_state: FormState, form: FormData): Promise<FormState> {
  const user = await requireCustomer();
  return attempt(async () => {
    if (form.get("quantity") === "0") await removeFromCart(user.id, form.get("productId"));
    else await setCartQuantity(user.id, formFields(form));
    revalidatePath("/", "layout");
  });
}

export async function removeFromCartAction(_state: FormState, form: FormData): Promise<FormState> {
  const user = await requireCustomer();
  return attempt(async () => {
    await removeFromCart(user.id, form.get("productId"));
    revalidatePath("/", "layout");
  });
}

export async function placeOrderAction(_state: FormState, form: FormData): Promise<FormState> {
  const user = await requireCustomer();
  return attempt(async () => {
    const orderId = await placeOrder(user.id, formFields(form));
    updateTag(CACHE_TAGS.catalog);
    revalidatePath("/", "layout");
    redirect(`/orders/${orderId}`);
  });
}

export async function submitPaymentAction(orderId: string, _state: FormState, form: FormData): Promise<FormState> {
  const user = await requireCustomer();
  return attempt(async () => {
    await submitUpiPayment(user.id, orderId, {
      utr: form.get("utr"),
      screenshot: formFiles(form, "screenshot")[0],
    });
    revalidatePath(`/orders/${orderId}`);
  });
}

/** Puts the items of an old order back in the cart, skipping any that are unavailable now. */
export async function buyAgainAction(orderId: string): Promise<FormState> {
  const user = await requireCustomer();
  return attempt(async () => {
    const lines = isUuid(orderId) ? await getOrderLinesForReorder(user.id, orderId) : [];
    if (lines.length === 0) throw new AppError("Order not found.");
    let added = 0;
    for (const line of lines) {
      try {
        await addToCart(user.id, line);
        added++;
      } catch (error) {
        if (!(error instanceof AppError)) throw error;
      }
    }
    if (added === 0) throw new AppError("None of these products are available right now.");
    revalidatePath("/", "layout");
    redirect(added < lines.length ? "/cart?skipped=1" : "/cart");
  });
}
