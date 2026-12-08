import type { ReactNode } from "react";
import { HeroArt, Icon } from "./icons";
import { Notice } from "./ui";

/** The green panel beside Clerk's sign-in and sign-up boxes. */
export function AuthPanel({ shopName, children }: { shopName: string; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-line bg-white shadow-soft md:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand to-brand-dark p-10 md:flex md:flex-col">
        <p className="text-sm font-bold text-white/75">{shopName}</p>
        <p className="mt-3 text-3xl font-extrabold text-balance text-white">Log in with Google or your email</p>
        <ul className="mt-6 space-y-3 text-sm font-semibold text-white/90">
          <li className="flex items-center gap-3"><Icon name="check" /> No password to remember</li>
          <li className="flex items-center gap-3"><Icon name="box" /> See and track all your orders</li>
          <li className="flex items-center gap-3"><Icon name="repeat" /> Buy again in one tap</li>
        </ul>
        <HeroArt className="mt-auto w-full max-w-xs self-center pt-8" />
      </div>
      <div className="flex justify-center p-4 sm:p-8">{children}</div>
    </div>
  );
}

/** Shown instead of the sign-in box until the Clerk keys are in .env. */
export function ClerkNotSetUp() {
  return (
    <div className="max-w-sm space-y-4 self-center">
      <h1>Customer login is not set up yet</h1>
      <Notice tone="orange" icon="alert">
        <p>The shop owner needs to add the Clerk keys to the .env file. See the README.</p>
      </Notice>
    </div>
  );
}
