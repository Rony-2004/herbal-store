"use client";

import Link from "next/link";
import { startTransition, useActionState, type ReactNode } from "react";
import type { FormAction, FormState } from "@/shared/action";
import { Icon } from "./icons";

type Props = {
  action: FormAction;
  submitLabel: string;
  children?: ReactNode;
  className?: string;
  buttonClassName?: string;
  /** If set, the browser asks this question before submitting. */
  confirmMessage?: string;
  /**
   * For long forms: the save button sits in a bar pinned to the bottom of the
   * screen, so it is always in reach. cancelHref adds a Cancel link.
   */
  saveBar?: { cancelHref?: string; note?: string };
};

function Messages({ state }: { state: FormState }) {
  return (
    <>
      {state.error && (
        <p role="alert" className="flex gap-2 rounded-xl bg-danger-soft px-4 py-3 text-sm font-bold text-danger">
          <Icon name="alert" />
          <span>{state.error}</span>
        </p>
      )}
      {state.success && (
        <p role="status" className="flex gap-2 rounded-xl bg-brand-soft px-4 py-3 text-sm font-bold text-brand-dark">
          <Icon name="check" />
          <span>{state.success}</span>
        </p>
      )}
    </>
  );
}

export function ActionForm({
  action,
  submitLabel,
  children,
  className = "space-y-5",
  buttonClassName = "btn",
  confirmMessage,
  saveBar,
}: Props) {
  const [state, dispatch, pending] = useActionState(action, {});

  const button = (
    <button className={buttonClassName} type="submit" disabled={pending}>
      {pending && <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {pending ? "Saving…" : submitLabel}
    </button>
  );

  return (
    <form
      // POST matters even though JavaScript handles the submit. If the form is
      // sent before the page is ready, its fields must not end up in the URL.
      method="post"
      className={className}
      onSubmit={(event) => {
        // Passing the action to <form action> would clear the fields after an
        // error, so it is called here instead.
        event.preventDefault();
        if (pending || (confirmMessage && !window.confirm(confirmMessage))) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      {children}
      {saveBar ? (
        <div className="glass sticky bottom-3 z-10 mt-6 rounded-3xl p-3 sm:bottom-5">
          <Messages state={state} />
          <div className={`flex flex-wrap items-center justify-between gap-3 ${state.error || state.success ? "mt-3" : ""}`}>
            <p className="hidden pl-2 text-sm text-muted sm:block">{saveBar.note ?? "Check the details, then save."}</p>
            <div className="ml-auto flex items-center gap-2">
              {saveBar.cancelHref && <Link href={saveBar.cancelHref} className="btn btn-outline">Cancel</Link>}
              {button}
            </div>
          </div>
        </div>
      ) : (
        <>
          {button}
          <Messages state={state} />
        </>
      )}
    </form>
  );
}
