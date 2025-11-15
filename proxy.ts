import { paymentMiddleware } from "x402-next";
import { facilitator } from "@coinbase/x402";

// Configure the payment middleware
export const proxy = paymentMiddleware(
  (process.env.RESOURCE_WALLET_ADDRESS as `0x${string}`) ||
    "0xYourWalletAddress", // your receiving wallet address
  {
    // Route configurations for protected endpoints
    "/api/commit": {
      price: "$0.01",
      network:
        (process.env.NETWORK as "base" | "base-sepolia") || "base-sepolia", // Use base for mainnet
      config: {
        description: "Commit AI-generated changes to repository",
        inputSchema: {
          // @ts-expect-error - x402-next schema types
          type: "object",
          properties: {
            jobId: {
              type: "string",
              description: "The sandbox/job ID from the modify endpoint",
            },
          },
          required: ["jobId"],
        },
        outputSchema: {
          type: "object",
          properties: {
            success: { type: "boolean" },
            message: { type: "string" },
          },
        },
      },
    },
    "/api/commit-locus": {
      price: "$0.01",
      network: "base", // Always use base mainnet
      config: {
        description:
          "Commit AI-generated changes to repository (Base mainnet only)",
        inputSchema: {
          // @ts-expect-error - x402-next schema types
          type: "object",
          properties: {
            jobId: {
              type: "string",
              description: "The sandbox/job ID from the modify endpoint",
            },
          },
          required: ["jobId"],
        },
        outputSchema: {
          type: "object",
          properties: {
            success: { type: "boolean" },
            message: { type: "string" },
          },
        },
      },
    },
  },
  {
    url:
      process.env.NETWORK === "base"
        ? facilitator.url // For mainnet, use Coinbase facilitator
        : "https://x402.org/facilitator", // For testnet
  },
);

// Configure which paths the middleware should run on
export const config = {
  matcher: ["/api/commit", "/api/commit-locus"],
};
