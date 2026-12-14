import type { ParticleFormation } from "./formationTypes";

export interface InterfaceSampleTargets {
  readonly particleCount: number;
  readonly valid: boolean;
  readonly groupCounts: readonly [number, number, number, number, number, number];
  /** Viewport size when targets were measured, used to scale/invalidate on resize. */
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  /**
   * Interleaved target positions in WebGL NDC (`[-1, 1]` X, `[-1, 1]` Y, subtle depth `[-0.35, 0.35]` Z):
   * `particleCount * 3`
   */
  readonly targetPositions: Float32Array;
  /**
   * Interleaved metadata `[luminance, size, seed, groupId]`:
   * groupId:
   *  0.0 = header & navbar
   *  1.0 = hero eyebrow & display name ("VADDEPALLY SAICHARAN")
   *  2.0 = hero identity & statement copy
   *  3.0 = CTA buttons & social profile links
   *  4.0 = hero enlarged particle portrait
   *  5.0 = persistent 3D ambient particle space
   */
  readonly meta: Float32Array;
  /**
   * Normalized progressive character index (`0.0 .. 1.0`) for hero typography elements,
   * or `-1.0` for non-typed chrome/buttons/portrait/ambient particles.
   */
  readonly charOrder: Float32Array;
  /** Deterministic central convergence offsets (`particleCount * 3`). */
  readonly seedPositions: Float32Array;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface RawPoint {
  x: number; // pixel x
  y: number; // pixel y
  z: number; // depth -0.35..0.35
  lum: number;
  size: number;
  group: number;
  charOrder: number;
}

interface CharBox {
  left: number;
  right: number;
  frac: number;
}

interface VisualLineInfo {
  text: string;
  rect: DOMRect;
  charBoxes: CharBox[];
}

/**
 * Splits a text node's characters into visual lines using `Range.getClientRects()`
 * so multi-line wrapped headings like "VADDEPALLY SAICHARAN" match DOM line breaks 1:1,
 * while recording per-character screen-X bounds for progressive particle construction.
 */
function extractVisualLines(el: HTMLElement): VisualLineInfo[] {
  const lines: VisualLineInfo[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  let node: Node | null;
  let totalChars = 0;

  while ((node = walker.nextNode())) {
    const parentEl = node.parentElement;
    if (
      parentEl?.closest(".typed-cursor") ||
      parentEl?.closest(".sr-only")
    ) {
      continue;
    }
    const raw = node.textContent ?? "";
    if (!raw.trim()) continue;
    textNodes.push(node as Text);
    totalChars += raw.length;
  }

  let globalCharIdx = 0;
  let currentLineText = "";
  let currentRect: DOMRect | null = null;
  let currentBoxes: CharBox[] = [];
  for (const textNode of textNodes) {
    const raw = textNode.textContent ?? "";

    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      const frac = totalChars <= 1 ? 0 : globalCharIdx / (totalChars - 1);
      globalCharIdx++;

      const range = document.createRange();
      range.setStart(textNode, i);
      range.setEnd(textNode, i + 1);
      const rects = range.getClientRects();
      if (rects.length === 0) {
        if (currentLineText.length > 0) currentLineText += ch;
        continue;
      }
      const cr = rects[0];
      if (!currentRect) {
        currentRect = cr;
        currentLineText = ch;
        currentBoxes = [{ left: cr.left, right: cr.right, frac }];
      } else if (Math.abs(cr.top - currentRect.top) > Math.max(4, currentRect.height * 0.45)) {
        if (currentLineText.trim()) {
          lines.push({ text: currentLineText.trim(), rect: currentRect, charBoxes: currentBoxes });
        }
        currentRect = cr;
        currentLineText = ch;
        currentBoxes = [{ left: cr.left, right: cr.right, frac }];
      } else {
        currentLineText += ch;
        currentBoxes.push({ left: cr.left, right: cr.right, frac });
        const left = Math.min(currentRect.left, cr.left);
        const top = Math.min(currentRect.top, cr.top);
        const right = Math.max(currentRect.right, cr.right);
        const bottom = Math.max(currentRect.bottom, cr.bottom);
        currentRect = new DOMRect(left, top, right - left, bottom - top);
      }
    }
  }
  if (currentRect && currentLineText.trim()) {
    lines.push({ text: currentLineText.trim(), rect: currentRect, charBoxes: currentBoxes });
  }
  return lines;
}

function lookupCharOrder(line: VisualLineInfo, screenX: number): number {
  const boxes = line.charBoxes;
  if (boxes.length === 0) {
    const span = Math.max(1, line.rect.width);
    return Math.max(0, Math.min(1, (screenX - line.rect.left) / span));
  }
  let best = boxes[0];
  let bestDist = Infinity;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (screenX >= b.left && screenX <= b.right) {
      return b.frac;
    }
    const center = (b.left + b.right) * 0.5;
    const dist = Math.abs(screenX - center);
    if (dist < bestDist) {
      bestDist = dist;
      best = b;
    }
  }
  return best.frac;
}

