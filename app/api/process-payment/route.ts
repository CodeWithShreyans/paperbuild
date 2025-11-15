import { sendUsdcPayment, getBuyerWalletAddress } from "@/lib/cdp-wallet";
import { z } from "zod";
import type { NextRequest } from "next/server";

const paymentRequestSchema = z.object({
	toAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
	amount: z.string().min(1),
});

export async function POST(request: NextRequest) {
	try {
		const body = await request.json();
		const parsed = paymentRequestSchema.safeParse(body);

		if (!parsed.success) {
			return Response.json({ error: parsed.error.message }, { status: 400 });
		}

		const { toAddress, amount } = parsed.data;

		// Get the buyer wallet address from env
		const fromAddress = getBuyerWalletAddress();

		// Send USDC payment using CDP wallet
		const transactionHash = await sendUsdcPayment(toAddress, amount);

		return Response.json({
			success: true,
			transactionHash,
			fromAddress,
		});
	} catch (error) {
		console.error("Error processing payment:", error);
		return Response.json(
			{
				error:
					error instanceof Error
						? error.message
						: "Failed to process payment",
			},
			{ status: 500 },
		);
	}
}

