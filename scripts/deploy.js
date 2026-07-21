const hre = require("hardhat");

async function main() {
  const Escrow = await hre.ethers.getContractFactory("Escrow");
  const escrow = await Escrow.deploy();
  await escrow.waitForDeployment();

  const address = await escrow.getAddress();
  console.log("Escrow deployed to:", address);
  console.log("\nNext steps:");
  console.log(`1. Put this address in README.md and frontend/src/config/contract.js`);
  console.log(
    `2. Verify: npx hardhat verify --network baseSepolia ${address}`
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
