import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PLACEHOLDER_RE = /^(your_actual_access_key|your_access_key|replace_me|placeholder|changeme)/i;

// Web3Forms access keys are public form identifiers. Only this identifier is
// returned; free-tier submissions go directly from the browser to Web3Forms.
export function GET(req: NextRequest) {
  const accessKey = process.env.WEB3FORMS_ACCESS_KEY?.trim() || "";
  const isPlaceholder = Boolean(accessKey) && PLACEHOLDER_RE.test(accessKey);
  const keyFormatValid = UUID_RE.test(accessKey);
  const configState = !accessKey
    ? "missing"
    : isPlaceholder || !keyFormatValid
      ? "invalid_format"
      : "configured_unverified";
  const configured = Boolean(accessKey) && !isPlaceholder;
  const status = {
    provider: "web3forms-browser",
    release: "portfolio-repair-1",
    configured,
    configState,
    keyFormatValid,
  };
  if (req.nextUrl.searchParams.get("status") === "1") {
    return NextResponse.json(status, { headers });
  }
  if (!configured) {
    return NextResponse.json(
      {
        ...status,
        error: isPlaceholder
          ? "Contact delivery has a placeholder key. Please configure a valid Web3Forms UUID key."
          : "Contact delivery is not configured. Please email me directly for now.",
      },
      { status: 503, headers }
    );
  }
  return NextResponse.json({ ...status, accessKey }, { headers });
}

export function POST() {
  return NextResponse.json({ ok: false, error: "Please refresh the portfolio to use the updated contact form." }, { status: 405, headers: { ...headers, Allow: "GET" } });
}
