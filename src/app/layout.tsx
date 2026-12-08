import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/bricolage-grotesque";
import { isClerkConfigured } from "@/modules/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "Herbal Store",
  description: "Herbal products delivered to your door.",
};

export const viewport: Viewport = { themeColor: "#062e1d" };

/** Clerk's sign-in boxes in the store's own colours and font. */
const clerkAppearance = {
  variables: {
    colorPrimary: "#062e1d",
    colorText: "#0b1a12",
    fontFamily: '"Plus Jakarta Sans Variable", system-ui, sans-serif',
    borderRadius: "1rem",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" data-scroll-behavior="smooth">
      <body>
        {isClerkConfigured() ? (
          <ClerkProvider
            appearance={clerkAppearance}
            signInUrl="/login"
            signUpUrl="/sign-up"
            afterSignOutUrl="/"
          >
            {children}
          </ClerkProvider>
        ) : (
          children
        )}
      </body>
    </html>
  );
}
