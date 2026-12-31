import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import Tabs from "@/components/Tabs";
import "./globals.css";

const REPO_URL = "https://github.com/noahstew/hockey-standings";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

export const metadata: Metadata = {
  title: "NHL standings under 3-2-1-0",
  description:
    "The NHL standings re-scored with three points for a regulation win, updated every night.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} antialiased`}>
      <body>
        {/* Centre-ice red line */}
        <div aria-hidden="true" className="h-2 bg-fall" />
        <Tabs />
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <main>{children}</main>
          <footer className="mt-16 border-t-4 border-blue pt-4 text-sm text-muted">
            <p>
              <a href={REPO_URL} className="font-semibold text-blue underline">
                Code on GitHub
              </a>
            </p>
            <p className="mt-2">
              This is an unofficial site. It is not affiliated with or endorsed by the NHL.
            </p>
          </footer>
        </div>
      </body>
    </html>
  );
}
