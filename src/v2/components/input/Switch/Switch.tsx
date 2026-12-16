import { twMerge } from 'tailwind-merge';

interface SwitchProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  /** Id of an element describing the switch, e.g. an info tooltip. */
  'aria-describedby'?: string;
  className?: string;
  'data-testid'?: string;
}

const Switch = ({
  label,
  checked,
  onChange,
  disabled = false,
  'aria-describedby': describedBy,
  className,
  'data-testid': testId,
}: SwitchProps) => (
  <label
    className={twMerge(
      'inline-flex items-center gap-2 text-sm cursor-pointer select-none',
      disabled && 'cursor-not-allowed opacity-60',
      className
    )}
  >
    <input
      type="checkbox"
      role="switch"
      className="peer sr-only"
      checked={checked}
      disabled={disabled}
      onChange={(event) => onChange(event.target.checked)}
      aria-describedby={describedBy}
      data-testid={testId}
    />
    <span
      aria-hidden="true"
      className={twMerge(
        'relative h-5 w-9 shrink-0 rounded-full border border-input-border bg-shadow transition-colors duration-200',
        'peer-hover:border-input-border-hover peer-checked:border-text-primary peer-checked:bg-primary',
        'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-current',
        'after:absolute after:top-1/2 after:left-0.5 after:size-3.5 after:-translate-y-1/2 after:rounded-full',
        'after:bg-input-border after:transition-[translate,background-color] after:duration-200',
        'peer-checked:after:translate-x-4 peer-checked:after:bg-primary-fg'
      )}
    />
    {label}
  </label>
);

export default Switch;
