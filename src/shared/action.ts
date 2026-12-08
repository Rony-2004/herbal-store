import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { AppError } from "./errors";

export type FormState = { error?: string; success?: string };
export type FormAction = (state: FormState, form: FormData) => Promise<FormState>;

/**
 * Runs the body of a server action. Expected failures become a message on the
 * form. Anything else is logged and hidden behind a generic message.
 */
export async function attempt(work: () => Promise<FormState | void>): Promise<FormState> {
  try {
    return (await work()) ?? {};
  } catch (error) {
    unstable_rethrow(error); // Next.js uses thrown errors for redirects.
    if (error instanceof AppError) return { error: error.message };
    if (error instanceof ZodError) return { error: error.issues[0]?.message ?? "Please check the form." };
    console.error("Action failed:", error);
    return { error: "Something went wrong. Please try again." };
  }
}

/** Text fields only. Files are read separately with `formFiles`. */
export function formFields(form: FormData): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const [key, value] of form) if (typeof value === "string") fields[key] = value;
  return fields;
}

/** Browsers send an empty file when nothing is chosen, so those are dropped. */
export function formFiles(form: FormData, name: string): File[] {
  return form.getAll(name).filter((value): value is File => value instanceof File && value.size > 0);
}
