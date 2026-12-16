"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { StoreProvider, useStore } from "@/lib/store";
import { supabaseConfigured } from "@/lib/supabase/client";
import { PanelButton, UIProvider, useUI } from "@/lib/ui";
import { UndoButton, UndoToast } from "./UndoBar";
import { Icon } from "./Icon";

const NAV = [
  { href: "/habits", label: "Habits", icon: "habits" },
  { href: "/notes", label: "Notes", icon: "notes" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // forget sign-ins saved by older versions
    try {
      localStorage.removeItem("daily-auth");
    } catch {}
    // plain web page: remove any old offline cache so a reload always shows the latest version
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
      if ("caches" in window) caches.keys().then((ks) => ks.forEach((k) => caches.delete(k))).catch(() => {});
    }
  }, []);

  if (!supabaseConfigured) return <div className="p-8 text-muted">Daily isn&apos;t connected to its database (missing Supabase settings).</div>;
  return (
    <StoreProvider>
      <UIProvider>
        <Frame>{children}</Frame>
      </UIProvider>
    </StoreProvider>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { error, ready } = useStore();
  const { navOpen, setNavOpen } = useUI();
  return (
    <div className="min-h-dvh md:flex">
      {!navOpen && (
        <PanelButton onClick={() => setNavOpen(true)} title="Show menu (Ctrl+\ for focus mode)" className="fixed bottom-3 left-3 z-40 bg-panel border border-line">
          ☰
        </PanelButton>
      )}
      <aside className={`${navOpen ? "md:flex" : ""} hidden w-56 shrink-0 flex-col gap-1 border-r border-line bg-panel p-3 sticky top-0 h-dvh`}>
        <div className="flex items-center px-2 py-3">
          <span className="text-lg font-semibold flex-1">Daily</span>
          <PanelButton onClick={() => setNavOpen(false)} title="Hide menu (Ctrl+\ hides everything)">«</PanelButton>
        </div>
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm ${
              path.startsWith(n.href) ? "bg-panel-2 text-text" : "text-muted hover:bg-panel-2"
            }`}
          >
            <span className="w-5 grid place-items-center"><Icon name={n.icon} /></span>
            {n.label}
          </Link>
        ))}
        <div className="mt-auto space-y-1">
          <UndoButton />
          <Link href="/settings" className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted hover:bg-panel-2 ${path === "/settings" ? "bg-panel-2" : ""}`}>
            <span className="w-5 grid place-items-center"><Icon name="settings" /></span>Settings
          </Link>
        </div>
      </aside>

      <main className="flex-1 min-w-0 pb-24 md:pb-0">
        {error && <div className="bg-panel-2 border-b border-line text-sm px-4 py-2">{error}</div>}
        {ready ? children : <div className="p-8 text-muted">Loading…</div>}
      </main>
      <UndoToast />

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-2 border-t border-line bg-panel pb-[env(safe-area-inset-bottom)]">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${path.startsWith(n.href) ? "text-text" : "text-muted"}`}>
            <Icon name={n.icon} size={20} />
            {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
