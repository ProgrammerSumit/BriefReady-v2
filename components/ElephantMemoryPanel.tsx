"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { DEFAULT_ELEPHANT_PREFERENCES } from "@/lib/samples";
import type {
  BriefTone,
  ElephantPreferences,
  RoleStyle,
  StrictnessMode,
} from "@/types/brief";

interface ElephantMemoryPanelProps {
  preferences: ElephantPreferences;
  onChange: (next: ElephantPreferences) => void;
  onClose: () => void;
}

const ROLE_OPTIONS: Array<{ value: RoleStyle; label: string }> = [
  { value: "product-studio", label: "Product Studio" },
  { value: "freelance-dev", label: "Freelancer" },
  { value: "agency-lead", label: "Agency" },
  { value: "student-builder", label: "Student / Solo" },
];

const STRICTNESS_OPTIONS: Array<{
  value: StrictnessMode;
  label: string;
  hint: string;
}> = [
  {
    value: "strict",
    label: "Strict — Don't guess",
    hint: "(Flags every unclear detail)",
  },
  {
    value: "balanced",
    label: "Balanced — Light defaults",
    hint: "(Fills in obvious small gaps)",
  },
];

const TONE_OPTIONS: Array<{ value: BriefTone; label: string }> = [
  { value: "client-friendly", label: "Warm & Friendly" },
  { value: "direct", label: "Short & Direct" },
  { value: "technical", label: "Technical" },
];