function sampleTextElementPixels(
  el: HTMLElement | null,
  group: number,
  maxPoints: number,
  lum: number,
  size: number,
  rand: () => number,
  out: RawPoint[],
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  progressiveChars = false
) {
  if (!el || typeof window === "undefined") return;
  const cs = window.getComputedStyle(el);
  if (cs.display === "none") return;

  const lines = extractVisualLines(el);
  if (lines.length === 0) return;

  const fontSizePx = parseFloat(cs.fontSize) || 16;
  const fontWeight = cs.fontWeight || "400";
  const fontFamily = cs.fontFamily || "Comfortaa, sans-serif";
  const textTransform = cs.textTransform;
  const letterSpacing = cs.letterSpacing;
  const dprSamp = fontSizePx >= 36 ? 1.5 : 2.0;

  const collected: { x: number; y: number; a: number; charOrder: number }[] = [];

  for (const line of lines) {
    if (line.rect.width < 2 || line.rect.height < 2) continue;
    let displayText = line.text;
    if (textTransform === "uppercase") displayText = displayText.toUpperCase();
    else if (textTransform === "lowercase") displayText = displayText.toLowerCase();

    const cw = Math.max(4, Math.ceil((line.rect.width + 8) * dprSamp));
    const ch = Math.max(4, Math.ceil((line.rect.height + 6) * dprSamp));
    canvas.width = cw;
    canvas.height = ch;

    ctx.clearRect(0, 0, cw, ch);
    ctx.save();
    ctx.scale(dprSamp, dprSamp);
    ctx.font = `${fontWeight} ${fontSizePx}px ${fontFamily}`;
    if ("letterSpacing" in ctx && letterSpacing && letterSpacing !== "normal") {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
        letterSpacing;
    }
    ctx.fillStyle = "#ffffff";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(displayText, 1, line.rect.height * 0.52);
    ctx.restore();

    const img = ctx.getImageData(0, 0, cw, ch).data;
    const step = fontSizePx >= 38 ? 2 : 1;
    for (let py = 0; py < ch; py += step) {
      for (let px = 0; px < cw; px += step) {
        const alpha = img[(py * cw + px) * 4 + 3];
        if (alpha > 42) {
          const sx = line.rect.left + px / dprSamp;
          collected.push({
            x: sx,
            y: line.rect.top + py / dprSamp,
            a: alpha / 255,
            charOrder: progressiveChars ? lookupCharOrder(line, sx) : -1,
          });
        }
      }
    }
  }

  if (collected.length === 0) return;

  const count = Math.min(maxPoints, collected.length);
  const stride = collected.length / count;
  for (let i = 0; i < count; i++) {
    const idx = Math.min(collected.length - 1, Math.floor(i * stride));
    const p = collected[idx];
    out.push({
      x: p.x + (rand() - 0.5) * 0.7,
      y: p.y + (rand() - 0.5) * 0.7,
      z: (rand() - 0.5) * 0.04,
      lum: lum * (0.72 + p.a * 0.28),
      size: size * (0.85 + p.a * 0.25),
      group,
      charOrder: p.charOrder,
    });
  }
}

