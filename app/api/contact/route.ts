import { NextRequest, NextResponse } from "next/server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;

const ipBuckets = new Map<string, number[]>();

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

  const resendKey = process.env.RESEND_API_KEY;
  const webhookUrl = process.env.CONTACT_WEBHOOK_URL;
  const recipient =
    process.env.CONTACT_TO_EMAIL || "vaddepallysaicharan938@gmail.com";
  const sender = process.env.CONTACT_FROM_EMAIL || "onboarding@resend.dev";

  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: sender,
          to: [recipient],
          reply_to: email,
          subject: `[Portfolio] ${subject}`,
          text: `From: ${name} <${email}>\nSubject: ${subject}\n\n${message}`,
        }),
      });

      if (!res.ok) {
        return NextResponse.json(
          {
            ok: false,
            mode: "delivery-error",
            error:
              "The configured email delivery service returned an error. You can open a prefilled email draft below instead.",
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        ok: true,
        mode: "delivered",
        message: "Your message was sent directly to Vaddepally Saicharan.",
      });
    } catch {
      return NextResponse.json(
        {
          ok: false,
          mode: "delivery-error",
          error:
            "Could not reach the configured email delivery service. Please use the email draft fallback below.",
        },
        { status: 502 }
      );
    }
  }

  if (webhookUrl) {
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          subject,
          message,
          submittedAt: new Date(now).toISOString(),
        }),
      });
      if (!res.ok) {
        return NextResponse.json(
          {
            ok: false,
            mode: "delivery-error",
            error:
              "The message endpoint did not accept the submission. Please use the email draft fallback below.",
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        ok: true,
        mode: "delivered",
        message: "Your message was sent directly to Vaddepally Saicharan.",
      });
    } catch {
      return NextResponse.json(
        {
          ok: false,
          mode: "delivery-error",
          error:
            "Could not reach the message endpoint. Please use the email draft fallback below.",
        },
        { status: 502 }
      );
    }
  }

  // Honest unconfigured fallback: do NOT claim "Message sent"
  return NextResponse.json({
    ok: false,
    configured: false,
    mode: "mailto-fallback",
    error:
      "Automated server email delivery is not configured in this environment. Use the button below to open this message as a prefilled draft in your email app.",
  });
}
