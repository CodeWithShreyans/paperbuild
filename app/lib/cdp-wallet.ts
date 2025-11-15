/**
 * Coinbase CDP Server Wallet integration
 * Uses a persistent wallet from environment variables
 */

import { CdpClient } from "@coinbase/cdp-sdk";

let cdpClientInstance: CdpClient | null = null;

/**
 * Get or create CDP client singleton
 */
function getCdpClient(): CdpClient {
  if (!cdpClientInstance) {
    cdpClientInstance = new CdpClient();
  }
  return cdpClientInstance;
}

/**
 * Get the buyer wallet address from environment variables
 */
export function getBuyerWalletAddress(): string {
  const address = process.env.CDP_BUYER_WALLET_ADDRESS;
  if (!address) {
    throw new Error(
      "CDP_BUYER_WALLET_ADDRESS not set. Run 'npm run setup:wallet' first.",
    );
  }
  return address;
}

/**
 * Send USDC payment using CDP wallet
 */
export async function sendUsdcPayment(
  toAddress: string,
  amountUsd: string,
): Promise<string> {
  const cdp = getCdpClient();
  const fromAddress = getBuyerWalletAddress();
  const isMainnet = process.env.NETWORK === "base";

  // USDC contract addresses
  const USDC_ADDRESSES = {
    mainnet: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    testnet: "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
  };

  const usdcAddress = isMainnet
    ? USDC_ADDRESSES.mainnet
    : USDC_ADDRESSES.testnet;

  // Parse amount (remove $ sign if present)
  const cleanAmount = amountUsd.replace("$", "");
  // USDC has 6 decimals
  const amountInSmallestUnit = (
    Number.parseFloat(cleanAmount) * 1e6
  ).toString();

  // ERC20 transfer function signature: transfer(address,uint256)
  const transferData = `0xa9059cbb${toAddress
    .slice(2)
    .padStart(64, "0")}${BigInt(amountInSmallestUnit)
    .toString(16)
    .padStart(64, "0")}`;

  console.log("Sending USDC payment...");
  console.log("From account:", fromAddress);
  console.log("To:", toAddress);
  console.log("Amount:", cleanAmount, "USDC");

  // Get account to use for signing
  const account = await cdp.evm.getOrCreateAccount({ name: fromAddress });

  // Sign transaction
  const signedTx = await account.signTransaction({
    to: usdcAddress as `0x${string}`,
    data: transferData as `0x${string}`,
    value: BigInt(0),
  });

  // Use viem to send the signed transaction
  const { createPublicClient, http } = await import("viem");
  const { base, baseSepolia } = await import("viem/chains");

  const chain = isMainnet ? base : baseSepolia;
  const publicClient = createPublicClient({
    chain,
    transport: http(),
  });

  const hash = await publicClient.sendRawTransaction({
    serializedTransaction: signedTx as `0x${string}`,
  });

  console.log(`USDC transfer sent: ${hash}`);
  return hash;
}
