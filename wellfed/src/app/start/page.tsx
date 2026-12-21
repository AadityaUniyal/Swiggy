import StartForm from "./start-form";

export const metadata = { title: "Set up WellFed" };

export default function StartPage() {
  return (
    <div className="mx-auto grid max-w-xl gap-6">
      <div>
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Set up your food allowance</h1>
        <p className="mt-2 text-muted">Takes a minute. Next, you&apos;ll get a link to send your parent on WhatsApp.</p>
      </div>
      <StartForm />
    </div>
  );
}
