"use client";

import { startTransition, useActionState, type ReactNode } from "react";
import type { FormAction } from "@/shared/action";
import { Icon } from "./icons";

type Props = {
  action: FormAction;
  submitLabel: string;
  children?: ReactNode;
  className?: string;
  buttonClassName?: string;
  /** If set, the browser asks this question before submitting. */
  confirmMessage?: string;
};

export function ActionForm({
  action,
  submitLabel,
  children,
  className = "space-y-5",
  buttonClassName = "btn",
  confirmMessage,
}: Props) {
  const [state, dispatch, pending] = useActionState(action, {});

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
      <button className={buttonClassName} type="submit" disabled={pending}>
        {pending && <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
        {pending ? "Please wait…" : submitLabel}
      </button>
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
    </form>
  );
}