export function ElephantMemoryPanel({
  preferences,
  onChange,
  onClose,
}: ElephantMemoryPanelProps) {
  const [newRule, setNewRule] = useState("");

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function handleAddRule() {
    const trimmed = newRule.trim();
    if (!trimmed) return;
    if (preferences.customRules.includes(trimmed)) {
      setNewRule("");
      return;
    }
    onChange({
      ...preferences,
      customRules: [...preferences.customRules, trimmed],
    });
    setNewRule("");
  }

  function handleRemoveRule(index: number) {
    onChange({
      ...preferences,
      customRules: preferences.customRules.filter((_, i) => i !== index),
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Context Vault preferences"
        className="animate-page-arrive relative flex h-full w-full max-w-[480px] flex-col overflow-hidden border-l border-white/10 bg-[#18181C]/90 shadow-[-20px_0_60px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
      >
        {/* Scrollable Inner Content */}
        <div className="relative z-10 flex flex-1 flex-col overflow-y-auto px-6 py-6 sm:px-7">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-serif text-[24px] font-semibold leading-tight tracking-[-0.015em] text-[#F4F4F4]">
                Context <span className="text-[#FA3A5C]">Vault</span>
              </h2>
              <p className="mt-2 max-w-[290px] text-[13px] leading-relaxed text-[#9E9EA6]">
                Saved brief preferences — automatically applied every time you
                generate a new brief.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onChange(DEFAULT_ELEPHANT_PREFERENCES)}
                className="text-xs font-medium text-[#9E9EA6] underline decoration-white/20 underline-offset-4 transition-colors hover:text-[#F4F4F4]"
                title="Restore default preferences"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Context Vault"
                className="rounded-full p-1 text-[#9E9EA6] transition-colors hover:bg-white/10 hover:text-[#F4F4F4]"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <div className="mt-6 space-y-6">
            {/* 01 / Role */}
            <section aria-label="Role selection">
              <p className="font-mono text-[11px] tracking-[0.08em] text-[#8E8E96]">
                01 / Role
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-[#0B0C0C]/80 p-1 sm:grid-cols-4 sm:rounded-full">
                {ROLE_OPTIONS.map((opt) => {
                  const active = preferences.roleStyle === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        onChange({ ...preferences, roleStyle: opt.value })
                      }
                      className={`rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-colors sm:rounded-full ${
                        active
                          ? "border border-[#FA3A5C]/50 bg-[#FA3A5C]/15 text-[#F4F4F4]"
                          : "border border-transparent text-[#8E8E96] hover:text-[#F4F4F4]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] text-[#8E8E96]">
                Adjusts deliverables &amp; framing
              </p>
            </section>

            {/* 02 / Strictness & 03 / Question Style */}
            <div className="grid gap-4 sm:grid-cols-12">
              <section
                aria-label="Strictness selection"
                className="sm:col-span-6"
              >
                <p className="font-mono text-[11px] tracking-[0.08em] text-[#8E8E96]">
                  02 / Strictness
                </p>
                <div className="mt-2.5 space-y-2">
                  {STRICTNESS_OPTIONS.map((opt) => {
                    const active = preferences.strictness === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          onChange({ ...preferences, strictness: opt.value })
                        }
                        className={`relative flex w-full flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-colors ${
                          active
                            ? "border-[#FA3A5C]/55 bg-[#FA3A5C]/12 text-[#F4F4F4]"
                            : "border-white/10 bg-[#0B0C0C]/55 text-[#9E9EA6] hover:border-white/20 hover:text-[#F4F4F4]"
                        }`}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-[#FA3A5C]"
                          />
                        )}
                        <span className="pr-3 text-xs font-medium">
                          {opt.label}
                        </span>
                        <span className="mt-0.5 text-[11px] text-[#8E8E96]">
                          {opt.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section
                aria-label="Question style selection"
                className="sm:col-span-6"
              >
                <p className="font-mono text-[11px] tracking-[0.08em] text-[#8E8E96]">
                  03 / Question style
                </p>
                <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-[#0B0C0C]/80 p-1">
                  {TONE_OPTIONS.map((opt) => {
                    const active = preferences.briefTone === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          onChange({ ...preferences, briefTone: opt.value })
                        }
                        className={`flex items-center justify-center rounded-xl px-2 py-2 text-center text-[11px] leading-tight transition-colors ${
                          active
                            ? "bg-[#FA3A5C] font-semibold text-[#F4F4F4]"
                            : "font-medium text-[#8E8E96] hover:text-[#F4F4F4]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* 04 / Saved Rules */}
            <section
              aria-label="Saved rules"
              className="border-t border-white/10 pt-5"
            >
              <p className="font-mono text-[11px] tracking-[0.08em] text-[#8E8E96]">
                04 / Saved rules
              </p>
              <p className="mt-2 text-[13px] font-medium text-[#D6D6DC]">
                Always remember to check ({preferences.customRules.length})
              </p>

              <ul className="mt-3 divide-y divide-white/10">
                {preferences.customRules.length === 0 && (
                  <li className="py-3 text-xs text-[#8E8E96]">
                    No custom rules yet. Add anything you always want checked
                    below.
                  </li>
                )}
                {preferences.customRules.map((rule, index) => (
                  <li
                    key={`${rule}-${index}`}
                    className="flex items-start justify-between gap-3 py-3 text-[13px] text-[#E6E6EA]"
                  >
                    <div className="flex items-start gap-3">
                      <span className="tabular-nums mt-0.5 font-mono text-[11px] text-[#8E8E96]">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="leading-relaxed">{rule}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveRule(index)}
                      aria-label={`Remove rule ${index + 1}`}
                      className="shrink-0 rounded-md p-1 text-[#8E8E96] transition-colors hover:bg-[#FA3A5C]/15 hover:text-[#FA3A5C]"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Bottom Add Rule Bar */}
          <div className="relative mt-auto pt-6">
            <div className="flex items-center gap-2 rounded-full border border-white/12 bg-[#0B0C0C]/90 p-1.5 pl-4 transition-colors focus-within:border-[#FA3A5C]/60">
              <input
                type="text"
                value={newRule}
                onChange={(e) => setNewRule(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddRule();
                  }
                }}
                placeholder="e.g., Always ask who provides final copy and logos..."
                className="min-w-0 flex-1 bg-transparent text-xs text-[#F4F4F4] placeholder:text-[#6E6E78] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddRule}
                disabled={!newRule.trim()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FA3A5C] px-3.5 py-1.5 text-xs font-semibold text-[#F4F4F4] transition-colors hover:bg-[#FF5270] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-[#787882]"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                Add Rule
              </button>
            </div>

            <p className="mt-3 text-[11px] text-[#8E8E96]">
              Stored locally in your browser
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
