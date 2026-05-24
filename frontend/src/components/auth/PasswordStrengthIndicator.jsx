'use client';

import { Check, X } from 'lucide-react';

const rules = [
  { label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { label: 'One uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { label: 'One number', test: (p) => /[0-9]/.test(p) },
  { label: 'One special character', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

export default function PasswordStrengthIndicator({ password }) {
  if (!password) return null;

  return (
    <ul className="mt-2 space-y-1">
      {rules.map((rule) => {
        const ok = rule.test(password);
        return (
          <li key={rule.label} className={`flex items-center gap-1.5 text-xs ${ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}>
            {ok
              ? <Check className="h-3 w-3 shrink-0" />
              : <X className="h-3 w-3 shrink-0 text-muted-foreground/50" />
            }
            {rule.label}
          </li>
        );
      })}
    </ul>
  );
}
