import { SignOutButton, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Icon } from "@/components/icons";
import { Field, PageTitle } from "@/components/ui";
import { requireCustomer } from "@/modules/auth";
import { countActiveOrders } from "@/modules/orders";
import { updateNameAction } from "../actions";

export default async function AccountPage() {
  const user = await requireCustomer("/account");
  const active = await countActiveOrders(user.id);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageTitle title="My account" />
      <section className="card flex items-center gap-4">
        {/* Clerk's own menu: email, Google connection, profile picture and devices. */}
        <UserButton appearance={{ elements: { avatarBox: "size-14" } }} />
        <div className="min-w-0">
          <p className="text-lg font-extrabold wrap-anywhere">{user.name || "Add your name below"}</p>
          <p className="text-sm text-muted">Tap your picture to manage your email, Google login and devices.</p>
        </div>
      </section>

      <nav aria-label="Account" className="card divide-y divide-line p-0 sm:p-0">
        <Link href="/orders" className="flex min-h-16 items-center gap-4 px-5 hover:bg-surface">
          <span className="icon-tile"><Icon name="box" /></span>
          <span className="flex-1 font-bold">My orders</span>
          {active > 0 && <span className="badge bg-accent-soft text-orange-800">{active} active</span>}
          <Icon name="arrow" className="size-4 text-muted" />
        </Link>
        <Link href="/orders?tab=past" className="flex min-h-16 items-center gap-4 px-5 hover:bg-surface">
          <span className="icon-tile"><Icon name="repeat" /></span>
          <span className="flex-1 font-bold">Past orders and buy again</span>
          <Icon name="arrow" className="size-4 text-muted" />
        </Link>
      </nav>

      <section className="card space-y-4">
        <div>
          <h2>Name on your orders</h2>
          <p className="mt-1 text-sm text-muted">We fill this in at checkout. You can still change it there.</p>
        </div>
        <ActionForm action={updateNameAction} submitLabel="Save name" className="space-y-4" buttonClassName="btn btn-outline">
          <Field label="Name" name="name" autoComplete="name" defaultValue={user.name} maxLength={80} required />
        </ActionForm>
      </section>

      <SignOutButton redirectUrl="/">
        <button type="button" className="btn btn-outline w-full text-danger hover:border-danger hover:bg-danger-soft hover:text-danger">
          <Icon name="logout" /> Log out
        </button>
      </SignOutButton>
    </div>
  );
}
