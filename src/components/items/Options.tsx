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

  const pictures = options.filter((o) => !o.aside).every((o) => o.img);
  if (pictures) {
    const real = options.filter((o) => !o.aside);
    const asides = options.filter((o) => o.aside);
    const toggle = (o: Option) => {
      const on = picked(o.id);
      if (!multiple) return onChange(o.id);
      const cur = Array.isArray(value) ? value : [];
      if (on) return onChange(cur.filter((x) => x !== o.id));
      const asideIds = options.filter((x) => x.aside).map((x) => x.id);
      onChange(o.aside ? [o.id] : [...cur.filter((x) => !asideIds.includes(x)), o.id]);
    };
    return (
      <div role={multiple ? "group" : "radiogroup"}>
        <div className={`grid gap-2.5 ${real.length === 5 ? "grid-cols-2 sm:grid-cols-5" : "grid-cols-2 sm:grid-cols-4"}`}>
          {real.map((o, i) => {
            const on = picked(o.id);
            let tone = on ? "border-ink bg-cream-2 shadow-[0_12px_26px_-16px_rgba(17,0,0,.7)]" : "border-transparent bg-tray shadow-[0_6px_18px_-14px_rgba(17,0,0,.6)] hover:border-ink/25";
            if (revealed && isRight(o.id)) tone = "border-ok bg-ok-tint pop";
            else if (revealed && on) tone = "border-wrong bg-wrong-tint shake";
            return (
              <label
                key={o.id}
                className={`group relative flex cursor-pointer flex-col items-center rounded-[22px] border-2 px-2 pb-3 pt-2 text-center transition-[border-color,background-color,box-shadow,transform] duration-200 hover:-translate-y-1 active:scale-[0.97] ${tone} ${revealed || locked ? "cursor-default hover:translate-y-0" : ""} ${locked && !on ? "opacity-55" : ""}`}
                style={{ animation: `rise .4s ${i * 0.06}s both` }}
              >
                <input type={multiple ? "checkbox" : "radio"} name={name} checked={on} disabled={revealed || locked} onChange={() => toggle(o)} className="sr-only" />
                <span className={`mark ${multiple ? "square" : "round"} ${on ? "on" : ""} absolute left-2.5 top-2.5`} aria-hidden />
                <img src={o.img} alt="" className={`illus h-20 w-20 object-contain transition-transform duration-300 sm:h-24 sm:w-24 ${on ? "scale-110 -rotate-3" : "group-hover:scale-105"}`} />
                <span className="mt-1.5 text-[14px] font-semibold leading-snug">{o.text}</span>
                {revealed && isRight(o.id) && <span className="pop mt-1 text-[12px] font-semibold text-ok">✓ Correct</span>}
                {revealed && on && !isRight(o.id) && <span className="mt-1 text-[12px] font-semibold text-wrong">Your pick</span>}
              </label>
            );
          })}
        </div>
        {asides.map((o) => {
          const on = picked(o.id);
          return (
            <label key={o.id} className={`mt-3 flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-[16px] transition-colors ${on ? "border-ink bg-cream-2" : "border-dashed border-line text-muted hover:border-muted"}`}>
              <input type={multiple ? "checkbox" : "radio"} name={name} checked={on} disabled={revealed || locked} onChange={() => toggle(o)} className="sr-only" />
              <span className={`mark ${multiple ? "square" : "round"} ${on ? "on" : ""}`} aria-hidden />
              <span className="flex-1">{o.text}</span>
            </label>
          );
        })}
      </div>
    );
  }

  // Short number answers ("9 kcal") show as big tiles.
  const NUM = /^(\d+)\s+(.+)$/;
  if (!multiple && options.filter((o) => !o.aside).every((o) => NUM.test(o.text))) {
    const real = options.filter((o) => !o.aside);
    const asides = options.filter((o) => o.aside);
    return (
      <div role="radiogroup">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {real.map((o, i) => {
            const [, num, unit] = o.text.match(NUM)!;
            const on = picked(o.id);
            let tone = on ? "border-ink bg-ink text-porcelain shadow-[0_14px_28px_-16px_rgba(17,0,0,.8)]" : "border-transparent bg-tray shadow-[0_6px_18px_-14px_rgba(17,0,0,.6)] hover:border-ink/25";
            if (revealed && isRight(o.id)) tone = "border-ok bg-ok-tint pop";
            else if (revealed && on) tone = "border-wrong bg-wrong-tint shake";
            return (
              <label
                key={o.id}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-[22px] border-2 px-2 py-5 text-center transition-[border-color,background-color,box-shadow,transform,color] duration-200 hover:-translate-y-1 active:scale-[0.97] ${tone} ${revealed || locked ? "cursor-default hover:translate-y-0" : ""}`}
                style={{ animation: `rise .4s ${i * 0.06}s both` }}
              >
                <input type="radio" name={name} checked={on} disabled={revealed || locked} onChange={() => onChange(o.id)} className="sr-only" />
                <span className="font-display text-[40px] font-bold leading-none tabular-nums">{num}</span>
                <span className={`mt-1 text-[13px] font-semibold ${on ? "text-porcelain/80" : "text-muted"}`}>{unit}</span>
              </label>
            );
          })}
        </div>
        {asides.map((o) => {
          const on = picked(o.id);
          return (
            <label key={o.id} className={`mt-3 flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-[16px] transition-colors ${on ? "border-ink bg-cream-2" : "border-dashed border-line text-muted hover:border-muted"}`}>
              <input type="radio" name={name} checked={on} disabled={revealed || locked} onChange={() => onChange(o.id)} className="sr-only" />
              <span className={`mark round ${on ? "on" : ""}`} aria-hidden />
              <span className="flex-1">{o.text}</span>
            </label>
          );
        })}
      </div>
    );
  }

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
