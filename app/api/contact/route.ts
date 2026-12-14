import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

// Web3Forms access keys are public form identifiers. Only this identifier is
// returned; free-tier submissions go directly from the browser to Web3Forms.
export function GET(req: NextRequest) {
  const accessKey = process.env.WEB3FORMS_ACCESS_KEY?.trim() || "";
  const status = { provider: "web3forms-browser", release: "portfolio-repair-1", configured: Boolean(accessKey) };
  if (req.nextUrl.searchParams.get("status") === "1") {
    return NextResponse.json(status, { headers });
  }
  if (!accessKey) return NextResponse.json({ ...status, error: "Contact delivery is not configured. Please email me directly for now." }, { status: 503, headers });
  return NextResponse.json({ ...status, accessKey }, { headers });
}

export function POST() {
  return NextResponse.json({ ok: false, error: "Please refresh the portfolio to use the updated contact form." }, { status: 405, headers: { ...headers, Allow: "GET" } });
}
