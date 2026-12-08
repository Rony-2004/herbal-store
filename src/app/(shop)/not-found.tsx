import Link from "next/link";
import { EmptyState } from "@/components/ui";

export default function ShopNotFound() {
  return (
    <EmptyState icon="leaf" title="We could not find that">
      <p className="text-muted">It may have been removed, or the link may be wrong.</p>
      <Link className="btn" href="/">Go to the shop</Link>
    </EmptyState>
  );
}
