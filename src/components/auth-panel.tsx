import type { ReactNode } from "react";
import { Aurora, Icon } from "./icons";
import { Notice } from "./ui";

/** The dark panel beside Clerk's sign-in and sign-up boxes. */
export function AuthPanel({ shopName, children }: { shopName: string; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] bg-white shadow-lift ring-1 ring-line md:grid-cols-[1fr_1.1fr]">
      <div className="relative isolate hidden overflow-hidden bg-brand-dark p-10 text-white md:flex md:flex-col">
        <Aurora />
        <div className="relative space-y-5">
          <span className="eyebrow glass-dark text-lime"><Icon name="spark" className="size-4" /> {shopName}</span>
          <p className="font-display text-5xl leading-[0.95] font-extrabold tracking-tighter text-balance">
            Welcome to <span className="text-lime">better</span> herbal shopping.
          </p>
        </div>
        <ul className="relative mt-auto space-y-3 pt-10 text-sm font-semibold">
          {[
            ["check", "Log in with Google or a code sent to your email"],
            ["box", "See and track every order"],
            ["repeat", "Buy again in one tap"],
          ].map(([icon, text]) => (
            <li key={text} className="glass-dark flex items-center gap-3 rounded-2xl px-4 py-3">
              <Icon name={icon as "check"} className="size-5 text-lime" /> {text}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex items-center justify-center p-4 sm:p-10">{children}</div>
    </div>
  );
}

/** Shown instead of the sign-in box until the Clerk keys are in .env. */
export function ClerkNotSetUp() {
  return (
    <div className="max-w-sm space-y-4">
      <h1>Customer login is not set up yet</h1>
      <Notice tone="orange" icon="alert">
        <p>The shop owner needs to add the Clerk keys to the .env file. See the README.</p>
      </Notice>
    </div>
  );
}
