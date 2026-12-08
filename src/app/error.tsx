"use client";

export default function ErrorPage() {
  return (
    <main className="page space-y-4 text-center">
      <h1>Something went wrong</h1>
      <p>We could not load this page. Please try again in a moment.</p>
      <button className="btn" type="button" onClick={() => window.location.reload()}>
        Try again
      </button>
    </main>
  );
}
