import type { Metadata } from "next";
import { JetBrains_Mono, Schibsted_Grotesk } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

/* The landing's type, everywhere: Schibsted Grotesk (variable, 400–900) and JetBrains Mono for codes and labels. */
const sans = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"], style: ["normal", "italic"] });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: { default: "Jatra · plan group trips together", template: "%s · Jatra" },
  description:
    "Group travel planner: shared itinerary, automatic re-planning when disruptions hit, fair cost splitting and a local fair-price index.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        {children}
        <Toaster position="bottom-right" />
      </body>
    </html>
  );
}
