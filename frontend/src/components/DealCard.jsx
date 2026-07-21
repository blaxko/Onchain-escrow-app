import { useEffect, useState } from "react";
import { formatEther } from "viem";
import { useAccount, useWaitForTransactionReceipt, useWriteContract } from "wagmi";
import { ESCROW_ABI, ESCROW_ADDRESS, DEAL_STATUS } from "../config/contract";

const EXPLORER_TX_BASE = "https://sepolia.basescan.org/tx";

const STATUS_STYLES = {
  Locked: { dot: "bg-brass", ring: "ring-brass/30", text: "text-brass" },
  Released: { dot: "bg-verdigris", ring: "ring-verdigris/30", text: "text-verdigris" },
  Reclaimed: { dot: "bg-rust", ring: "ring-rust/30", text: "text-rust" },
};

function shortAddr(addr) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function formatDeadline(deadline) {
  const date = new Date(Number(deadline) * 1000);
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function DealCard({ deal, onSettled }) {
  const { address } = useAccount();
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  useEffect(() => {
    const id = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (isSuccess) onSettled?.();
  }, [isSuccess, onSettled]);

  const statusName = DEAL_STATUS[deal.status];
  const style = STATUS_STYLES[statusName] ?? STATUS_STYLES.Locked;
  const isBuyer = address?.toLowerCase() === deal.buyer.toLowerCase();
  const isSeller = address?.toLowerCase() === deal.seller.toLowerCase();
  const deadlinePassed = now >= Number(deal.deadline);
  const busy = isPending || isConfirming;

  function callRelease() {
    writeContract({
      address: ESCROW_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "release",
      args: [deal.id],
    });
  }

  function callReclaim() {
    writeContract({
      address: ESCROW_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "reclaim",
      args: [deal.id],
    });
  }

  return (
    <div className="rounded-2xl border border-line bg-surface p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          {/* the seal: a stamped ring that fills when settled */}
          <span
            className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full ring-4 ${style.ring} bg-raised`}
            aria-hidden="true"
          >
            <span className={`h-3 w-3 rounded-full ${style.dot}`} />
          </span>
          <div>
            <p className="font-mono text-xs text-muted">DEAL #{deal.id.toString()}</p>
            <p className={`font-display text-lg font-medium ${style.text}`}>{statusName}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-mono text-xs text-muted">amount</p>
          <p className="font-mono text-lg text-paper">{formatEther(deal.amount)} ETH</p>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-y-3 gap-x-4 border-t border-line pt-4 font-mono text-xs">
        <dt className="text-muted">Buyer</dt>
        <dd className="text-right text-paper">
          {shortAddr(deal.buyer)} {isBuyer && <span className="text-brass">(you)</span>}
        </dd>
        <dt className="text-muted">Seller</dt>
        <dd className="text-right text-paper">
          {shortAddr(deal.seller)} {isSeller && <span className="text-brass">(you)</span>}
        </dd>
        <dt className="text-muted">Deadline</dt>
        <dd className="text-right text-paper">
          {formatDeadline(deal.deadline)}
          {statusName === "Locked" && !deadlinePassed && " (not yet reached)"}
          {statusName === "Locked" && deadlinePassed && <span className="text-rust"> (passed)</span>}
        </dd>
      </dl>

      {statusName === "Locked" && isBuyer && (
        <div className="mt-5 flex gap-3">
          <button
            onClick={callRelease}
            disabled={busy}
            className="flex-1 rounded-lg bg-verdigris px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-verdigris/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Processing…" : "Release to seller"}
          </button>
          <button
            onClick={callReclaim}
            disabled={busy || !deadlinePassed}
            title={!deadlinePassed ? "Available once the deadline passes" : undefined}
            className="flex-1 rounded-lg border border-rust/50 bg-transparent px-4 py-2.5 text-sm font-semibold text-rust transition hover:bg-rust/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? "Processing…" : "Reclaim funds"}
          </button>
        </div>
      )}

      {statusName === "Locked" && !isBuyer && (
        <p className="mt-5 font-mono text-xs text-muted">
          {isSeller
            ? "Waiting on the buyer to release or the deadline to pass."
            : "You are not a party to this deal."}
        </p>
      )}

      {error && (
        <p className="mt-4 rounded-lg border border-rust/40 bg-rust/10 px-3 py-2 font-mono text-xs text-rust">
          {error.shortMessage || error.message}
        </p>
      )}

      {hash && (
        <a
          href={`${EXPLORER_TX_BASE}/${hash}`}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-block font-mono text-xs text-brass underline underline-offset-2 hover:text-brass/80"
        >
          View transaction on Basescan ↗
        </a>
      )}
    </div>
  );
}
