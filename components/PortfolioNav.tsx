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
 * Monochrome #000000 aesthetic in Comfortaa typography with accessible desktop + mobile drawer states.
 */
export function PortfolioNav({
  mark,
  items,
  onReplayIntro,
  visible,
}: PortfolioNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);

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
            {items.map((item) => (
              <li key={item.id}>
                <a href={item.href} className="portfolio-nav-link">
                  <span>{item.label}</span>
                </a>
              </li>
            ))}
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
            {items.map((item) => (
              <li key={item.id}>
                <a
                  href={item.href}
                  className="portfolio-mobile-link"
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </a>
              </li>
            ))}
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
