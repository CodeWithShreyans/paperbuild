/**
 * Commit endpoint that uses wrapFetchWithPayment
 * For manual step-by-step demonstration
 */

import { wrapFetchWithPayment, decodeXPaymentResponse } from "x402-fetch";
import { createCdpSigner } from "@/lib/cdp-signer";
import { z } from "zod";
import type { NextRequest } from "next/server";

const commitRequestSchema = z.object({
  jobId: z.string().min(1),
});

const API_BASE_URL =
  process.env.NODE_ENV === "production"
    ? "https://paperbuild.vercel.app"
    : "http://localhost:3000";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = commitRequestSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json({ error: parsed.error.message }, { status: 400 });
    }

    const { jobId } = parsed.data;

    console.log("🔄 Using wrapFetchWithPayment for commit...");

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
    let paymentDetails = null;
    if (paymentResponseHeader) {
      paymentDetails = decodeXPaymentResponse(paymentResponseHeader);
      console.log("💳 Payment response:", paymentDetails);
    }

    return Response.json({
      success: true,
      commitResult: result,
      paymentDetails,
      message: "Payment processed and changes committed successfully",
    });
  } catch (error) {
    console.error("❌ Error in commit-with-payment:", error);
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to commit with payment",
      },
      { status: 500 },
    );
  }
}
