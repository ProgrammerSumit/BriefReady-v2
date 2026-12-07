"use client";

import { useEffect, useRef } from "react";

/**
 * At least 50 distinct words (64 unique terms) representing client requests,
 * ambiguity, scope, and clarity pulled radially from all 4 screen edges
 * toward the typing bar border.
 */
export const FALLING_WORDS: readonly string[] = [
  "scope",
  "timeline",
  "budget",
  "deliverables",
  "milestone",
  "clarity",
  "draft",
  "requirements",
  "stakeholder",
  "launch",
  "deadline",
  "prototype",
  "wireframe",
  "feedback",
  "revision",
  "architecture",
  "strategy",
  "roadmap",
  "handoff",
  "discovery",
  "constraints",
  "priorities",
  "goals",
  "metrics",
  "audit",
  "synthesis",
  "assumptions",
  "decisions",
  "context",
  "sprint",
  "backlog",
  "workflow",
  "approval",
  "signoff",
  "integration",
  "hosting",
  "domain",
  "copywriting",
  "branding",
  "responsive",
  "analytics",
  "security",
  "onboarding",
  "checkout",
  "portal",
  "dashboard",
  "API",
  "database",
  "testing",
  "deployment",
  "maintenance",
  "ownership",
  "assets",
  "personas",
  "userflow",
  "edgecase",
  "latency",
  "accessibility",
  "changelog",
  "estimate",
  "proposal",
  "checklist",
  "summary",
  "brief",
];

type ScreenEdge = 0 | 1 | 2 | 3; // 0: top, 1: right, 2: bottom, 3: left

interface FallingWordsCanvasProps {
  anchorRef: React.RefObject<HTMLDivElement | null>;
}

interface RadialWordParticle {
  word: string;
  edge: ScreenEdge;
  edgeRatio: number; // 0..1 along that screen edge
  edgeJitter: number; // small px offset outside viewport edge
  progress: number; // 0 (screen edge) -> 1 (typing bar border)
  speed: number; // radial inward speed in px/s
  baseGravity: number; // radial gravitational acceleration in px/s^2
  penetrationPx: number; // slight overlap into glass border before vanishing
  peakAlpha: number;
  fontSize: number;
  fontWeight: number;
  useMono: boolean;
  rgb: string;
}

const SPEED_MULTIPLIER = 0.7;

const WORD_PALETTE = [
  "244, 244, 244", // #F4F4F4 typography
  "212, 212, 218", // off-white
  "161, 161, 170", // muted gray
  "250, 58, 92", // #FA3A5C crimson accent
  "255, 118, 143", // soft crimson tint
];

