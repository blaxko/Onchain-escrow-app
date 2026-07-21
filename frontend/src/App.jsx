import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";
import { CreateDealForm } from "./components/CreateDealForm";
import { DealList } from "./components/DealList";
import { useDeals } from "./hooks/useDeals";
import { ESCROW_ADDRESS } from "./config/contract";

const EXPLORER_ADDRESS_BASE = "https://sepolia.basescan.org/address";

export default function App() {
  const { isConnected } = useAccount();
  const { deals, isLoading, error, refresh } = useDeals();

  return (
    <div className="min-h-screen">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <div>
            <p className="font-display text-xl font-medium tracking-tight text-paper">Escrow</p>
            <p className="font-mono text-[11px] text-muted">the contract is the referee</p>
          </div>
          <ConnectButton showBalance={false} />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-12">
        {!isConnected ? (
          <div className="mx-auto max-w-md rounded-2xl border border-line bg-surface p-10 text-center">
            <p className="font-display text-2xl text-paper">Trade with a stranger, safely</p>
            <p className="mt-3 font-body text-sm text-muted">
              Connect a wallet to lock funds for a seller, or check on deals where you're the seller.
            </p>
          </div>
        ) : (
          <div className="space-y-12">
            <section>
              <h2 className="font-display text-lg font-medium text-paper mb-4">New deal</h2>
              <div className="max-w-lg rounded-2xl border border-line bg-surface p-6">
                <CreateDealForm onCreated={refresh} />
              </div>
            </section>

            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-lg font-medium text-paper">Your deals</h2>
                <button onClick={refresh} className="font-mono text-xs text-muted hover:text-brass">
                  refresh
                </button>
              </div>
              <DealList deals={deals} isLoading={isLoading} error={error} onSettled={refresh} />
            </section>
          </div>
        )}
      </main>

      <footer className="mx-auto max-w-5xl px-6 pb-10">
        <p className="font-mono text-[11px] text-muted">
          Contract:{" "}
          <a
            href={EXPLORER_ADDRESS_BASE + "/" + ESCROW_ADDRESS}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2 hover:text-brass"
          >
            {ESCROW_ADDRESS}
          </a>{" "}
          on Base Sepolia
        </p>
      </footer>
    </div>
  );
}
