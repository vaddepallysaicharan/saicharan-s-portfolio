import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const BUILD_TIMESTAMP = new Date().toISOString();

export function GET() {
  const commitSha =
    process.env.RENDER_GIT_COMMIT ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    "phoenix-local-build";
  return NextResponse.json(
    {
      commitSha,
      release: "project-phoenix-1",
      buildTimestamp: BUILD_TIMESTAMP,
      mode: process.env.NODE_ENV || "production",
      nodeVersion: process.version,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
