import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { baseSepolia } from "wagmi/chains";
import { http } from "viem";

const alchemyKey = import.meta.env.VITE_ALCHEMY_API_KEY;
const walletConnectProjectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID;

if (!alchemyKey) {
  // eslint-disable-next-line no-console
  console.warn("VITE_ALCHEMY_API_KEY is not set — RPC calls will fail. Check your .env file.");
}
if (!walletConnectProjectId) {
  // eslint-disable-next-line no-console
  console.warn("VITE_WALLETCONNECT_PROJECT_ID is not set — wallet connection may fail. Check your .env file.");
}

export const config = getDefaultConfig({
  appName: "Onchain Escrow",
  projectId: walletConnectProjectId || "MISSING_PROJECT_ID",
  chains: [baseSepolia],
  transports: {
    [baseSepolia.id]: http(
      alchemyKey ? `https://base-sepolia.g.alchemy.com/v2/${alchemyKey}` : undefined
    ),
  },
  ssr: false,
});
