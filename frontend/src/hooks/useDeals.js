import { useCallback, useEffect, useState } from "react";
import { useAccount, usePublicClient } from "wagmi";
import { ESCROW_ABI, ESCROW_ADDRESS, ESCROW_DEPLOY_BLOCK } from "../config/contract";

const dealCreatedEvent = ESCROW_ABI.find((e) => e.type === "event" && e.name === "DealCreated");

// Alchemy's free tier caps eth_getLogs at a 10-block range per call AND
// limits compute units per second, so we page through history in small
// windows AND pace each request out to avoid tripping the rate limit.
const BLOCK_WINDOW = 9n;
const REQUEST_DELAY_MS = 300;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getLogsInWindows(publicClient, { address, event, args, fromBlock, toBlock }) {
  let start = fromBlock;
  const allLogs = [];
  while (start <= toBlock) {
    const end = start + BLOCK_WINDOW < toBlock ? start + BLOCK_WINDOW : toBlock;
    const logs = await publicClient.getLogs({ address, event, args, fromBlock: start, toBlock: end });
    allLogs.push(...logs);
    start = end + 1n;
    if (start <= toBlock) await sleep(REQUEST_DELAY_MS);
  }
  return allLogs;
}

/// Finds every deal where the connected wallet is buyer or seller, then reads
/// each deal's current on-chain state so status is always live, never cached
/// or guessed from the log alone.
export function useDeals() {
  const { address } = useAccount();
  const publicClient = usePublicClient();
  const [deals, setDeals] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState(null);

  const refresh = useCallback(async () => {
    if (!address || !publicClient) {
      setDeals([]);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const latestBlock = await publicClient.getBlockNumber();

      setProgress("Scanning deals as buyer…");
      const asBuyer = await getLogsInWindows(publicClient, {
        address: ESCROW_ADDRESS,
        event: dealCreatedEvent,
        args: { buyer: address },
        fromBlock: ESCROW_DEPLOY_BLOCK,
        toBlock: latestBlock,
      });

      await sleep(REQUEST_DELAY_MS);

      setProgress("Scanning deals as seller…");
      const asSeller = await getLogsInWindows(publicClient, {
        address: ESCROW_ADDRESS,
        event: dealCreatedEvent,
        args: { seller: address },
        fromBlock: ESCROW_DEPLOY_BLOCK,
        toBlock: latestBlock,
      });

      const byId = new Map();
      for (const log of [...asBuyer, ...asSeller]) {
        byId.set(log.args.dealId.toString(), log.args.dealId);
      }

      const ids = [...byId.values()];

      setProgress(ids.length ? "Reading deal details…" : null);

      // Read deal details one at a time too, with pacing, for the same reason.
      const results = [];
      for (const dealId of ids) {
        const deal = await publicClient.readContract({
          address: ESCROW_ADDRESS,
          abi: ESCROW_ABI,
          functionName: "getDeal",
          args: [dealId],
        });
        results.push({ id: dealId, ...deal });
        if (ids.indexOf(dealId) < ids.length - 1) await sleep(REQUEST_DELAY_MS);
      }

      results.sort((a, b) => (a.id > b.id ? -1 : 1)); // newest first
      setDeals(results);
    } catch (err) {
      console.error(err);
      setError(err);
    } finally {
      setProgress(null);
      setIsLoading(false);
    }
  }, [address, publicClient]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { deals, isLoading, error, progress, refresh };
}