"use client";

import { useEffect, useState } from "react";
import type { NavigationItem } from "../config/portfolioContent";

export interface PortfolioNavProps {
  mark: string;
  items: readonly NavigationItem[];
  onReplayIntro: () => void;
  visible: boolean;
}

/**
 * Minimal, spacious top navigation revealed only after the cinematic intro finishes or is skipped.
 * Passively tracks the currently active section and preserves accessible desktop + mobile drawers.
 */
export function PortfolioNav({
  mark,
  items,
  onReplayIntro,
  visible,
}: PortfolioNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? "home");

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  // Passive active-section indicator based on scroll anchor line
  useEffect(() => {
    if (!visible || items.length === 0) return;

    const updateActive = () => {
      const anchorLine = Math.max(110, window.innerHeight * 0.28);
      let current = items[0].id;
      for (const item of items) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= anchorLine) {
          current = item.id;
        }
      }
      // If near bottom of document, activate last section
      const doc = document.documentElement;
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= doc.scrollHeight - 40) {
        current = items[items.length - 1].id;
      }
      setActiveId(current);
    };

    const rafId = window.requestAnimationFrame(updateActive);
    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", updateActive);
    };
  }, [items, visible]);

  if (!visible) return null;

  return (
    <header className="portfolio-header">
      <div className="portfolio-header-inner">
        <a
          href="#home"
          className="portfolio-brand"
          onClick={() => setMenuOpen(false)}
        >
          {mark}
        </a>

        <nav className="portfolio-desktop-nav" aria-label="Primary navigation">
          <ul className="portfolio-nav-list">
            {items.map((item) => {
              const isActive = activeId === item.id;
              return (
                <li key={item.id}>
                  <a
                    href={item.href}
                    className={`portfolio-nav-link${isActive ? " is-active" : ""}`}
                    aria-current={isActive ? "location" : undefined}
                  >
                    <span>{item.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            className="portfolio-nav-replay"
            onClick={onReplayIntro}
            aria-label="Replay cinematic introduction"
          >
            Replay Intro
          </button>
        </nav>

        <button
          type="button"
          className="portfolio-menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span
            className={`menu-line${menuOpen ? " menu-line--top-open" : ""}`}
            aria-hidden="true"
          />
          <span
            className={`menu-line${menuOpen ? " menu-line--bottom-open" : ""}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav-drawer"
          className="portfolio-mobile-drawer"
          aria-label="Mobile navigation"
        >
          <ul className="portfolio-mobile-list">
            {items.map((item) => {
              const isActive = activeId === item.id;
              return (
                <li key={item.id}>
                  <a
                    href={item.href}
                    className={`portfolio-mobile-link${isActive ? " is-active" : ""}`}
                    aria-current={isActive ? "location" : undefined}
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
          <div className="portfolio-mobile-footer">
            <button
              type="button"
              className="portfolio-nav-replay"
              onClick={() => {
                setMenuOpen(false);
                onReplayIntro();
              }}
              aria-label="Replay cinematic introduction"
            >
              Replay Intro
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
