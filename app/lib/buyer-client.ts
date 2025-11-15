/**
 * Buyer client for handling Coinbase x402 payments
 * Uses CDP Server Wallets for automatic payment processing
 */

export interface PaymentOptions {
  amount: string;
  network: string;
  wallet: string;
  paymentOptions?: unknown;
}

export interface PaymentResult {
  receipt: string;
  transactionHash: string;
}

/**
 * Extract payment options from 402 response
 */
export function extractPaymentOptions(
  response: Response,
): PaymentOptions | null {
  if (response.status !== 402) {
    return null;
  }

  const paymentHeader = response.headers.get("X-Payment");
  if (!paymentHeader) {
    return null;
  }

  try {
    return JSON.parse(paymentHeader);
  } catch {
    return null;
  }
}

/**
 * Process payment using CDP Server Wallet
 * This is called server-side to automatically handle payment
 */
export async function processPaymentServerSide(
  paymentOptions: PaymentOptions,
): Promise<PaymentResult> {
  console.log("Processing x402 payment with CDP wallet:", paymentOptions);

  // Call server endpoint to process payment
  const response = await fetch("/api/process-payment", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      toAddress: paymentOptions.wallet,
      amount: paymentOptions.amount,
    }),
  });

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Unknown error" }));
    throw new Error(`Payment processing failed: ${error.error}`);
  }

  const result = await response.json();

  // Create payment receipt for x402 protocol
  const receipt = JSON.stringify({
    transactionHash: result.transactionHash,
    from: result.fromAddress,
    to: paymentOptions.wallet,
    amount: paymentOptions.amount,
    network: paymentOptions.network,
    timestamp: Date.now(),
    provider: "cdp-server-wallet",
  });

  return {
    receipt,
    transactionHash: result.transactionHash,
  };
}

/**
 * Make a request that handles 402 payment required responses
 * Automatically pays using CDP Server Wallet and retries
 */
export async function requestWithPayment(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  const response = await fetch(url, options);

  if (response.status === 402) {
    const responseBody = await response.json();
    const paymentOptions = responseBody.paymentOptions || responseBody;

    if (!paymentOptions) {
      throw new Error("Payment required but payment options not found");
    }

    console.log("Payment required, processing payment...");
    const paymentResult = await processPaymentServerSide(paymentOptions);
    console.log("Payment processed, retrying request...");

    // Retry request with payment receipt in X-PAYMENT header
    const retryOptions: RequestInit = {
      ...options,
      headers: {
        ...options.headers,
        "X-PAYMENT": paymentResult.receipt,
      },
    };

    return fetch(url, retryOptions);
  }

  return response;
}
