"use client";

import { useState } from "react";
import { executeModifyWorkflow } from "../lib/payer-agent";

type Status =
  | "idle"
  | "modifying"
  | "payment-required"
  | "paying"
  | "committing"
  | "success"
  | "error";

export default function ModifyForm() {
  const [repoUrl, setRepoUrl] = useState("");
  const [githubPat, setGithubPat] = useState("");
  const [prompt, setPrompt] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [jobId, setJobId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setStatus("modifying");
    setError(null);
    setJobId(null);

    try {
      const result = await executeModifyWorkflow(repoUrl, githubPat, prompt);

      setJobId(result.jobId);

      if (result.commitResult.success) {
        setStatus("success");
      } else {
        setStatus("error");
        setError(result.commitResult.error || "Unknown error");
      }
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Unknown error occurred");
    }
  };

  const isProcessing =
    status === "modifying" || status === "paying" || status === "committing";

  return (
    <div className="w-full max-w-2xl space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold text-black dark:text-zinc-50">
          Pay-per-use AI Agent
        </h1>
        <p className="text-lg text-zinc-600 dark:text-zinc-400">
          Modify GitHub repositories (public or private) with AI. Automatic
          payment via CDP Server Wallets.
        </p>
      </div>

      <div className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="repoUrl"
              className="block text-sm font-medium text-black dark:text-zinc-50"
            >
              Repository URL
            </label>
            <input
              id="repoUrl"
              type="url"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/username/repo.git"
              required
              disabled={isProcessing}
              className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2 text-black placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500 disabled:opacity-50"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="githubPat"
              className="block text-sm font-medium text-black dark:text-zinc-50"
            >
              GitHub Personal Access Token
            </label>
            <input
              id="githubPat"
              type="password"
              value={githubPat}
              onChange={(e) => setGithubPat(e.target.value)}
              placeholder="github_pat_xxxxxxxxxxxx"
              required
              disabled={isProcessing}
              className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2 text-black placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500 disabled:opacity-50"
            />
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Required for cloning and pushing to repositories. Create one at{" "}
              <a
                href="https://github.com/settings/tokens"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-zinc-700 dark:hover:text-zinc-300"
              >
                GitHub Settings
              </a>{" "}
              with repo scope.
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="prompt"
              className="block text-sm font-medium text-black dark:text-zinc-50"
            >
              Modification Prompt
            </label>
            <textarea
              id="prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the changes you want to make..."
              required
              rows={6}
              disabled={isProcessing}
              className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2 text-black placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500 disabled:opacity-50"
            />
          </div>

          <button
            type="submit"
            disabled={isProcessing}
            className="w-full rounded-lg bg-black px-6 py-3 font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-50 dark:text-black dark:hover:bg-zinc-200"
          >
            {status === "idle" && "Modify Repository ($0.01)"}
            {status === "modifying" && "Processing Modification..."}
            {status === "payment-required" && "Payment Required..."}
            {status === "paying" && "Processing Payment..."}
            {status === "committing" && "Committing Changes..."}
            {status === "success" && "Modify Another Repository"}
            {status === "error" && "Try Again"}
          </button>
        </form>
      </div>

      {status !== "idle" && (
        <div className="space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-sm font-medium text-black dark:text-zinc-50">
            Status:
          </div>
          <div className="space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            {status === "modifying" && (
              <div>Running Claude agent in sandbox...</div>
            )}
            {status === "payment-required" && (
              <div>Payment required: $0.01</div>
            )}
            {status === "paying" && (
              <div>Processing payment via CDP wallet...</div>
            )}
            {status === "committing" && (
              <div>Committing changes to repository...</div>
            )}
            {status === "success" && (
              <div className="text-green-600 dark:text-green-400">
                ✓ Changes committed successfully!
              </div>
            )}
            {status === "error" && (
              <div className="text-red-600 dark:text-red-400">
                ✗ Error: {error}
              </div>
            )}
            {jobId && (
              <div className="mt-2 text-xs text-zinc-500 dark:text-zinc-500">
                Job ID: {jobId}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-900/20">
        <p className="text-sm text-blue-800 dark:text-blue-200">
          <strong>No wallet connection needed!</strong> Payments are handled
          automatically using a CDP Server Wallet configured by the server
          admin.
        </p>
      </div>
    </div>
  );
}
