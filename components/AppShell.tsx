"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { StoreProvider, useStore } from "@/lib/store";
import { DeadLinkError, linkKey, migrateCookieSession, openWithLink, signInWithPassword, supabaseBrowser, supabaseConfigured } from "@/lib/supabase/client";
import { PanelButton, UIProvider, useUI } from "@/lib/ui";
import { UndoButton, UndoToast } from "./UndoBar";
import { Icon } from "./Icon";

const NAV = [
  { href: "/habits", label: "Habits", icon: "habits" },
  { href: "/notes", label: "Notes", icon: "notes" },
];

/** A private link (/open) shows the Habits page. */
const isActive = (path: string, href: string) => path.startsWith(href) || (href === "/habits" && path.startsWith("/open"));

export function AppShell({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<"loading" | "in" | "out" | "retry">("loading");

  useEffect(() => {
    if (!supabaseConfigured) return;
    const sb = supabaseBrowser();
    // ask the browser not to clear Daily's saved sign-in when the device runs low on space
    navigator.storage?.persist?.().catch(() => {});
    (async () => {
      // carry over an older cookie sign-in first, so this device stays signed in
      await migrateCookieSession();
      const { data } = await sb.auth.getSession();
      if (data.session) return setAuth("in");
      // opened from a private link: no sign-in needed, even if the browser wiped everything
      const key = linkKey();
      if (!key) return setAuth("out");
      try {
        await openWithLink(key);
        setAuth("in");
      } catch (e) {
        setAuth(e instanceof DeadLinkError ? "out" : "retry");
      }
    })().catch(() => setAuth("retry"));
    const { data } = sb.auth.onAuthStateChange((e, s) => {
      if (e !== "INITIAL_SESSION") setAuth(s ? "in" : "out");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    // plain web page: remove any old offline cache so a reload always shows the latest version
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
      if ("caches" in window) caches.keys().then((ks) => ks.forEach((k) => caches.delete(k))).catch(() => {});
    }
  }, []);

  if (!supabaseConfigured) return <div className="p-8 text-muted">Daily isn&apos;t connected to its database (missing Supabase settings).</div>;
  if (auth === "loading") return <div className="p-8 text-muted">Loading…</div>;
  if (auth === "out") return <NeedsLink />;
  if (auth === "retry")
    return (
      <div className="p-8 space-y-3">
        <p className="text-muted">Couldn&apos;t connect. Check your internet.</p>
        <button className="btn btn-primary" onClick={() => window.location.reload()}>Try again</button>
      </div>
    );

  return (
    <StoreProvider>
      <UIProvider>
        <Frame>{children}</Frame>
      </UIProvider>
    </StoreProvider>
  );
}

/** There's no sign-in: Daily opens from a private link. Email + password is only a way back in if the link is lost. */
function NeedsLink() {
  const [email, setEmail] = useState("");
  const [password, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const recover = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await signInWithPassword(email, password);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh grid place-items-center p-6">
      <div className="max-w-sm w-full space-y-4 text-center">
        <h1 className="text-3xl font-bold">Daily</h1>
        <p className="text-muted">Open Daily from your private link. You can make one on a device where Daily is already open: Settings, then Make private link.</p>
        <details className="text-sm">
          <summary className="cursor-pointer text-muted">Lost your link?</summary>
          <form className="space-y-3 mt-3" onSubmit={recover}>
            <input className="input" type="email" autoComplete="email" aria-label="Email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input className="input" type="password" autoComplete="current-password" aria-label="Password" placeholder="Password" value={password} onChange={(e) => setPw(e.target.value)} />
            <button className="btn w-full justify-center" disabled={busy || !email || !password}>{busy ? "Opening…" : "Open Daily"}</button>
            {msg && <p>{msg}</p>}
          </form>
        </details>
      </div>
    </div>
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
              isActive(path, n.href) ? "bg-panel-2 text-text" : "text-muted hover:bg-panel-2"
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
          <Link key={n.href} href={n.href} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${isActive(path, n.href) ? "text-text" : "text-muted"}`}>
            <Icon name={n.icon} size={20} />
            {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
