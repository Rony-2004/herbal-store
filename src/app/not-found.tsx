import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page space-y-4 text-center">
      <h1>Page not found</h1>
      <p>It may have been removed, or the link may be wrong.</p>
      <Link className="btn" href="/">Go to the shop</Link>
    </main>
  );
}
