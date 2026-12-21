import CreatePoolForm from "./create-pool-form";

const steps = [
  { n: "1", t: "Start a pool", d: "Tell us whose celebration it is, when, and how much each friend chips in." },
  { n: "2", t: "Friends chip in", d: "Share one link on WhatsApp. Everyone pays their share; nobody fronts the money." },
  { n: "3", t: "AI plans it", d: "An agent searches Swiggy Food, Instamart, Dineout and Scenes and builds a plan that fits the pool." },
  { n: "4", t: "One tap, all orders", d: "Cake 10 minutes early, food at midnight, a table tomorrow. Everyone sees live status." },
];

export default function Home() {
  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
      <section>
        <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">For college celebrations</span>
        <h1 className="mt-4 text-4xl font-extrabold leading-tight">
          Plan the midnight surprise.<br />
          <span className="text-brand">Split it before you spend it.</span>
        </h1>
        <p className="mt-4 text-lg text-muted">
          One friend usually orders the cake, the snacks and the decorations, pays for everything, then chases UPI payments for a
          week. Squad Pool collects the money first and lets an AI agent plan the whole celebration on Swiggy.
        </p>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {steps.map((s) => (
            <div key={s.n} className="card">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">{s.n}</div>
              <div className="mt-3 font-semibold">{s.t}</div>
              <div className="mt-1 text-sm text-muted">{s.d}</div>
            </div>
          ))}
        </div>
      </section>
      <section className="card h-fit">
        <h2 className="text-xl font-bold">Start a pool</h2>
        <p className="mb-4 text-sm text-muted">Takes 30 seconds. You&apos;ll get a link to share.</p>
        <CreatePoolForm />
      </section>
    </div>
  );
}
