"use client";

import { useRef } from "react";
import { ArrowRight } from "lucide-react";
import { FallingWordsCanvas } from "@/components/FallingWordsCanvas";
import { SAMPLE_REQUESTS } from "@/lib/samples";

interface PromptLandingProps {
  requestText: string;
  onChangeRequest: (value: string) => void;
  onGenerate: () => void;
  resumeDraftTitle: string | null;
  onResumeDraft: () => void;
}

export function PromptLanding({
  requestText,
  onChangeRequest,
  onGenerate,
  resumeDraftTitle,
  onResumeDraft,
}: PromptLandingProps) {
  const typingBarRef = useRef<HTMLDivElement | null>(null);

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && requestText.trim()) {
      e.preventDefault();
      onGenerate();
    }
  }

  return (
    <div className="relative flex min-h-[calc(100vh-68px)] w-full flex-col items-center justify-center overflow-hidden bg-[#0B0C0C] px-4 pb-16 pt-6 sm:px-6">
      {/* Ambient #FA3A5C radial glows & subtle sweeping orbital corner arcs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        {/* Two matching #FA3A5C glows drifting slowly across the screen, usually diagonally opposite */}
        <div className="animate-glow-orbit-a absolute left-0 top-0 -ml-[240px] -mt-[240px] h-[480px] w-[480px] rounded-full bg-[#FA3A5C]/[0.13] blur-[145px]" />
        <div className="animate-glow-orbit-b absolute left-0 top-0 -ml-[240px] -mt-[240px] h-[480px] w-[480px] rounded-full bg-[#FA3A5C]/[0.13] blur-[145px]" />

        {/* Top-left sweeping orbital arc */}
        <div
          className="absolute -left-[280px] -top-[300px] h-[640px] w-[640px] rounded-full border border-white/[0.12]"
          style={{
            background:
              "radial-gradient(circle at 75% 75%, rgba(255,255,255,0.03), transparent 65%)",
            maskImage:
              "radial-gradient(circle at 78% 78%, black 30%, transparent 72%)",
            WebkitMaskImage:
              "radial-gradient(circle at 78% 78%, black 30%, transparent 72%)",
          }}
        />

        {/* Bottom-right sweeping orbital arc */}
        <div
          className="absolute -bottom-[320px] -right-[260px] h-[660px] w-[660px] rounded-full border border-white/[0.12]"
          style={{
            background:
              "radial-gradient(circle at 25% 25%, rgba(255,255,255,0.03), transparent 65%)",
            maskImage:
              "radial-gradient(circle at 22% 22%, black 30%, transparent 72%)",
            WebkitMaskImage:
              "radial-gradient(circle at 22% 22%, black 30%, transparent 72%)",
          }}
        />
      </div>

      {/* Gravity-falling words coming from all 4 screen edges toward the typing bar border */}
      <FallingWordsCanvas anchorRef={typingBarRef} />

      <div className="animate-page-arrive relative z-10 flex w-full max-w-[780px] flex-col items-center">
        {/* Headline with #FA3A5C highlight */}
        <div className="text-center">
          <h2 className="font-display text-5xl leading-[0.98] tracking-[-0.01em] text-[#F4F4F4] sm:text-6xl md:text-[64px]">
            <span className="block">Clear questions.</span>
            <span className="block text-[#FA3A5C]">
              Better Projects.
            </span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#9E9EA6]">
            Paste any client message or idea below. Gemini separates what is
            confirmed from what is unclear or missing — ready to edit and share.
          </p>
        </div>

        {/* Wider Centered Glassmorphism Typing Bar with anticlockwise #FA3A5C glow */}
        <div className="group relative mt-8 w-full">
          {/* Soft diffused anticlockwise outer #FA3A5C halo */}
          <div
            aria-hidden="true"
            className="typing-bar-halo-mask pointer-events-none absolute -inset-[3px] z-0 overflow-hidden rounded-[19px] opacity-65 blur-[9px] transition-opacity duration-300 group-focus-within:opacity-95"
          >
            <div
              className="animate-border-orbit-ccw absolute left-1/2 top-1/2 h-[1100px] w-[1100px]"
              style={{
                background:
                  "conic-gradient(from 0deg, transparent 0deg 220deg, rgba(250, 58, 92, 0.35) 265deg, rgba(250, 58, 92, 0.95) 312deg, rgba(255, 118, 143, 0.85) 340deg, transparent 360deg)",
              }}
            />
          </div>

          {/* Crisp 1.5px anticlockwise border light */}
          <div
            aria-hidden="true"
            className="typing-bar-border-mask pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-2xl opacity-85 transition-opacity duration-300 group-focus-within:opacity-100"
          >
            <div
              className="animate-border-orbit-ccw absolute left-1/2 top-1/2 h-[1100px] w-[1100px]"
              style={{
                background:
                  "conic-gradient(from 0deg, rgba(255, 255, 255, 0.14) 0deg 215deg, rgba(250, 58, 92, 0.45) 265deg, rgba(250, 58, 92, 0.98) 312deg, rgba(255, 118, 143, 0.9) 340deg, rgba(255, 255, 255, 0.14) 360deg)",
              }}
            />
          </div>

          <div
            ref={typingBarRef}
            className="relative z-10 w-full overflow-hidden rounded-2xl border border-white/15 bg-white/[0.045] p-4 shadow-[0_24px_80px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-2xl backdrop-saturate-150 transition-all duration-300 group-focus-within:border-[#FA3A5C]/45 group-focus-within:bg-white/[0.065]"
          >
            {/* Specular glass rim */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-b from-white/[0.06] via-transparent to-black/25"
            />

            <div className="relative z-10">
              <textarea
                value={requestText}
                onChange={(e) => onChangeRequest(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={5}
                autoFocus
                aria-label="Paste your project request"
                placeholder="Paste a client email, Slack thread, WhatsApp message, or rough project idea..."
                className="w-full resize-none rounded-xl bg-transparent px-3 py-2 text-[15px] leading-relaxed text-[#F4F4F4] placeholder:text-[#6E6E78] focus:outline-none"
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-2 pt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-0.5 text-xs font-medium text-[#8E8E96]">
                    Try:
                  </span>
                  {SAMPLE_REQUESTS.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => onChangeRequest(sample.text)}
                      title={sample.context}
                      className="rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-[11px] font-medium text-[#D6D6DC] backdrop-blur-md transition-colors hover:border-[#FA3A5C]/55 hover:bg-white/[0.1] hover:text-[#F4F4F4]"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={onGenerate}
                  disabled={!requestText.trim()}
                  className="inline-flex items-center gap-2 rounded-full bg-[#FA3A5C] px-5 py-2 text-xs font-semibold text-[#F4F4F4] transition-colors hover:bg-[#FF5270] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FA3A5C] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-[#787882]"
                >
                  <span>Generate Brief</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.25} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Secondary subtle hints centered below */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-2 text-xs text-[#8E8E96]">
          <span>Press Ctrl + Enter to submit</span>
          {resumeDraftTitle && (
            <>
              <span aria-hidden="true" className="text-white/20">
                |
              </span>
              <button
                type="button"
                onClick={onResumeDraft}
                className="font-medium text-[#B8B8C0] underline decoration-white/25 underline-offset-4 transition-colors hover:text-[#FA3A5C] hover:decoration-[#FA3A5C]/60"
              >
                Resume last brief: {resumeDraftTitle}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
