import Link from "next/link";
import { EmptyState } from "@/components/ui";

export default function AdminNotFound() {
  return (
    <EmptyState icon="box" title="We could not find that">
      <p className="text-muted">It may have been deleted, or the link may be wrong.</p>
      <Link className="btn" href="/admin">Go to orders</Link>
    </EmptyState>
  );
}
