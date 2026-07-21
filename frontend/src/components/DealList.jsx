import { DealCard } from "./DealCard";

export function DealList({ deals, isLoading, error, onSettled }) {
  if (isLoading && deals.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-10 text-center">
        <p className="font-mono text-sm text-muted">Reading the ledger…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rust/40 bg-rust/10 p-6 text-center">
        <p className="font-mono text-sm text-rust">
          Could not load deals: {error.shortMessage || error.message}
        </p>
      </div>
    );
  }

  if (deals.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-surface/40 p-10 text-center">
        <p className="font-display text-lg text-paper">No deals yet</p>
        <p className="mt-1 font-mono text-xs text-muted">
          Create one above, or ask a buyer to name this wallet as seller.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {deals.map((deal) => (
        <DealCard key={deal.id.toString()} deal={deal} onSettled={onSettled} />
      ))}
    </div>
  );
}
