import { modifyWithAI } from "./service";
import { createJobMetadata } from "@/lib/jobs";
import { z } from "zod";
import { randomUUID } from "crypto";
import type { NextRequest } from "next/server";

const modifyRequestSchema = z.object({
  repoUrl: z.string().url().min(1),
  githubPat: z.string().min(1),
  prompt: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = modifyRequestSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json({ error: parsed.error.message }, { status: 400 });
    }

    const { repoUrl, githubPat, prompt } = parsed.data;

    // Generate branch name
    const branchName = `paperbuild-${randomUUID().slice(0, 8)}`;

    // Run Claude agent in sandbox
    const { sandbox, branchName: actualBranchName } = await modifyWithAI({
      prompt,
      repoUrl,
      githubPat,
      branchName,
    });

    // Store minimal metadata, use sandbox ID as job ID
    const sandboxId = sandbox.sandboxId;
    createJobMetadata(sandboxId, actualBranchName, repoUrl, githubPat, prompt);

    return Response.json({ jobId: sandboxId });
  } catch (error) {
    console.error("Error in modify endpoint", error);
    return Response.json(
      { error: "Failed to process modification request" },
      { status: 500 },
    );
  }
}
