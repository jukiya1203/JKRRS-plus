import { useState, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-sakura-900/30 backdrop-blur-sm" onClick={onClose} />
      <div className="animate-slide-up relative w-full max-w-md rounded-t-3xl bg-white p-5 pb-8 shadow-2xl sm:rounded-3xl max-h-[90vh] overflow-y-auto">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-sakura-700">{title}</h2>
          <button onClick={onClose} className="rounded-full bg-sakura-50 p-2 text-sakura-600 active:scale-90 transition-transform" aria-label="閉じる">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function AmountInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative">
      <input
        inputMode="numeric"
        type="text"
        className="input pr-10 text-right text-xl font-bold"
        placeholder={placeholder ?? '0'}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^0-9]/g, ''))}
      />
      <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sakura-400 font-bold">円</span>
    </div>
  );
}

export function SectionTitle({ emoji, children }: { emoji: string; children: ReactNode }) {
  return (
    <h2 className="mb-2 flex items-center gap-1.5 text-sm font-extrabold text-sakura-700">
      <span>{emoji}</span>{children}
    </h2>
  );
}

export function ProgressBar({ percent, className = '' }: { percent: number; className?: string }) {
  const p = Math.max(0, Math.min(100, percent));
  return (
    <div className={`h-3 w-full overflow-hidden rounded-full bg-sakura-100 ${className}`}>
      <div
        className="h-full rounded-full bg-gradient-to-r from-sakura-400 to-sakura-500 transition-all duration-500"
        style={{ width: `${p}%` }}
      />
    </div>
  );
}

export function Toast({ message }: { message: string }) {
  return (
    <div className="animate-pop pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-6">
      <div className="rounded-full bg-gray-900/90 px-5 py-2.5 text-sm font-bold text-white shadow-xl">
        {message}
      </div>
    </div>
  );
}

export function useToast() {
  const [message, setMessage] = useState<string | null>(null);
  const show = (msg: string) => {
    setMessage(msg);
    window.setTimeout(() => setMessage(null), 2200);
  };
  const node = message ? <Toast message={message} /> : null;
  return { show, node };
}

export function EmptyState({ emoji, text }: { emoji: string; text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-center">
      <span className="text-4xl">{emoji}</span>
      <p className="text-sm font-bold text-sakura-400">{text}</p>
    </div>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-full bg-sakura-100 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`flex-1 rounded-full px-3 py-2 text-sm font-bold transition-all ${
            value === o.value ? 'bg-white text-sakura-600 shadow' : 'text-sakura-400'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function useForm(initial: Record<string, string>) {
  const [values, setValues] = useState(initial);
  const set = (k: string, v: string) => setValues((p) => ({ ...p, [k]: v }));
  return { values, set, reset: () => setValues(initial) };
}

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