function sampleRoundedRectOutline(
  rect: DOMRect,
  radius: number,
  pointCount: number,
  group: number,
  lum: number,
  size: number,
  rand: () => number,
  out: RawPoint[]
) {
  if (rect.width <= 2 || rect.height <= 2) return;
  const r = Math.min(radius, rect.width * 0.5, rect.height * 0.5);
  const w = rect.width;
  const h = rect.height;
  const straightW = Math.max(0, w - 2 * r);
  const straightH = Math.max(0, h - 2 * r);
  const arcLen = Math.PI * 0.5 * r;
  const totalPerim = 2 * straightW + 2 * straightH + 4 * arcLen;
  if (totalPerim <= 1) return;

  for (let i = 0; i < pointCount; i++) {
    const t = (i / pointCount) * totalPerim;
    let x = rect.left;
    let y = rect.top;
    if (t < straightW) {
      x = rect.left + r + t;
      y = rect.top;
    } else if (t < straightW + arcLen) {
      const a = -Math.PI / 2 + ((t - straightW) / Math.max(0.01, arcLen)) * (Math.PI / 2);
      x = rect.right - r + Math.cos(a) * r;
      y = rect.top + r + Math.sin(a) * r;
    } else if (t < straightW + arcLen + straightH) {
      x = rect.right;
      y = rect.top + r + (t - straightW - arcLen);
    } else if (t < straightW + 2 * arcLen + straightH) {
      const a = ((t - straightW - arcLen - straightH) / Math.max(0.01, arcLen)) * (Math.PI / 2);
      x = rect.right - r + Math.cos(a) * r;
      y = rect.bottom - r + Math.sin(a) * r;
    } else if (t < 2 * straightW + 2 * arcLen + straightH) {
      x = rect.right - r - (t - straightW - 2 * arcLen - straightH);
      y = rect.bottom;
    } else if (t < 2 * straightW + 3 * arcLen + straightH) {
      const a = Math.PI / 2 + ((t - 2 * straightW - 2 * arcLen - straightH) / Math.max(0.01, arcLen)) * (Math.PI / 2);
      x = rect.left + r + Math.cos(a) * r;
      y = rect.bottom - r + Math.sin(a) * r;
    } else if (t < 2 * straightW + 3 * arcLen + 2 * straightH) {
      x = rect.left;
      y = rect.bottom - r - (t - 2 * straightW - 3 * arcLen - straightH);
    } else {
      const a = Math.PI + ((t - 2 * straightW - 3 * arcLen - 2 * straightH) / Math.max(0.01, arcLen)) * (Math.PI / 2);
      x = rect.left + r + Math.cos(a) * r;
      y = rect.top + r + Math.sin(a) * r;
    }
    out.push({
      x: x + (rand() - 0.5) * 0.6,
      y: y + (rand() - 0.5) * 0.6,
      z: (rand() - 0.5) * 0.025,
      lum,
      size,
      group,
      charOrder: -1,
    });
  }
}

/**
 * Samples the live laid-out Portfolio DOM (Comfortaa headings, nav items, copy, buttons, socials,
 * and enlarged hero portrait container) into exact NDC particle targets so the cinematic particles
 * physically assemble into every portfolio interface element after "Is just the beginning." finishes.
 */
