import { NextRequest, NextResponse } from "next/server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const DUPLICATE_WINDOW_MS = 60 * 1000;
const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";
const RECIPIENT_EMAIL = "vaddepallysaicharan938@gmail.com";

const ipBuckets = new Map<string, number[]>();
const recentSubmissions = new Map<string, number>();

function isRateLimited(ip: string, now: number): boolean {
  const recent = (ipBuckets.get(ip) ?? []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );
  if (recent.length >= RATE_MAX_REQUESTS) {
    ipBuckets.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipBuckets.set(ip, recent);
  return false;
}

function isDuplicateSubmission(
  ip: string,
  email: string,
  subject: string,
  message: string,
  now: number
): boolean {
  for (const [k, ts] of recentSubmissions.entries()) {
    if (now - ts >= DUPLICATE_WINDOW_MS) {
      recentSubmissions.delete(k);
    }
  }
  const key = `${ip}|${email.toLowerCase()}|${subject}|${message}`;
  const prev = recentSubmissions.get(key);
  if (prev !== undefined && now - prev < DUPLICATE_WINDOW_MS) {
    return true;
  }
  recentSubmissions.set(key, now);
  return false;
}

interface ContactPayload {
  name?: unknown;
  email?: unknown;
  subject?: unknown;
  message?: unknown;
  website?: unknown;
  elapsedMs?: unknown;
}

export async function POST(req: NextRequest) {
  const now = Date.now();
  const forwarded = req.headers.get("x-forwarded-for");
  const clientIp =
    forwarded?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local";

  if (isRateLimited(clientIp, now)) {
    return NextResponse.json(
      {
        ok: false,
        mode: "rate-limited",
        error:
          "Too many recent message attempts. Please wait a few minutes or email directly.",
      },
      { status: 429 }
    );
  }

  let body: ContactPayload;
  try {
    body = (await req.json()) as ContactPayload;
  } catch {
    return NextResponse.json(
      { ok: false, mode: "validation-error", error: "Invalid request payload." },
      { status: 400 }
    );
  }

  // Honeypot anti-spam trap
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return NextResponse.json(
      {
        ok: false,
        mode: "validation-error",
        error: "Submission could not be accepted.",
      },
      { status: 400 }
    );
  }

  if (
    typeof body.elapsedMs === "number" &&
    Number.isFinite(body.elapsedMs) &&
    body.elapsedMs < 650
  ) {
    return NextResponse.json(
      {
        ok: false,
        mode: "validation-error",
        error: "Please take a moment before submitting.",
      },
      { status: 400 }
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  const fieldErrors: Record<string, string> = {};
  if (name.length < 2 || name.length > 100) {
    fieldErrors.name = "Please enter your name (2 to 100 characters).";
  }
  if (!EMAIL_RE.test(email) || email.length > 160) {
    fieldErrors.email = "Please enter a valid email address.";
  }
  if (subject.length < 2 || subject.length > 160) {
    fieldErrors.subject = "Please enter a brief subject (2 to 160 characters).";
  }
  if (message.length < 10 || message.length > 3000) {
    fieldErrors.message =
      "Please enter a message between 10 and 3000 characters.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return NextResponse.json(
      {
        ok: false,
        mode: "validation-error",
        fieldErrors,
        error: "Please check the highlighted form fields.",
      },
      { status: 400 }
    );
  }

  if (isDuplicateSubmission(clientIp, email, subject, message, now)) {
    return NextResponse.json(
      {
        ok: false,
        mode: "duplicate",
        error:
          "This message was already submitted. Please wait a moment before sending again.",
      },
      { status: 409 }
    );
  }

  const accessKey = process.env.WEB3FORMS_ACCESS_KEY?.trim();
  if (!accessKey) {
    return NextResponse.json(
      {
        ok: false,
        mode: "delivery-error",
        error:
          "Email delivery is not configured yet. Please try again later or email directly.",
      },
      { status: 503 }
    );
  }

  try {
    const res = await fetch(WEB3FORMS_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        access_key: accessKey,
        name,
        email,
        replyto: email,
        to: RECIPIENT_EMAIL,
        from_name: "Vaddepally Saicharan Portfolio",
        subject: `[Portfolio] ${subject}`,
        message,
        botcheck: false,
      }),
    });

    const data = (await res.json().catch(() => null)) as {
      success?: boolean;
      message?: string;
    } | null;

    if (!res.ok || !data?.success) {
      return NextResponse.json(
        {
          ok: false,
          mode: "delivery-error",
          error:
            data?.message ||
            "Unable to send your message right now. Please try again later.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      mode: "delivered",
      message: "Message sent successfully!",
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        mode: "delivery-error",
        error:
          "Could not reach the email delivery service. Please check your connection and try again.",
      },
      { status: 502 }
    );
  }
}
