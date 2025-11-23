import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "TinyLink",
  description: "Simple URL shortener like bit.ly",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100">
        <div className="flex flex-col min-h-screen">
          <header className="border-b border-slate-800 px-4 py-3 flex items-center justify-between">
            <h1 className="font-semibold text-lg">TinyLink</h1>
            <nav className="flex gap-4 text-sm text-slate-300">
              <a href="/" className="hover:text-white">
                Dashboard
              </a>
              <a href="/healthz" className="hover:text-white">
                Health
              </a>
            </nav>
          </header>

          <main className="flex-1 px-4 py-6 max-w-5xl mx-auto w-full">
            {children}
          </main>

          <footer className="border-t border-slate-800 px-4 py-3 text-xs text-slate-500 text-center">
            TinyLink • URL Shortener
          </footer>
        </div>
      </body>
    </html>
  );
}
