"use client";

import { useStore } from "@/lib/store";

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
        <h2 className="font-semibold">On your phone</h2>
        <p className="text-sm text-muted">
          Open atheendre130505.github.io/daily and bookmark it. There&apos;s no sign-in, and changes sync live. Anyone who opens that address can
          see and change everything here.
        </p>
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
