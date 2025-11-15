/**
 * Agent 1 (Payer) - Orchestrates the modify → commit → pay → commit flow
 * Uses CDP Server Wallets for automatic payment processing
 */

import { requestWithPayment } from "./buyer-client";

const API_BASE_URL =
	typeof window !== "undefined"
		? window.location.origin
		: process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3000";

export interface ModifyRequest {
	repoUrl: string;
	githubPat: string;
	prompt: string;
}

export interface ModifyResponse {
	jobId: string;
}

export interface CommitResponse {
	success: boolean;
	message?: string;
	error?: string;
}

/**
 * Call Agent 2's modify endpoint
 */
export async function callModifyAPI(
	request: ModifyRequest,
): Promise<ModifyResponse> {
	const response = await fetch(`${API_BASE_URL}/api/modify`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify(request),
	});

	if (!response.ok) {
		const error = await response
			.json()
			.catch(() => ({ error: "Unknown error" }));
		throw new Error(error.error || `Modify API failed: ${response.status}`);
	}

	return response.json();
}

/**
 * Call Agent 2's commit endpoint
 * Handles 402 payment required automatically with CDP wallet
 */
export async function callCommitAPI(jobId: string): Promise<CommitResponse> {
	const response = await requestWithPayment(`${API_BASE_URL}/api/commit`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify({ jobId }),
	});

	if (!response.ok) {
		const error = await response
			.json()
			.catch(() => ({ error: "Unknown error" }));
		throw new Error(error.error || `Commit API failed: ${response.status}`);
	}

	return response.json();
}

/**
 * Complete workflow: modify → commit (with payment)
 */
export async function executeModifyWorkflow(
	repoUrl: string,
	githubPat: string,
	prompt: string,
): Promise<{
	jobId: string;
	commitResult: CommitResponse;
}> {
	console.log("Starting modify workflow...");
	console.log("Repo:", repoUrl);
	console.log("Prompt:", prompt);

	// Step 1: Call modify endpoint
	const modifyResult = await callModifyAPI({ repoUrl, githubPat, prompt });
	console.log("Modify job created:", modifyResult.jobId);

	// Step 2: Call commit endpoint (will handle payment automatically with CDP wallet)
	const commitResult = await callCommitAPI(modifyResult.jobId);
	console.log("Commit result:", commitResult);

	return {
		jobId: modifyResult.jobId,
		commitResult,
	};
}
