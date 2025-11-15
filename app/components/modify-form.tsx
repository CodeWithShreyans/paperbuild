"use client";

import { useState } from "react";

type Status = "idle" | "processing" | "success" | "error";

type StepStatus = "pending" | "processing" | "success" | "error";

interface StepResult {
  status: StepStatus;
  data?: unknown;
  error?: string;
}

export default function ModifyForm() {
  const [repoUrl, setRepoUrl] = useState("");
  const [githubPat, setGithubPat] = useState("");
  const [prompt, setPrompt] = useState("");
  const [mode, setMode] = useState<"auto" | "manual">("auto");

  // Auto mode state
  const [status, setStatus] = useState<Status>("idle");
  const [jobId, setJobId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Manual mode state
  const [step1, setStep1] = useState<StepResult>({ status: "pending" });
  const [step2, setStep2] = useState<StepResult>({ status: "pending" });
  const [step3, setStep3] = useState<StepResult>({ status: "pending" });
  const [manualJobId, setManualJobId] = useState<string | null>(null);

  const handleAutoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setStatus("processing");
    setError(null);
    setJobId(null);

    try {
      const response = await fetch("/api/execute", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ repoUrl, githubPat, prompt }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setStatus("error");
        setError(result.error || "Unknown error");
        return;
      }

      setJobId(result.jobId);
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Unknown error occurred");
    }
  };

  // Manual Step 1: Call modify endpoint
  const handleStep1 = async () => {
    setStep1({ status: "processing" });

    try {
      const response = await fetch("/api/modify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ repoUrl, githubPat, prompt }),
      });

      const result = await response.json();

      if (!response.ok) {
        setStep1({ status: "error", error: result.error || "Failed" });
        return;
      }

      setManualJobId(result.jobId);
      setStep1({ status: "success", data: result });
    } catch (err) {
      setStep1({
        status: "error",
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  };

  // Manual Step 2: Call commit (expect 402)
  const handleStep2 = async () => {
    setStep2({ status: "processing" });

    try {
      const response = await fetch("/api/commit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ jobId: manualJobId }),
      });

      const result = await response.json();

      if (response.status === 402) {
        setStep2({ status: "success", data: result });
      } else if (!response.ok) {
        setStep2({ status: "error", error: result.error || "Failed" });
      } else {
        // Unexpected success without payment
        setStep2({
          status: "error",
          error: "Expected 402, got success without payment",
        });
      }
    } catch (err) {
      setStep2({
        status: "error",
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  };

  // Manual Step 3: Use wrapped fetch to automatically pay and commit
  const handleStep3 = async () => {
    setStep3({ status: "processing" });

    try {
      // Call the server endpoint that uses wrapFetchWithPayment
      const response = await fetch("/api/commit-with-payment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ jobId: manualJobId }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setStep3({ status: "error", error: result.error || "Failed" });
        return;
      }

      setStep3({ status: "success", data: result });
    } catch (err) {
      setStep3({
        status: "error",
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  };

  const isProcessing = status === "processing";

  return (
    <div className="w-full max-w-4xl space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold text-black dark:text-zinc-50">
          Pay-per-use AI Agent
        </h1>
        <p className="text-lg text-zinc-600 dark:text-zinc-400">
          Modify GitHub repositories (public or private) with AI. Automatic
          payment via CDP Server Wallets.
        </p>
      </div>

      {/* Mode selector */}
      <div className="flex gap-2 rounded-lg border border-zinc-200 p-1 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => setMode("auto")}
          className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
            mode === "auto"
              ? "bg-black text-white dark:bg-zinc-50 dark:text-black"
              : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          }`}
        >
          Automatic Mode
        </button>
        <button
          type="button"
          onClick={() => setMode("manual")}
          className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
            mode === "manual"
              ? "bg-black text-white dark:bg-zinc-50 dark:text-black"
              : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          }`}
        >
          Step-by-Step Mode
        </button>
      </div>

      {mode === "auto" ? (
        <>
          {/* Automatic Mode Form */}
          <div className="space-y-4">
            <form onSubmit={handleAutoSubmit} className="space-y-4">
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
                  autoComplete="off"
                  disabled={isProcessing}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2 text-black placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500 disabled:opacity-50"
                />
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Required for cloning and pushing to repositories. Create one
                  at{" "}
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
                {status === "processing" && "Processing..."}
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
                {status === "processing" && (
                  <div>
                    Processing modification, payment, and commit server-side...
                  </div>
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
              <strong>Fully automated!</strong> The server handles modification,
              payment (via CDP wallet), and commit - all in one request.
            </p>
          </div>
        </>
      ) : (
        <>
          {/* Manual Step-by-Step Mode */}
          <div className="space-y-4">
            {/* Form inputs */}
            <div className="space-y-4 rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="space-y-2">
                <label
                  htmlFor="manualRepoUrl"
                  className="block text-sm font-medium text-black dark:text-zinc-50"
                >
                  Repository URL
                </label>
                <input
                  id="manualRepoUrl"
                  type="url"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/username/repo.git"
                  required
                  className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2 text-black placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="manualGithubPat"
                  className="block text-sm font-medium text-black dark:text-zinc-50"
                >
                  GitHub Personal Access Token
                </label>
                <input
                  id="manualGithubPat"
                  type="password"
                  autoComplete="off"
                  value={githubPat}
                  onChange={(e) => setGithubPat(e.target.value)}
                  placeholder="github_pat_xxxxxxxxxxxx"
                  required
                  className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2 text-black placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="manualPrompt"
                  className="block text-sm font-medium text-black dark:text-zinc-50"
                >
                  Modification Prompt
                </label>
                <textarea
                  id="manualPrompt"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe the changes you want to make..."
                  required
                  rows={4}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2 text-black placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500"
                />
              </div>
            </div>

            {/* Step 1: Modify */}
            <div className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
                  Step 1: Run Claude Agent
                </h3>
                <button
                  type="button"
                  onClick={handleStep1}
                  disabled={
                    step1.status === "processing" ||
                    step1.status === "success" ||
                    !repoUrl ||
                    !githubPat ||
                    !prompt
                  }
                  className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-50 dark:text-black dark:hover:bg-zinc-200"
                >
                  {step1.status === "pending" && "Start Modification"}
                  {step1.status === "processing" && "Processing..."}
                  {step1.status === "success" && "✓ Completed"}
                  {step1.status === "error" && "Failed"}
                </button>
              </div>
              {step1.status !== "pending" && (
                <div className="rounded bg-zinc-50 p-3 text-xs dark:bg-zinc-900">
                  {step1.status === "processing" && (
                    <p className="text-zinc-600 dark:text-zinc-400">
                      Running Claude agent in sandbox...
                    </p>
                  )}
                  {step1.status === "success" && (
                    <pre className="overflow-auto text-green-600 dark:text-green-400">
                      {JSON.stringify(step1.data, null, 2)}
                    </pre>
                  )}
                  {step1.status === "error" && (
                    <p className="text-red-600 dark:text-red-400">
                      Error: {step1.error}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Step 2: Request commit (expect 402) */}
            {step1.status === "success" && (
              <div className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
                    Step 2: Request Commit (Expect 402)
                  </h3>
                  <button
                    type="button"
                    onClick={handleStep2}
                    disabled={
                      step2.status === "processing" ||
                      step2.status === "success"
                    }
                    className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-50 dark:text-black dark:hover:bg-zinc-200"
                  >
                    {step2.status === "pending" && "Request Commit"}
                    {step2.status === "processing" && "Processing..."}
                    {step2.status === "success" && "✓ Got 402"}
                    {step2.status === "error" && "Failed"}
                  </button>
                </div>
                {step2.status !== "pending" && (
                  <div className="rounded bg-zinc-50 p-3 text-xs dark:bg-zinc-900">
                    {step2.status === "processing" && (
                      <p className="text-zinc-600 dark:text-zinc-400">
                        Calling commit endpoint...
                      </p>
                    )}
                    {step2.status === "success" && (
                      <pre className="overflow-auto text-green-600 dark:text-green-400">
                        {JSON.stringify(step2.data, null, 2)}
                      </pre>
                    )}
                    {step2.status === "error" && (
                      <p className="text-red-600 dark:text-red-400">
                        Error: {step2.error}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Step 3: Process Payment */}
            {step2.status === "success" && (
              <div className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
                    Step 3: Process Payment
                  </h3>
                  <button
                    type="button"
                    onClick={handleStep3}
                    disabled={
                      step3.status === "processing" ||
                      step3.status === "success"
                    }
                    className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-50 dark:text-black dark:hover:bg-zinc-200"
                  >
                    {step3.status === "pending" && "Send Payment"}
                    {step3.status === "processing" && "Processing..."}
                    {step3.status === "success" && "✓ Paid"}
                    {step3.status === "error" && "Failed"}
                  </button>
                </div>
                {step3.status !== "pending" && (
                  <div className="rounded bg-zinc-50 p-3 text-xs dark:bg-zinc-900">
                    {step3.status === "processing" && (
                      <p className="text-zinc-600 dark:text-zinc-400">
                        Sending USDC payment via CDP wallet...
                      </p>
                    )}
                    {step3.status === "success" && (
                      <pre className="overflow-auto text-green-600 dark:text-green-400">
                        {JSON.stringify(step3.data, null, 2)}
                      </pre>
                    )}
                    {step3.status === "error" && (
                      <p className="text-red-600 dark:text-red-400">
                        Error: {step3.error}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-900/20">
            <p className="text-sm text-blue-800 dark:text-blue-200">
              <strong>Step-by-step mode!</strong> Step 1 calls /api/modify. Step
              2 shows the raw 402 response. Step 3 uses wrapFetchWithPayment to
              automatically handle payment and commit.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
