export interface ContactMessage {
  name: string;
  email: string;
  subject: string;
  message: string;
  website: string;
  elapsedMs: number;
}

type DeliveryResult = { ok: true } | { ok: false; error: string };

// Free Web3Forms accounts use browser-side submissions. The access key identifies
// a recipient registered in Web3Forms, and is not a private server credential.
export async function sendContactMessage(input: ContactMessage, fetcher: typeof fetch = fetch): Promise<DeliveryResult> {
  const { name, email, subject, message } = input;
  if (input.website.trim() || input.elapsedMs < 650 || name.length < 2 || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 160 || subject.length < 2 || subject.length > 160 || message.length < 10 || message.length > 3000) {
    return { ok: false, error: "Please check the form fields and try again." };
  }
  try {
    const configResponse = await fetcher("/api/contact", { cache: "no-store", signal: AbortSignal.timeout(10000) });
    const config = await configResponse.json().catch(() => null) as { accessKey?: string; error?: string } | null;
    if (!configResponse.ok || !config?.accessKey) return { ok: false, error: config?.error || "Contact delivery is not configured. Please email me directly for now." };
    const response = await fetcher("https://api.web3forms.com/submit", {
      method: "POST", signal: AbortSignal.timeout(15000), headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ access_key: config.accessKey, name, email, replyto: email, from_name: "Vaddepally Saicharan Portfolio", subject: `[Portfolio] ${subject}`, message, botcheck: false }),
    });
    const result = await response.json().catch(() => null) as { success?: boolean; message?: string; body?: { message?: string } } | null;
    if (response.ok && result?.success === true) return { ok: true };
    return { ok: false, error: result?.message || result?.body?.message || "The email service could not accept your message. Please retry or email me directly." };
  } catch {
    return { ok: false, error: "Could not reach the email delivery service. Please check your connection and try again." };
  }
}
