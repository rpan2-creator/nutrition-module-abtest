"use client";

import type { Option } from "@/content/tests";

/**
 * Answer options for single- or multi-select items.
 * After `revealed`, the correct options turn green and wrong picks turn red.
 */
export function Options({
  name,
  options,
  multiple = false,
  value,
  onChange,
  revealed = false,
  correct,
  locked = false,
}: {
  name: string;
  options: Option[];
  multiple?: boolean;
  value: string | string[] | null;
  onChange: (v: string | string[]) => void;
  revealed?: boolean;
  correct?: string | string[];
  /** Answer is locked in but not yet revealed (e.g. while the learner explains it). */
  locked?: boolean;
}) {
  const picked = (id: string) => (Array.isArray(value) ? value.includes(id) : value === id);
  const isRight = (id: string) => (Array.isArray(correct) ? correct.includes(id) : correct === id);

  return (
    <div role={multiple ? "group" : "radiogroup"} className="grid gap-2">
      {options.map((o) => {
        const on = picked(o.id);
        let tone = on ? "border-ink bg-tray" : "border-line bg-tray hover:border-muted";
        if (revealed && isRight(o.id)) tone = "border-ok bg-ok-tint pop";
        else if (revealed && on) tone = "border-wrong bg-wrong-tint shake";
        if (o.aside) tone = on ? "border-ink bg-cream-2" : "border-dashed border-line bg-transparent text-muted hover:border-muted";
        return (
          <label
            key={o.id}
            className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3.5 text-[16px] transition-[border-color,background-color,transform] duration-150 active:scale-[0.99] ${tone} ${o.aside ? "mt-2" : ""} ${revealed || locked ? "cursor-default" : ""} ${locked && !on ? "opacity-55" : ""}`}
          >
            <input
              type={multiple ? "checkbox" : "radio"}
              name={name}
              checked={on}
              disabled={revealed || locked}
              onChange={() => {
                if (!multiple) return onChange(o.id);
                const cur = Array.isArray(value) ? value : [];
                if (on) return onChange(cur.filter((x) => x !== o.id));
                // "I'm not sure" can't be combined with a real answer.
                const asides = options.filter((x) => x.aside).map((x) => x.id);
                onChange(o.aside ? [o.id] : [...cur.filter((x) => !asides.includes(x)), o.id]);
              }}
              className="sr-only"
            />
            <span className={`mark ${multiple ? "square" : "round"} ${on ? "on" : ""}`} aria-hidden />
            <span className="flex-1">{o.text}</span>
            {revealed && isRight(o.id) && <span className="pop text-[13px] font-semibold text-ok">✓ Correct</span>}
            {revealed && on && !isRight(o.id) && (
              <span className="text-[13px] font-semibold text-wrong">Your pick</span>
            )}
          </label>
        );
      })}
    </div>
  );
}
