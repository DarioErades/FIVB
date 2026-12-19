import type { ReactNode } from 'react';

export interface ToggleOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

interface Props<T extends string> {
  value: T;
  options: [ToggleOption<T>, ToggleOption<T>];
  onChange: (value: T) => void;
  label: string;
}

/** Two-way sliding switch with an animated highlight behind the active option. */
export default function ToggleSwitch<T extends string>({ value, options, onChange, label }: Props<T>) {
  const activeIndex = options.findIndex((o) => o.value === value);

  return (
    <div
      role="group"
      aria-label={label}
      className="relative inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1 shadow-lg shadow-black/25"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-1 w-[calc(50%-0.25rem)] rounded-lg bg-gradient-to-r from-fuchsia-500 to-violet-500 shadow-lg shadow-fuchsia-500/30 transition-transform duration-300 ease-out"
        style={{ transform: `translateX(${activeIndex * 100}%)`, left: '0.25rem' }}
      />
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`relative z-10 flex w-32 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            option.value === value ? 'text-white' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {option.icon}
          {option.label}
        </button>
      ))}
    </div>
  );
}
