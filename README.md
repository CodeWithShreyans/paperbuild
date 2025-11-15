# Paperbuild - Pay-per-use AI Agent

A pay-per-use version of Paperbuild that uses Coinbase x402 payment protocol to monetize AI-powered repository modifications.

## Architecture

The system consists of two agents:

- **Agent 2 (Payee/Seller)**: Provides the modification service, protected by x402 payment middleware
- **Agent 1 (Payer/Buyer)**: Consumes the service, handles payment automatically

## Setup

### 1. Install Dependencies

```bash
npm install
# or
bun install
```

### 2. Environment Variables

Create a `.env.local` file:

```env
# Anthropic API Key for Claude agent
ANTHROPIC_API_KEY=your_anthropic_api_key

# Coinbase CDP Server Wallet credentials
CDP_API_KEY_ID=your_cdp_api_key_id
CDP_API_KEY_SECRET=your_cdp_api_key_secret
CDP_WALLET_SECRET=your_cdp_wallet_secret

# Coinbase x402 Configuration (for receiving payments)
RESOURCE_WALLET_ADDRESS=0xYourWalletAddress
NETWORK=base-sepolia  # Use 'base' for mainnet

# CDP Buyer Wallet (created in step 3)
# CDP_BUYER_WALLET_ADDRESS=0xBuyerWalletAddress
```

### 3. Create and Fund CDP Buyer Wallet

Run the setup script to create a CDP wallet and fund it (testnet only):

```bash
npm run setup:wallet
```

This will:
- Create a new CDP Server Wallet account
- Request testnet ETH and USDC from faucets (base-sepolia only)
- Output the wallet address to add to your `.env` file

Copy the wallet address and add it to your `.env.local`:

```env
CDP_BUYER_WALLET_ADDRESS=0xYourGeneratedAddress
```

**For mainnet**: You'll need to manually fund the wallet with ETH (for gas) and USDC (for payments).

### 4. Run Development Server

```bash
npm run dev
# or
bun dev
```

## How It Works

### Flow

1. **Modify Request**: Agent 1 calls `/api/modify` with repo URL and prompt
   - Claude agent runs in Vercel Sandbox
   - Changes are staged but not pushed
   - Returns sandbox ID as job ID

2. **Payment Required**: Agent 1 calls `/api/commit` with job ID
   - x402 middleware intercepts and returns 402 Payment Required
   - Includes payment options in response

3. **Payment Processing**: Server processes payment automatically
   - Uses persistent CDP Server Wallet to sign and send USDC transfer
   - Transaction sent to seller's address
   - Generates payment receipt with transaction hash

4. **Commit**: Agent 1 retries `/api/commit` with payment receipt
   - x402 middleware verifies payment on-chain
   - Git push executes
   - Sandbox cleanup

### Key Files

- `middleware.ts` - x402 payment middleware configuration
- `app/api/modify/route.ts` - Creates sandbox and runs Claude agent
- `app/api/modify/service.ts` - Claude agent service logic
- `app/api/commit/route.ts` - Commits changes after payment verification
- `app/lib/buyer-client.ts` - Handles 402 responses and payment processing
- `app/lib/payer-agent.ts` - Agent 1 orchestration logic
- `app/lib/jobs.ts` - Minimal state storage for job metadata

## Payment Configuration

The `/api/commit` endpoint is protected by x402 middleware:

- **Price**: $0.01 per commit
- **Network**: Base Sepolia (testnet) or Base (mainnet)
- **Payment Method**: Onchain stablecoin payment

### For Testing

Use `base-sepolia` network for testing without real funds.

### For Production

1. Set `NETWORK=base` in environment variables
2. Update wallet address to production wallet
3. Ensure sufficient liquidity for receiving payments

## Demo UI

The demo page at `/` provides a simple interface to:

1. **Enter Repository Details**: Input repository URL and GitHub Personal Access Token
2. **Enter Modification Prompt**: Describe the changes you want to make
3. **Submit**: Click to start the modification process
4. **Automatic Payment**: Server handles payment via CDP wallet
5. **Track Progress**: Real-time status updates throughout the flow

### Requirements for Users

- **GitHub Personal Access Token**: Create one at [GitHub Settings](https://github.com/settings/tokens) with `repo` scope
- **No crypto wallet needed**: Payments happen automatically server-side
- **No gas fees for users**: Server wallet pays all transaction costs

### Benefits for Users

- **Works with private repos**: Use your GitHub PAT to access private repositories
- **No manual transactions**: Payments happen automatically server-side
- **Simple UX**: Just enter repo details and prompt, then click and wait
- **Secure**: PAT is only used temporarily and not persisted

### Setup for Server Admin

- One-time wallet creation via `npm run setup:wallet`
- Wallet funded once on testnet via faucets
- Wallet address stored in environment variables
- Reused for all transactions

## Public and Private Repositories

This version works with both **public and private repositories** using GitHub Personal Access Tokens (PAT). Users provide their GitHub PAT in the form, which is used for:
- Cloning the repository (public or private)
- Pushing changes back to the repository

The PAT is only stored temporarily during the modification process and is not persisted.

## Technical Stack

- **Frontend**: Next.js 16 with App Router, React 19, Tailwind CSS
- **Server Wallet**: @coinbase/cdp-sdk for automated wallet management
- **Payment**: x402-next (seller), CDP Server Wallet (buyer)
- **AI Agent**: Claude Code via @anthropic-ai/claude-code
- **Sandbox**: Vercel Sandbox for isolated git operations
- **Blockchain**: Base (mainnet) or Base Sepolia (testnet)
- **Token**: USDC (native on Base)
- **Transaction Signing**: viem for EVM transaction handling

## Learn More

- [Coinbase CDP Server Wallets](https://docs.cdp.coinbase.com/server-wallets/v2/introduction/quickstart)
- [Coinbase x402 Documentation](https://docs.cdp.coinbase.com/x402)
- [Vercel Sandbox Documentation](https://vercel.com/docs/sandbox)
- [Claude Code Documentation](https://github.com/anthropics/claude-code)
- [viem Documentation](https://viem.sh)
# paperbuild
