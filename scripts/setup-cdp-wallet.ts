/**
 * Setup script for creating and funding a CDP wallet
 * Run this once and add the account address to your .env file
 *
 * Usage: npx tsx scripts/setup-cdp-wallet.ts
 */

import { CdpClient } from "@coinbase/cdp-sdk";

async function main() {
  console.log("🚀 Creating CDP Server Wallet...\n");

  const cdp = new CdpClient();

  // Create a new EVM account
  const account = await cdp.evm.createAccount();
  console.log("✅ Account created successfully!");
  console.log("📍 Address:", account.address);
  console.log();

  // Fund the account with testnet tokens (only for testnet)
  const network = process.env.NETWORK || "base-sepolia";

  if (network !== "base") {
    console.log("💰 Funding account from faucet (testnet only)...\n");

    try {
      // Request USDC for payments
      const usdcFaucet = await cdp.evm.requestFaucet({
        address: account.address,
        network: "base-sepolia",
        token: "usdc",
      });
      console.log(
        "✅ USDC requested:",
        `https://sepolia.basescan.org/tx/${usdcFaucet.transactionHash}`,
      );
      console.log();
    } catch (error) {
      console.error("❌ Error requesting from faucet:", error);
      console.log(
        "Note: You may need to fund the account manually if faucet is unavailable",
      );
      console.log();
    }
  } else {
    console.log(
      "⚠️  Mainnet detected - please fund the account manually with ETH and USDC",
    );
    console.log();
  }

  console.log("📝 Next steps:");
  console.log("1. Add this to your .env file:");
  console.log(`   CDP_BUYER_WALLET_ADDRESS=${account.address}`);
  console.log();
  console.log(
    "2. Wait 20-30 seconds for faucet transactions to confirm (testnet only)",
  );
  console.log();
  console.log(
    "3. Check your balance at: https://sepolia.basescan.org/address/" +
      account.address,
  );
  console.log();
  console.log("4. Start your application with: npm run dev");
  console.log();
}

main()
  .then(() => {
    console.log("✅ Setup complete!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Setup failed:", error);
    process.exit(1);
  });
