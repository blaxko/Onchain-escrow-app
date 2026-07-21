// Fill this in after deploying with `npm run deploy:baseSepolia` from the
// project root, or via VITE_ESCROW_CONTRACT_ADDRESS in frontend/.env
export const ESCROW_ADDRESS =
  import.meta.env.VITE_ESCROW_CONTRACT_ADDRESS || "0x0000000000000000000000000000000000000000";

// Block the contract was deployed at, so we don't scan the whole chain
// for logs. Set via VITE_ESCROW_DEPLOY_BLOCK after deploying.
export const ESCROW_DEPLOY_BLOCK = BigInt(import.meta.env.VITE_ESCROW_DEPLOY_BLOCK || "0");

export const ESCROW_ABI = [
  {
    type: "function",
    name: "createDeal",
    stateMutability: "payable",
    inputs: [
      { name: "seller", type: "address" },
      { name: "secondsUntilDeadline", type: "uint256" },
    ],
    outputs: [{ name: "dealId", type: "uint256" }],
  },
  {
    type: "function",
    name: "release",
    stateMutability: "nonpayable",
    inputs: [{ name: "dealId", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "reclaim",
    stateMutability: "nonpayable",
    inputs: [{ name: "dealId", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "getDeal",
    stateMutability: "view",
    inputs: [{ name: "dealId", type: "uint256" }],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          { name: "buyer", type: "address" },
          { name: "seller", type: "address" },
          { name: "amount", type: "uint256" },
          { name: "deadline", type: "uint256" },
          { name: "status", type: "uint8" },
        ],
      },
    ],
  },
  {
    type: "function",
    name: "nextDealId",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "event",
    name: "DealCreated",
    inputs: [
      { name: "dealId", type: "uint256", indexed: true },
      { name: "buyer", type: "address", indexed: true },
      { name: "seller", type: "address", indexed: true },
      { name: "amount", type: "uint256", indexed: false },
      { name: "deadline", type: "uint256", indexed: false },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "DealReleased",
    inputs: [
      { name: "dealId", type: "uint256", indexed: true },
      { name: "buyer", type: "address", indexed: true },
      { name: "seller", type: "address", indexed: true },
      { name: "amount", type: "uint256", indexed: false },
    ],
    anonymous: false,
  },
  {
    type: "event",
    name: "DealReclaimed",
    inputs: [
      { name: "dealId", type: "uint256", indexed: true },
      { name: "buyer", type: "address", indexed: true },
      { name: "amount", type: "uint256", indexed: false },
    ],
    anonymous: false,
  },
  { type: "error", name: "InvalidSeller", inputs: [] },
  { type: "error", name: "InvalidAmount", inputs: [] },
  { type: "error", name: "InvalidDeadline", inputs: [] },
  { type: "error", name: "DealNotFound", inputs: [] },
  { type: "error", name: "NotBuyer", inputs: [] },
  { type: "error", name: "DealNotLocked", inputs: [] },
  { type: "error", name: "DeadlineNotPassed", inputs: [] },
  { type: "error", name: "TransferFailed", inputs: [] },
];

// Status enum mirrors the Solidity contract exactly
export const DEAL_STATUS = ["None", "Locked", "Released", "Reclaimed"];
