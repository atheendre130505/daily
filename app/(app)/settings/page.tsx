"use client";

import { useStore } from "@/lib/store";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { createPrivateLink, turnOffPrivateLinks } from "@/lib/supabase/client";

/** A private link that opens Daily with no sign-in, shown as a QR code to scan with the phone. */
function PhoneLink() {
  const [link, setLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg((e as Error)?.message ?? String(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-3 text-sm">
      <p className="text-muted">
        Make a private link, open it on your phone, then bookmark it or use the browser menu, Add to Home screen. It always opens straight to
        your habits. Anyone with the link can see and change everything in Daily, so don&apos;t share it.
      </p>
      {link && (
        <div className="space-y-3">
          <div className="bg-white p-4 w-fit rounded-md">
            <QRCodeSVG value={link} size={208} />
          </div>
          <p>Scan this with your phone&apos;s camera. It&apos;s only shown once; you can always make another.</p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary" disabled={busy} onClick={() => run(async () => setLink(await createPrivateLink()))}>
          {link ? "Make another link" : "Make private link"}
        </button>
        {link && (
          <button className="btn" onClick={() => run(async () => (await navigator.clipboard.writeText(link), setMsg("Link copied.")))}>Copy link</button>
        )}
        <button
          className="btn"
          disabled={busy}
          onClick={() => {
            if (confirm("Turn off all private links and sign out every other device?"))
              run(async () => (await turnOffPrivateLinks(), setLink(null), setMsg("All private links are off.")));
          }}
        >
          Turn off all links
        </button>
      </div>
      {msg && <p>{msg}</p>}
    </div>
  );
}

export default function SettingsPage() {
  const { items, pages, completions } = useStore();

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), items, completions, pages }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `daily-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  return (
    <div className="p-4 md:p-10 max-w-2xl space-y-8">
      <h1 className="text-3xl font-bold">Settings</h1>

      <section className="space-y-2">
        <h2 className="font-semibold">Open on your phone</h2>
        <PhoneLink />
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">Backup</h2>
        <p className="text-sm text-muted">
          {items.length} items, {completions.length} ticks, {pages.length} pages.
        </p>
        <button className="btn" onClick={exportJson}>Download JSON backup</button>
      </section>
    </div>
  );
}