export function samplePortfolioInterfaceTargets(
  rootEl: HTMLElement | null,
  cinematicFormation: ParticleFormation,
  portraitFormation: ParticleFormation | undefined,
  isMobile: boolean
): InterfaceSampleTargets {
  const vw = typeof window !== "undefined" ? Math.max(1, rootEl?.clientWidth || window.innerWidth) : 1440;
  const vh = typeof window !== "undefined" ? Math.max(1, rootEl?.clientHeight || window.innerHeight) : 900;
  const totalBudget = isMobile ? 21000 : 38000;
  const rand = mulberry32(isMobile ? 2041 : 2042);
  const points: RawPoint[] = [];

  if (rootEl && typeof document !== "undefined") {
    const offCanvas = document.createElement("canvas");
    const offCtx = offCanvas.getContext("2d", { willReadFrequently: true });

    if (offCtx) {
      // Group 0: Navigation Header (Brand, Desktop/Mobile links, Replay button, hairline separator)
      const brandEl = rootEl.querySelector<HTMLElement>(".portfolio-brand");
      sampleTextElementPixels(brandEl, 0, isMobile ? 380 : 620, 0.94, 0.96, rand, points, offCanvas, offCtx, true);

      const navLinks = rootEl.querySelectorAll<HTMLElement>(".portfolio-nav-link, .portfolio-nav-replay");
      navLinks.forEach((el) => {
        sampleTextElementPixels(el, 0, isMobile ? 120 : 210, 0.82, 0.88, rand, points, offCanvas, offCtx);
      });

      const menuBtn = rootEl.querySelector<HTMLElement>(".portfolio-menu-toggle");
      if (menuBtn && window.getComputedStyle(menuBtn).display !== "none") {
        menuBtn.querySelectorAll(".menu-line").forEach(line => {
          const rect = line.getBoundingClientRect();
          sampleRoundedRectOutline(rect, 1, 32, 0, 0.88, 0.9, rand, points);
        });
      }

      const headerEl = rootEl.querySelector<HTMLElement>(".portfolio-header");
      if (headerEl) {
        const hr = headerEl.getBoundingClientRect();
        const linePts = isMobile ? 160 : 280;
        for (let i = 0; i < linePts; i++) {
          points.push({
            x: hr.left + (i / (linePts - 1)) * hr.width,
            y: hr.bottom,
            z: 0,
            lum: 0.34,
            size: 0.76,
            group: 0,
            charOrder: -1,
          });
        }
      }

      // Group 1: Hero Eyebrow & Display Name ("VADDEPALLY SAICHARAN")
      const eyebrowEl = rootEl.querySelector<HTMLElement>(".portfolio-hero-eyebrow");
      sampleTextElementPixels(eyebrowEl, 1, isMobile ? 340 : 580, 0.78, 0.86, rand, points, offCanvas, offCtx, true);

      const nameEl = rootEl.querySelector<HTMLElement>(".portfolio-hero-name");
      sampleTextElementPixels(nameEl, 1, isMobile ? 2200 : 4200, 0.98, 1.06, rand, points, offCanvas, offCtx, true);

      // Group 2: Hero Identity & Intro Statement
      const identityEl = rootEl.querySelector<HTMLElement>(".portfolio-hero-identity");
      sampleTextElementPixels(identityEl, 2, isMobile ? 1250 : 2400, 0.88, 0.9, rand, points, offCanvas, offCtx, true);

      const statementEl = rootEl.querySelector<HTMLElement>(".portfolio-hero-statement");
      sampleTextElementPixels(statementEl, 2, isMobile ? 1500 : 2800, 0.78, 0.84, rand, points, offCanvas, offCtx, true);

      // Group 3: CTA Buttons & Social Profile Links
      const btns = rootEl.querySelectorAll<HTMLElement>(".portfolio-hero-actions .portfolio-btn");
      btns.forEach((btn, idx) => {
        const br = btn.getBoundingClientRect();
        sampleRoundedRectOutline(br, 999, isMobile ? 320 : 520, 3, idx === 0 ? 0.98 : 0.84, 0.98, rand, points);
        sampleTextElementPixels(btn, 3, isMobile ? 400 : 680, idx === 0 ? 0.98 : 0.9, 0.94, rand, points, offCanvas, offCtx);
      });

      const socials = rootEl.querySelectorAll<HTMLElement>(".portfolio-hero-socials .portfolio-social-link");
      socials.forEach((soc) => {
        const sr = soc.getBoundingClientRect();
        sampleRoundedRectOutline(sr, 8, isMobile ? 110 : 170, 3, 0.64, 0.86, rand, points);
        sampleTextElementPixels(soc, 3, isMobile ? 200 : 340, 0.88, 0.9, rand, points, offCanvas, offCtx);
      });
    }

    // Group 4: Enlarged Hero Particle Portrait (exact projection inside .hero-portrait-stage)
    const portraitStage = rootEl.querySelector<HTMLElement>(".hero-portrait-stage");
    if (portraitStage && portraitFormation && portraitFormation.count > 0) {
      const pr = portraitStage.getBoundingClientRect();
      const aspect = pr.width / Math.max(1, pr.height);
      const camZ = aspect < 1.0 ? 3.18 : 2.84;
      const focal = 2.82;
      const portraitBudget = Math.min(
        portraitFormation.count,
        Math.max(6000, totalBudget - points.length - (isMobile ? 2600 : 5200))
      );
      const stride = portraitFormation.count / portraitBudget;
      const posArr = portraitFormation.positions;
      const metaArr = portraitFormation.meta;

      for (let i = 0; i < portraitBudget; i++) {
        const srcIdx = Math.min(portraitFormation.count - 1, Math.floor(i * stride));
        const p3 = srcIdx * 3;
        const m4 = srcIdx * 4;
        const wx = posArr[p3];
        const wy = posArr[p3 + 1] + 0.035;
        const wz = posArr[p3 + 2];
        const lum = metaArr[m4];
        const sizeScale = metaArr[m4 + 1];

        const edgeDist = Math.hypot(wx / 1.48, posArr[p3 + 1] / 0.88);
        const edgeFade = edgeDist <= 0.76 ? 1 : Math.max(0, 1 - (edgeDist - 0.76) / 0.32);
        const dist = Math.max(1.0, camZ - wz);
        const ndcX = (wx * focal) / (dist * Math.max(0.45, aspect));
        const ndcY = (wy * focal) / dist;

        const screenX = pr.left + (ndcX * 0.5 + 0.5) * pr.width;
        const screenY = pr.top + (0.5 - ndcY * 0.5) * pr.height;

        points.push({
          x: screenX,
          y: screenY,
          z: wz * 0.18,
          lum: Math.min(0.98, lum * edgeFade * 0.96),
          size: Math.max(0.75, Math.min(1.45, sizeScale * 0.92)),
          group: 4,
          charOrder: -1,
        });
      }
    }
  }

  // Group 5: Remaining budget forms continuous atmospheric backdrop dust & subtle silver halos
  while (points.length < totalBudget) {
    const px = rand() * vw;
    const py = rand() * vh;
    points.push({
      x: px,
      y: py,
      z: (rand() - 0.5) * 0.5,
      lum: 0.14 + rand() * 0.34,
      size: 0.65 + rand() * 0.75,
      group: 5,
      charOrder: -1,
    });
  }

  const targetPositions = new Float32Array(totalBudget * 3);
  const meta = new Float32Array(totalBudget * 4);
  const charOrder = new Float32Array(totalBudget);
  const seedPositions = new Float32Array(totalBudget * 3);

  const groupCounts: [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0];

  for (let i = 0; i < totalBudget; i++) {
    const pt = points[i];
    const gIdx = Math.max(0, Math.min(5, Math.round(pt.group)));
    groupCounts[gIdx]++;
    const i3 = i * 3;
    const i4 = i * 4;

    // Convert pixel space cleanly to canvas clip NDC (-1..+1)
    targetPositions[i3] = (pt.x / vw) * 2 - 1;
    targetPositions[i3 + 1] = 1 - (pt.y / vh) * 2;
    targetPositions[i3 + 2] = pt.z;

    const sourceIndex = Math.floor(i * cinematicFormation.count / totalBudget);
    const s = cinematicFormation.meta[sourceIndex * 4 + 3];
    meta[i4] = pt.lum;
    meta[i4 + 1] = pt.size;
    meta[i4 + 2] = s;
    meta[i4 + 3] = pt.group;
    charOrder[i] = pt.charOrder;

    // Tight central spark/convergence cluster origin matching Phase A closure
    const angle = s * 31.4159;
    const radius = 0.012 + 0.048 * ((s * 37.3) % 1);
    seedPositions[i3] = Math.cos(angle) * radius * vh / vw;
    seedPositions[i3 + 1] = 0.025 + Math.sin(angle * 0.7) * radius * 0.74;
  }

  const valid =
    groupCounts[0] > 0 &&
    groupCounts[1] > 0 &&
    groupCounts[2] > 0 &&
    groupCounts[3] > 0 &&
    groupCounts[4] > 0 &&
    groupCounts[5] > 0;

  return {
    particleCount: totalBudget,
    valid,
    groupCounts,
    viewportWidth: vw,
    viewportHeight: vh,
    targetPositions,
    meta,
    charOrder,
    seedPositions,
  };
}
