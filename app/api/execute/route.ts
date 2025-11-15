/**
 * Agent 1 (Payer) - Server-side endpoint
 * Orchestrates the full workflow: modify → commit → pay → commit
 * Uses x402-fetch for automatic payment handling
 */

import { wrapFetchWithPayment, decodeXPaymentResponse } from "x402-fetch";
import { createCdpSigner } from "@/lib/cdp-signer";
import { z } from "zod";
import type { NextRequest } from "next/server";

const executeRequestSchema = z.object({
  repoUrl: z.string().url().min(1),
  githubPat: z.string().min(1),
  prompt: z.string().min(1),
});

const API_BASE_URL =
  process.env.NODE_ENV === "production"
    ? "https://paperbuild.vercel.app"
    : "http://localhost:3000";

/**
 * Main execution endpoint - handles the full workflow
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = executeRequestSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json({ error: parsed.error.message }, { status: 400 });
    }

    const { repoUrl, githubPat, prompt } = parsed.data;

    console.log("🚀 Starting Agent 1 workflow");

    // Step 1: Call Agent 2's modify endpoint
    console.log("📝 Calling modify endpoint...");
    const modifyResponse = await fetch(`${API_BASE_URL}/api/modify`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ repoUrl, githubPat, prompt }),
    });

    if (!modifyResponse.ok) {
      const error = await modifyResponse
        .json()
        .catch(() => ({ error: "Unknown error" }));
      return Response.json(
        { error: error.error || "Modify request failed" },
        { status: 500 },
      );
    }

    const { jobId } = await modifyResponse.json();
    console.log("✅ Modify job created:", jobId);

    // Step 2: Call Agent 2's commit endpoint with x402-fetch
    console.log("💰 Calling commit endpoint with x402 payment support...");

    // Create CDP signer for x402-fetch
    const cdpSigner = await createCdpSigner();

    // Wrap fetch with payment handling - automatically handles 402 and payment
    // @ts-expect-error - CDP signer compatible with x402-fetch
    const fetchWithPayment = wrapFetchWithPayment(fetch, cdpSigner);

    const commitResponse = await fetchWithPayment(
      `${API_BASE_URL}/api/commit`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ jobId }),
      },
    );

    if (!commitResponse.ok) {
      const error = await commitResponse
        .json()
        .catch(() => ({ error: "Unknown error" }));
      return Response.json(
        { error: error.error || "Commit failed" },
        { status: 500 },
      );
    }

    const result = await commitResponse.json();

    // Decode payment response if payment was made
    const paymentResponseHeader =
      commitResponse.headers.get("x-payment-response");
    if (paymentResponseHeader) {
      const paymentResponse = decodeXPaymentResponse(paymentResponseHeader);
      console.log("💳 Payment response:", paymentResponse);
    }

    console.log("✅ Changes committed successfully");

    return Response.json({
      success: true,
      jobId,
      message: result.message,
    });
  } catch (error) {
    console.error("❌ Error in execute endpoint:", error);
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to execute workflow",
      },
      { status: 500 },
    );
  }
}
