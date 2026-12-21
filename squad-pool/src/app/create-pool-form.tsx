"use client";

import { useState, useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};
import { useRouter } from "next/navigation";

function tonightAt2359() {
  const d = new Date();
  d.setHours(23, 59, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function CreatePoolForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The default time depends on the visitor's clock, so only render it in the browser.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    const res = await fetch("/api/pools", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        organizer_name: f.get("organizer_name"),
        occasion: f.get("occasion"),
        honoree: f.get("honoree"),
        event_at: new Date(String(f.get("event_at"))).toISOString(),
        per_person: Number(f.get("per_person")),
        expected_members: Number(f.get("expected_members")),
        city: f.get("city"),
        brief: f.get("brief"),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Couldn't create the pool.");
      setBusy(false);
      return;
    }
    router.push(`/p/${data.slug}`);
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="occasion">Occasion</label>
          <select id="occasion" name="occasion" className="field" defaultValue="birthday">
            <option value="birthday">🎂 Birthday</option>
            <option value="farewell">👋 Farewell</option>
            <option value="fest">🎉 Fest night</option>
            <option value="treat">🍕 Treat</option>
            <option value="other">✨ Other</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="honoree">Whose celebration?</label>
          <input id="honoree" name="honoree" className="field" required maxLength={40} placeholder="Rohan" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="event_at">When</label>
          {mounted ? (
            <input id="event_at" name="event_at" type="datetime-local" className="field" required defaultValue={tonightAt2359()} />
          ) : (
            <input id="event_at" className="field" disabled placeholder="Tonight 11:59 PM" />
          )}
        </div>
        <div>
          <label className="label" htmlFor="city">City</label>
          <input id="city" name="city" className="field" defaultValue="Dehradun" maxLength={40} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="expected_members">Friends joining</label>
          <input id="expected_members" name="expected_members" type="number" min={2} max={40} defaultValue={8} className="field" required />
        </div>
        <div>
          <label className="label" htmlFor="per_person">Each chips in (₹)</label>
          <input id="per_person" name="per_person" type="number" min={50} max={5000} step={10} defaultValue={200} className="field" required />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="brief">What would they love? (the AI reads this)</label>
        <textarea id="brief" name="brief" className="field" rows={3} maxLength={500}
          defaultValue="Midnight surprise in the hostel. He loves chocolate and pizza. Dinner out tomorrow with everyone." />
      </div>
      <div>
        <label className="label" htmlFor="organizer_name">Your name (organiser)</label>
        <input id="organizer_name" name="organizer_name" className="field" required maxLength={40} placeholder="Aaditya" />
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? "Creating…" : "Create pool & get link"}</button>
    </form>
  );
}
