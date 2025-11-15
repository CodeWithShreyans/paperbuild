import { getJobMetadata, deleteJobMetadata } from "@/lib/jobs";
import { Sandbox } from "@vercel/sandbox";
import { z } from "zod";
import type { NextRequest } from "next/server";

const commitRequestSchema = z.object({
  jobId: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = commitRequestSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json({ error: parsed.error.message }, { status: 400 });
    }

    const { jobId: sandboxId } = parsed.data;

    // Get job metadata
    const metadata = getJobMetadata(sandboxId);
    if (!metadata) {
      return Response.json({ error: "Job not found" }, { status: 404 });
    }

    // Get sandbox instance
    const sandbox = await Sandbox.get({ sandboxId });
    if (!sandbox) {
      return Response.json({ error: "Sandbox not found" }, { status: 404 });
    }

    // Payment is verified by the x402 middleware
    // If we reach here, payment has been successful
    // Remote is already authenticated from sandbox creation

    try {
      const gitPush = await sandbox.runCommand({
        cmd: "git",
        args: [
          "push",
          "--set-upstream",
          "origin",
          metadata.branchName,
          "--force",
        ],
        stdout: process.stdout,
        stderr: process.stderr,
      });
      console.log("Git push", gitPush.exitCode);

      if (gitPush.exitCode !== 0) {
        return Response.json(
          { error: "Failed to push changes" },
          { status: 500 },
        );
      }

      // Cleanup
      await sandbox.stop();
      deleteJobMetadata(sandboxId);

      return Response.json({
        success: true,
        message: "Changes committed successfully",
      });
    } catch (error) {
      console.error("Error pushing changes", error);
      return Response.json(
        { error: "Failed to push changes" },
        { status: 500 },
      );
    }
  } catch (error) {
    console.error("Error in commit-locus endpoint", error);
    return Response.json(
      { error: "Failed to process commit request" },
      { status: 500 },
    );
  }
}

