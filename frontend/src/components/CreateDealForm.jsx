import { useEffect, useState } from "react";
import { parseEther, isAddress } from "viem";
import { useWaitForTransactionReceipt, useWriteContract } from "wagmi";
import { ESCROW_ABI, ESCROW_ADDRESS } from "../config/contract";

const DURATIONS = [
  { label: "24 hours", seconds: 24 * 60 * 60 },
  { label: "3 days", seconds: 3 * 24 * 60 * 60 },
  { label: "7 days", seconds: 7 * 24 * 60 * 60 },
  { label: "14 days", seconds: 14 * 24 * 60 * 60 },
];

export function CreateDealForm({ onCreated }) {
  const [seller, setSeller] = useState("");
  const [amount, setAmount] = useState("");
  const [duration, setDuration] = useState(DURATIONS[1].seconds);
  const [formError, setFormError] = useState(null);

  const { writeContract, data: hash, isPending, error: writeError, reset } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  useEffect(() => {
    if (isSuccess) {
      setSeller("");
      setAmount("");
      onCreated?.();
    }
  }, [isSuccess, onCreated]);

  function submit(e) {
    e.preventDefault();
    setFormError(null);

    if (!isAddress(seller)) {
      setFormError("Enter a valid seller address.");
      return;
    }
    let value;
    try {
      value = parseEther(amount || "0");
    } catch {
      setFormError("Enter a valid amount.");
      return;
    }
    if (value <= 0n) {
      setFormError("Amount must be greater than zero.");
      return;
    }

    writeContract({
      address: ESCROW_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "createDeal",
      args: [seller, BigInt(duration)],
      value,
    });
  }

  const busy = isPending || isConfirming;

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label className="block font-mono text-xs uppercase tracking-wider text-muted mb-2">
          Seller address
        </label>
        <input
          type="text"
          placeholder="0x..."
          value={seller}
          onChange={(e) => setSeller(e.target.value.trim())}
          disabled={busy}
          className="w-full rounded-lg border border-line bg-surface px-4 py-3 font-mono text-sm text-paper placeholder:text-muted/60 focus:border-brass"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block font-mono text-xs uppercase tracking-wider text-muted mb-2">
            Amount (ETH)
          </label>
          <input
            type="text"
            inputMode="decimal"
            placeholder="0.10"
            value={amount}
            onChange={(e) => setAmount(e.target.value.trim())}
            disabled={busy}
            className="w-full rounded-lg border border-line bg-surface px-4 py-3 font-mono text-sm text-paper placeholder:text-muted/60 focus:border-brass"
          />
        </div>
        <div>
          <label className="block font-mono text-xs uppercase tracking-wider text-muted mb-2">
            Deadline
          </label>
          <select
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            disabled={busy}
            className="w-full rounded-lg border border-line bg-surface px-4 py-3 font-mono text-sm text-paper focus:border-brass"
          >
            {DURATIONS.map((d) => (
              <option key={d.seconds} value={d.seconds}>
                {d.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {(formError || writeError) && (
        <p className="rounded-lg border border-rust/40 bg-rust/10 px-4 py-3 text-sm text-rust">
          {formError || writeError.shortMessage || writeError.message}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-lg bg-brass px-4 py-3 font-body text-sm font-semibold text-ink transition hover:bg-brass/90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? "Confirm in wallet…" : isConfirming ? "Locking funds…" : "Lock funds & create deal"}
      </button>
    </form>
  );
}
