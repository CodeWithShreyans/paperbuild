/**
 * CDP Signer adapter for x402-fetch
 * Converts CDP wallet account to a signer compatible with x402-fetch
 */

import { CdpClient } from "@coinbase/cdp-sdk";
import { toAccount } from "viem/accounts";
import { createWalletClient, http, type WalletClient } from "viem";
import { base, baseSepolia } from "viem/chains";

/**
 * Create a viem wallet client from CDP account
 * This is compatible with x402-fetch's Signer type
 */
export async function createCdpSigner(): Promise<WalletClient> {
  const buyerWalletAddress = process.env.CDP_BUYER_WALLET_ADDRESS;
  if (!buyerWalletAddress) {
    throw new Error(
      "CDP_BUYER_WALLET_ADDRESS not set. Run 'npm run setup:wallet' first.",
    );
  }

  const cdp = new CdpClient();
  const cdpAccount = await cdp.evm.getAccount({
    address: buyerWalletAddress as `0x${string}`,
  });

  // Convert CDP account to viem account
  const account = toAccount(cdpAccount);

  const isMainnet = process.env.NETWORK === "base";
  const chain = isMainnet ? base : baseSepolia;

  // Create wallet client with CDP account
  const walletClient = createWalletClient({
    account,
    chain,
    transport: http(),
  });

  return walletClient;
}
