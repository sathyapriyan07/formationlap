import { type ComponentPropsWithoutRef, forwardRef } from "react";

interface SelectProps extends ComponentPropsWithoutRef<"select"> {
  label?: string;
  options: { value: string; label: string }[];
  placeholder?: string;
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, id, options, placeholder, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={id} className="text-[11px] font-bold uppercase tracking-widest text-text-secondary">
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={id}
          className={`w-full bg-bg-surface text-text-primary border border-border px-3 py-2.5 text-sm font-mono outline-none transition-colors duration-150 focus:border-f1-red appearance-none cursor-pointer ${className ?? ""}`}
          style={{ borderRadius: 2 }}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    );
  }
);

Select.displayName = "Select";
export default Select;
