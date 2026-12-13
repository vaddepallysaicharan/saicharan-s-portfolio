"use client";

import type { FormEvent } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ContactSectionContent } from "../config/portfolioContent";
import { buildNaturalWordSpans, type TypedCueSpec } from "../lib/typingSync";
import { CinematicTypedText } from "./CinematicTypedText";
import { ContactParticleCanvas } from "./ContactParticleCanvas";

export interface PortfolioContactProps {
  content: ContactSectionContent;
  reducedMotion: boolean;
}

type SubmitState =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "delivered"; message: string }
  | { kind: "mailto-fallback"; message: string; mailtoHref: string }
  | { kind: "error"; message: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Restrained monochrome GitHub mark (inline SVG, zero external asset/API dependency).
 */
function MonochromeGithubIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

/**
 * 05 / LET'S CONNECT — Editorial contact section with verified email copy, GitHub link,
 * accessible contact form with real server validation + honest mailto fallback,
 * interactive monochrome sculpture, closing statement, and gentle dispersion into Footer.
 */
export function PortfolioContact({
  content,
  reducedMotion,
}: PortfolioContactProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const closingRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const mountTimeRef = useRef<number>(0);
  const footerDisperseRef = useRef<number>(0);

  const [hasEntered, setHasEntered] = useState<boolean>(reducedMotion);
  const [headingClock, setHeadingClock] = useState<number>(() =>
    reducedMotion ? 2.0 : 0.0
  );
  const [closingEntered, setClosingEntered] = useState<boolean>(reducedMotion);
  const [closingClock, setClosingClock] = useState<number>(() =>
    reducedMotion ? 2.0 : 0.0
  );

  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">(
    "idle"
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [websiteTrap, setWebsiteTrap] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitState, setSubmitState] = useState<SubmitState>({ kind: "idle" });

  useEffect(() => {
    mountTimeRef.current = performance.now();
  }, []);

  const headingCue = useMemo<TypedCueSpec>(
    () => ({
      id: "contact-heading-cue",
      text: content.heading,
      startSec: 0.05,
      typingEndSec: 0.78,
      wordSpans: buildNaturalWordSpans(content.heading, 0.05, 0.78),
      placementMode: "centeredIdentity",
      provisional: false,
    }),
    [content.heading]
  );

  const closingCue = useMemo<TypedCueSpec>(
    () => ({
      id: "contact-closing-cue",
      text: content.closingStatement,
      startSec: 0.06,
      typingEndSec: 0.76,
      wordSpans: buildNaturalWordSpans(content.closingStatement, 0.06, 0.76),
      placementMode: "centeredIdentity",
      provisional: false,
    }),
    [content.closingStatement]
  );

  // Trigger Contact headline reveal on entry
  useEffect(() => {
    if (reducedMotion || hasEntered) return;
    const node = sectionRef.current;
    if (!node) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setHasEntered(true);
          io.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [hasEntered, reducedMotion]);

  useEffect(() => {
    if (!hasEntered || reducedMotion) return;
    let rafId = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const sec = (now - t0) / 1000;
      setHeadingClock(sec);
      if (sec < 1.05) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [hasEntered, reducedMotion]);

  // Trigger Closing statement reveal near the bottom
  useEffect(() => {
    if (reducedMotion || closingEntered) return;
    const node = closingRef.current;
    if (!node) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setClosingEntered(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [closingEntered, reducedMotion]);

  useEffect(() => {
    if (!closingEntered || reducedMotion) return;
    let rafId = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const sec = (now - t0) / 1000;
      setClosingClock(sec);
      if (sec < 1.05) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [closingEntered, reducedMotion]);

  // Passive scroll tracking driving final closing particle dispersion near the Footer
  useEffect(() => {
    const closingEl = closingRef.current;
    if (!closingEl || reducedMotion) return;

    const updateDisperse = () => {
      const rect = closingEl.getBoundingClientRect();
      const vh = Math.max(1, window.innerHeight);
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      const remaining = Math.max(0, maxScroll - window.scrollY);
      const byClosing = (vh * 0.94 - rect.top) / Math.max(1, vh * 0.28);
      const byBottom = 1 - Math.min(1, remaining / 260);
      footerDisperseRef.current = Math.max(
        0,
        Math.min(1, Math.max(byClosing, byBottom))
      );
    };

    updateDisperse();
    window.addEventListener("scroll", updateDisperse, { passive: true });
    window.addEventListener("resize", updateDisperse, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateDisperse);
      window.removeEventListener("resize", updateDisperse);
    };
  }, [reducedMotion]);

  const handleGetInTouch = useCallback(() => {
    nameInputRef.current?.focus({ preventScroll: false });
  }, []);

  const handleCopyEmail = useCallback(async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(content.email);
        setCopyStatus("copied");
      } else {
        // Fallback selection copy
        const area = document.createElement("textarea");
        area.value = content.email;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(area);
        setCopyStatus(ok ? "copied" : "error");
      }
    } catch {
      setCopyStatus("error");
    }
  }, [content.email]);

  useEffect(() => {
    if (copyStatus === "idle") return;
    const t = window.setTimeout(() => setCopyStatus("idle"), 3500);
    return () => window.clearTimeout(t);
  }, [copyStatus]);

  const validateClient = useCallback(() => {
    const errs: Record<string, string> = {};
    const n = name.trim();
    const em = email.trim();
    const sub = subject.trim();
    const msg = message.trim();

    if (n.length < 2 || n.length > 100) {
      errs.name = "Please enter your name (2 to 100 characters).";
    }
    if (!EMAIL_RE.test(em) || em.length > 160) {
      errs.email = "Please enter a valid email address.";
    }
    if (sub.length < 2 || sub.length > 160) {
      errs.subject = "Please enter a brief subject (2 to 160 characters).";
    }
    if (msg.length < 10 || msg.length > 3000) {
      errs.message = "Please enter a message between 10 and 3000 characters.";
    }
    return errs;
  }, [name, email, subject, message]);

  const buildMailtoHref = useCallback(() => {
    const mailSubject = encodeURIComponent(subject.trim());
    const mailBody = encodeURIComponent(
      `From: ${name.trim()} (${email.trim()})\n\n${message.trim()}`
    );
    return `mailto:${content.email}?subject=${mailSubject}&body=${mailBody}`;
  }, [content.email, email, message, name, subject]);

  const handleSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const clientErrors = validateClient();
      setFieldErrors(clientErrors);
      if (Object.keys(clientErrors).length > 0) {
        setSubmitState({
          kind: "error",
          message: "Please review the highlighted fields before sending.",
        });
        return;
      }

      setSubmitState({ kind: "submitting" });

      try {
        const res = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            subject: subject.trim(),
            message: message.trim(),
            website: websiteTrap,
            elapsedMs: performance.now() - mountTimeRef.current,
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          mode?: string;
          message?: string;
          error?: string;
          fieldErrors?: Record<string, string>;
        };

        if (res.ok && data.ok && data.mode === "delivered") {
          setSubmitState({
            kind: "delivered",
            message:
              data.message ??
              "Message delivered directly to Vaddepally Saicharan.",
          });
          setName("");
          setEmail("");
          setSubject("");
          setMessage("");
          setFieldErrors({});
          return;
        }

        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }

        if (data.mode === "mailto-fallback" || data.mode === "delivery-error") {
          setSubmitState({
            kind: "mailto-fallback",
            message:
              data.error ??
              "Direct server delivery is not configured in this environment. You can open this message cleanly as a draft in your email application.",
            mailtoHref: buildMailtoHref(),
          });
          return;
        }

        setSubmitState({
          kind: "error",
          message:
            data.error ??
            "Unable to submit right now. Please try your email application directly.",
        });
      } catch {
        setSubmitState({
          kind: "mailto-fallback",
          message:
            "Could not reach the delivery endpoint. You can open this message directly in your email application instead.",
          mailtoHref: buildMailtoHref(),
        });
      }
    },
    [buildMailtoHref, email, message, name, subject, validateClient, websiteTrap]
  );

  const activeHeadingSec = reducedMotion ? 2.0 : headingClock;
  const activeClosingSec = reducedMotion ? 2.0 : closingClock;

  return (
    <section
      ref={sectionRef}
      id={content.id}
      className="portfolio-contact-section"
      aria-labelledby="contact-heading"
    >
      <div className="contact-workspace">
        <div className="contact-header-actions-group">
          <p className="contact-identifier">{content.identifier}</p>

          <div className="contact-heading-wrap">
            {hasEntered ? (
              <CinematicTypedText
                cue={headingCue}
                timelineSec={activeHeadingSec}
                reducedMotion={reducedMotion}
                as="h2"
                className="contact-heading"
              />
            ) : (
              <h2
                id="contact-heading"
                className="contact-heading typed-ghost"
              >
                {content.heading}
              </h2>
            )}
            {hasEntered && (
              <span id="contact-heading" className="sr-only">
                {content.heading}
              </span>
            )}
          </div>

          <p className="contact-supporting">{content.supportingStatement}</p>

          <div className="contact-actions-row">
            <button
              type="button"
              className="portfolio-btn portfolio-btn--primary"
              onClick={handleGetInTouch}
            >
              <span>Get in Touch</span>
            </button>

            <button
              type="button"
              className="portfolio-btn portfolio-btn--secondary"
              onClick={handleCopyEmail}
            >
              <span>Copy Email</span>
            </button>

            <a
              href={content.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="contact-github-link"
              aria-label="Vaddepally Saicharan on GitHub (opens in new tab)"
            >
              <MonochromeGithubIcon />
              <span>GitHub</span>
            </a>
          </div>

          <div className="contact-meta-strip" aria-live="polite">
            <a
              href={`mailto:${content.email}`}
              className="contact-direct-email"
            >
              {content.email}
            </a>
            <span className="contact-meta-sep" aria-hidden="true">
              ·
            </span>
            <span className="contact-location">{content.location}</span>
            {copyStatus === "copied" && (
              <span className="contact-copy-confirm">Email copied.</span>
            )}
            {copyStatus === "error" && (
              <span className="contact-copy-confirm">
                Copy unavailable — please select email directly.
              </span>
            )}
          </div>
        </div>

        <div className="contact-visual-col">
          <ContactParticleCanvas
            footerDisperseRef={footerDisperseRef}
            reducedMotion={reducedMotion}
          />
        </div>

        <div className="contact-form-col">
          <form
            className="contact-form"
            onSubmit={handleSubmit}
            noValidate
            aria-label="Send a message to Vaddepally Saicharan"
          >
            {/* Hidden spam trap field */}
            <div className="contact-honeypot" aria-hidden="true">
              <label htmlFor="contact-website">Website</label>
              <input
                id="contact-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={websiteTrap}
                onChange={(e) => setWebsiteTrap(e.target.value)}
              />
            </div>

            <div className="contact-form-row-pair">
              <div className="contact-field">
                <label htmlFor="contact-name" className="contact-label">
                  Name
                </label>
                <input
                  ref={nameInputRef}
                  id="contact-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={100}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) {
                      setFieldErrors((prev) => ({ ...prev, name: "" }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={
                    fieldErrors.name ? "contact-name-error" : undefined
                  }
                  placeholder="Your name"
                  className="contact-input"
                />
                {fieldErrors.name && (
                  <p id="contact-name-error" className="contact-field-error">
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              <div className="contact-field">
                <label htmlFor="contact-email" className="contact-label">
                  Email address
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={160}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: "" }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={
                    fieldErrors.email ? "contact-email-error" : undefined
                  }
                  placeholder="you@example.com"
                  className="contact-input"
                />
                {fieldErrors.email && (
                  <p id="contact-email-error" className="contact-field-error">
                    {fieldErrors.email}
                  </p>
                )}
              </div>
            </div>

            <div className="contact-field">
              <label htmlFor="contact-subject" className="contact-label">
                Subject
              </label>
              <input
                id="contact-subject"
                name="subject"
                type="text"
                required
                maxLength={160}
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (fieldErrors.subject) {
                    setFieldErrors((prev) => ({ ...prev, subject: "" }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.subject)}
                aria-describedby={
                  fieldErrors.subject ? "contact-subject-error" : undefined
                }
                placeholder="Project idea, collaboration, or hello"
                className="contact-input"
              />
              {fieldErrors.subject && (
                <p id="contact-subject-error" className="contact-field-error">
                  {fieldErrors.subject}
                </p>
              )}
            </div>

            <div className="contact-field">
              <label htmlFor="contact-message" className="contact-label">
                Message
              </label>
              <textarea
                id="contact-message"
                name="message"
                required
                rows={4}
                maxLength={3000}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (fieldErrors.message) {
                    setFieldErrors((prev) => ({ ...prev, message: "" }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.message)}
                aria-describedby={
                  fieldErrors.message ? "contact-message-error" : undefined
                }
                placeholder="Share a brief note..."
                className="contact-input contact-textarea"
              />
              {fieldErrors.message && (
                <p id="contact-message-error" className="contact-field-error">
                  {fieldErrors.message}
                </p>
              )}
            </div>

            <div className="contact-submit-row">
              <button
                type="submit"
                disabled={submitState.kind === "submitting"}
                className="portfolio-btn portfolio-btn--primary contact-submit-btn"
              >
                <span>
                  {submitState.kind === "submitting"
                    ? "Sending..."
                    : "Send Message"}
                </span>
              </button>
            </div>

            <div className="contact-feedback-region" aria-live="polite">
              {submitState.kind === "delivered" && (
                <p className="contact-feedback contact-feedback--success">
                  {submitState.message}
                </p>
              )}

              {submitState.kind === "mailto-fallback" && (
                <div className="contact-feedback contact-feedback--fallback">
                  <p>{submitState.message}</p>
                  <a
                    href={submitState.mailtoHref}
                    className="contact-fallback-link"
                  >
                    Open Prefilled Email App →
                  </a>
                </div>
              )}

              {submitState.kind === "error" && (
                <p className="contact-feedback contact-feedback--error">
                  {submitState.message}
                </p>
              )}
            </div>
          </form>
        </div>
      </div>

      <div ref={closingRef} className="portfolio-closing-statement-wrap">
        {closingEntered ? (
          <CinematicTypedText
            cue={closingCue}
            timelineSec={activeClosingSec}
            reducedMotion={reducedMotion}
            as="p"
            className="portfolio-closing-statement"
          />
        ) : (
          <p className="portfolio-closing-statement typed-ghost">
            {content.closingStatement}
          </p>
        )}
      </div>
    </section>
  );
}
