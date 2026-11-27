import { REGISTER_DESCRIPTIONS } from '@/lib/japanese';
import type { JapaneseRegister } from '@/types/api';
import { cn } from '@/lib/cn';

interface RegisterSelectorProps {
  value: JapaneseRegister;
  onChange: (next: JapaneseRegister) => void;
  compact?: boolean;
}

const REGISTERS: JapaneseRegister[] = ['polite', 'keigo', 'casual', 'literal'];

export function RegisterSelector({ value, onChange, compact = false }: RegisterSelectorProps) {
  return (
    <div className="inline-flex items-center gap-1 rounded-full p-1 glass-pill">
      {REGISTERS.map((reg) => {
        const meta = REGISTER_DESCRIPTIONS[reg];
        const active = value === reg;
        return (
          <button
            key={reg}
            type="button"
            title={`${meta.jpTag} — ${meta.description}`}
            onClick={() => onChange(reg)}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-medium transition-all cursor-pointer',
              active
                ? 'bg-slate-900 text-white shadow-xs dark:bg-white dark:text-slate-950'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white',
            )}
          >
            <span>{meta.label}</span>
            {!compact && (
              <span className="ml-1.5 hidden sm:inline opacity-70 font-jp text-[11px]">
                {reg === 'polite' ? '丁寧' : reg === 'keigo' ? '敬語' : reg === 'casual' ? '日常' : '直訳'}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
