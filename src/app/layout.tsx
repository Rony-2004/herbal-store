import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/plus-jakarta-sans";
import { isClerkConfigured } from "@/modules/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "Herbal Store",
  description: "Herbal products delivered to your door.",
};

export const viewport: Viewport = { themeColor: "#0c7f3a" };

/** Clerk's sign-in boxes in the store's own colours and font. */
const clerkAppearance = {
  variables: {
    colorPrimary: "#0c7f3a",
    colorText: "#121b16",
    fontFamily: '"Plus Jakarta Sans Variable", system-ui, sans-serif',
    borderRadius: "0.75rem",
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
