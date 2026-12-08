import type { ReactNode } from "react";

/** A new copy mounts on every page change, so each page fades in softly. */
export default function AdminTemplate({ children }: { children: ReactNode }) {
  return <div className="animate-page">{children}</div>;
}
