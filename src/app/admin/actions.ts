"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { completeAdminSetup, requireAdmin, signIn, signOut, verifyAdminLogin } from "@/modules/auth";
import { createProduct, deleteProduct, updateProduct } from "@/modules/catalog";
import { acceptOrder, deliverOrder, markRefunded, rejectOrder, shipOrder } from "@/modules/orders";
import { updateSettings } from "@/modules/settings";
import { attempt, formFields, formFiles, type FormState } from "@/shared/action";
import { CACHE_TAGS } from "@/shared/cache-tags";

export async function adminLoginAction(_state: FormState, form: FormData): Promise<FormState> {
  return attempt(async () => {
    await signIn(await verifyAdminLogin({ email: form.get("email"), password: form.get("password") }));
    redirect("/admin");
  });
}

/** No login needed: the one-time link is the proof. */
export async function completeSetupAction(token: string, _state: FormState, form: FormData): Promise<FormState> {
  return attempt(async () => {
    await signIn(await completeAdminSetup({ token, password: form.get("password"), repeated: form.get("repeated") }));
    redirect("/admin");
  });
}

export async function adminLogoutAction(): Promise<void> {
  await signOut();
  redirect("/admin/login");
}

export async function createProductAction(_state: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  return attempt(async () => {
    await createProduct(formFields(form), formFiles(form, "images"), admin.id);
    updateTag(CACHE_TAGS.catalog);
    revalidatePath("/", "layout");
    redirect("/admin/products");
  });
}

export async function updateProductAction(id: string, _state: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  return attempt(async () => {
    const changes = {
      newFiles: formFiles(form, "images"),
      removeImageIds: form.getAll("removeImageIds").map(String),
      originalStock: form.get("originalStock"),
    };
    await updateProduct(id, formFields(form), changes, admin.id);
    updateTag(CACHE_TAGS.catalog);
    revalidatePath("/", "layout");
    redirect("/admin/products");
  });
}

export async function deleteProductAction(id: string): Promise<FormState> {
  await requireAdmin();
  return attempt(async () => {
    await deleteProduct(id);
    updateTag(CACHE_TAGS.catalog);
    revalidatePath("/", "layout");
    redirect("/admin/products");
  });
}

export async function updateSettingsAction(_state: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  return attempt(async () => {
    await updateSettings(formFields(form), formFiles(form, "qr")[0], admin.id);
    updateTag(CACHE_TAGS.settings);
    revalidatePath("/", "layout");
    return { success: "Settings saved." };
  });
}

async function runOrderStep(work: () => Promise<void>): Promise<FormState> {
  await requireAdmin();
  return attempt(async () => {
    await work();
    updateTag(CACHE_TAGS.catalog);
    revalidatePath("/", "layout");
  });
}

export async function acceptOrderAction(id: string): Promise<FormState> {
  return runOrderStep(() => acceptOrder(id));
}

export async function shipOrderAction(id: string): Promise<FormState> {
  return runOrderStep(() => shipOrder(id));
}

export async function deliverOrderAction(id: string): Promise<FormState> {
  return runOrderStep(() => deliverOrder(id));
}

export async function markRefundedAction(id: string): Promise<FormState> {
  return runOrderStep(() => markRefunded(id));
}

export async function rejectOrderAction(id: string, _state: FormState, form: FormData): Promise<FormState> {
  return runOrderStep(() => rejectOrder(id, formFields(form)));
}
