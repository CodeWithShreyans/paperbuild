// Minimal state storage - only track job metadata
// Payment is handled by x402 middleware
export interface JobMetadata {
	branchName: string;
	repoUrl: string;
	githubPat: string;
	prompt: string;
	createdAt: number;
}

const jobMetadata = new Map<string, JobMetadata>();

export function createJobMetadata(
	sandboxId: string,
	branchName: string,
	repoUrl: string,
	githubPat: string,
	prompt: string,
): void {
	jobMetadata.set(sandboxId, {
		branchName,
		repoUrl,
		githubPat,
		prompt,
		createdAt: Date.now(),
	});
}

export function getJobMetadata(sandboxId: string): JobMetadata | undefined {
  return jobMetadata.get(sandboxId);
}

export function deleteJobMetadata(sandboxId: string): void {
  jobMetadata.delete(sandboxId);
}

// Cleanup expired jobs (older than 1 hour)
export function cleanupExpiredJobs(): void {
  const now = Date.now();
  const oneHour = 60 * 60 * 1000;
  for (const [id, metadata] of jobMetadata.entries()) {
    if (now - metadata.createdAt > oneHour) {
      jobMetadata.delete(id);
    }
  }
}

// Run cleanup every 10 minutes
if (typeof setInterval !== "undefined") {
  setInterval(cleanupExpiredJobs, 10 * 60 * 1000);
}