function shuffleWords(words: readonly string[]): string[] {
  const copy = [...words];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function FallingWordsCanvas({ anchorRef }: FallingWordsCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let deck = shuffleWords(FALLING_WORDS);
    let deckIndex = 0;

    function nextWord(): string {
      if (deckIndex >= deck.length) {
        deck = shuffleWords(FALLING_WORDS);
        deckIndex = 0;
      }
      return deck[deckIndex++];
    }

    function getAnchorRect(): {
      left: number;
      right: number;
      top: number;
      bottom: number;
      width: number;
      height: number;
    } {
      const el = anchorRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          return rect;
        }
      }
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const w = Math.min(700, vw - 32);
      const h = 230;
      return {
        left: (vw - w) / 2,
        right: (vw + w) / 2,
        top: (vh - h) / 2,
        bottom: (vh + h) / 2,
        width: w,
        height: h,
      };
    }

    function computeRadialEndpoints(
      p: RadialWordParticle,
      vw: number,
      vh: number,
      rect: {
        left: number;
        right: number;
        top: number;
        bottom: number;
        width: number;
        height: number;
      }
    ): { sx: number; sy: number; tx: number; ty: number; dist: number } {
      let sx = 0;
      let sy = 0;

      if (p.edge === 0) {
        // Top screen edge
        sx = p.edgeRatio * vw;
        sy = -p.edgeJitter;
      } else if (p.edge === 1) {
        // Right screen edge
        sx = vw + p.edgeJitter;
        sy = p.edgeRatio * vh;
      } else if (p.edge === 2) {
        // Bottom screen edge
        sx = p.edgeRatio * vw;
        sy = vh + p.edgeJitter;
      } else {
        // Left screen edge
        sx = -p.edgeJitter;
        sy = p.edgeRatio * vh;
      }

      // Typing bar center acts as the radial gravity core;
      // words terminate at its border (plus slight glass-rim overlap).
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = sx - cx;
      const dy = sy - cy;

      const halfW = Math.max(1, rect.width / 2 - p.penetrationPx);
      const halfH = Math.max(1, rect.height / 2 - p.penetrationPx);

      const scaleX = dx !== 0 ? halfW / Math.abs(dx) : Infinity;
      const scaleY = dy !== 0 ? halfH / Math.abs(dy) : Infinity;
      const tBorder = Math.min(1, Math.min(scaleX, scaleY));

      const tx = cx + dx * tBorder;
      const ty = cy + dy * tBorder;
      const dist = Math.hypot(tx - sx, ty - sy);

      return { sx, sy, tx, ty, dist: Math.max(1, dist) };
    }

    function createParticle(
      forcedEdge?: ScreenEdge,
      initialProgress = 0
    ): RadialWordParticle {
      const edge =
        forcedEdge !== undefined
          ? forcedEdge
          : (Math.floor(Math.random() * 4) as ScreenEdge);

      return {
        word: nextWord(),
        edge,
        edgeRatio: randRange(0.04, 0.96),
        edgeJitter: randRange(-12, 22),
        progress: initialProgress,
        speed: randRange(24, 52),
        baseGravity: randRange(130, 240),
        penetrationPx: randRange(-6, 12),
        peakAlpha: randRange(0.32, 0.68),
        fontSize: Math.round(randRange(12, 17)),
        fontWeight: Math.random() > 0.6 ? 500 : 400,
        useMono: Math.random() > 0.55,
        rgb: WORD_PALETTE[Math.floor(Math.random() * WORD_PALETTE.length)],
      };
    }

    const particleCount = 52;
    const particles: RadialWordParticle[] = Array.from(
      { length: particleCount },
      (_, idx) => {
        const edge = (idx % 4) as ScreenEdge;
        const staggered = reducedMotion
          ? randRange(0.22, 0.72)
          : (idx / particleCount) * 0.95;
        return createParticle(edge, staggered);
      }
    );

    let dpr = 1;
    let width = 0;
    let height = 0;

    function resizeCanvas() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const computedStyles = getComputedStyle(document.documentElement);
    const sansFont =
      computedStyles.getPropertyValue("--font-sans").trim() ||
      "system-ui, sans-serif";
    const monoFont =
      computedStyles.getPropertyValue("--font-mono").trim() || "monospace";

    function drawFrame(dt: number) {
      if (!ctx || width <= 0 || height <= 0) return;
      ctx.clearRect(0, 0, width, height);

      const rect = getAnchorRect();

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const { sx, sy, tx, ty, dist } = computeRadialEndpoints(
          p,
          width,
          height,
          rect
        );

        if (!reducedMotion) {
          // Gravity strengthens as the word falls closer to the typing bar border (scaled to 70% speed)
          const effectiveDt = dt * SPEED_MULTIPLIER;
          const gravityBoost = 0.55 + 1.35 * p.progress;
          p.speed += p.baseGravity * gravityBoost * effectiveDt;
          p.progress += (p.speed * effectiveDt) / dist;
        }

        if (p.progress >= 1) {
          // Respawn on the same edge slot to keep all 4 directions balanced in an endless loop
          particles[i] = createParticle(p.edge, 0);
          continue;
        }

        const x = sx + (tx - sx) * p.progress;
        const y = sy + (ty - sy) * p.progress;

        // Fade in gently from screen edge, then fade off visibility while falling toward the bar border
        const fadeIn = reducedMotion ? 1 : smoothstep(0, 0.14, p.progress);
        const fadeOut = Math.pow(
          Math.max(0, 1 - Math.max(0, (p.progress - 0.25) / 0.75)),
          1.45
        );
        const alpha = p.peakAlpha * fadeIn * fadeOut;

        if (alpha <= 0.005) continue;

        ctx.save();
        ctx.font = `${p.fontWeight} ${p.fontSize}px ${
          p.useMono ? monoFont : sansFont
        }`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = `rgba(${p.rgb}, ${alpha.toFixed(3)})`;
        ctx.fillText(p.word, x, y);
        ctx.restore();
      }
    }

    if (reducedMotion) {
      drawFrame(0);
      return () => {
        window.removeEventListener("resize", resizeCanvas);
      };
    }

    let rafId = 0;
    let lastTime = performance.now();

    function tick(now: number) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      drawFrame(dt);
      rafId = window.requestAnimationFrame(tick);
    }

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [anchorRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
