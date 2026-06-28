import { type ComponentPropsWithoutRef, forwardRef } from "react";

interface InputProps extends ComponentPropsWithoutRef<"input"> {
  label?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, id, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={id} className="text-[11px] font-bold uppercase tracking-widest text-text-secondary">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={id}
          className={`w-full bg-bg-surface text-text-primary border border-border px-3 py-2.5 text-sm font-mono outline-none transition-colors duration-150 focus:border-f1-red placeholder:text-text-tertiary ${className ?? ""}`}
          style={{ borderRadius: 2 }}
          {...props}
        />
      </div>
    );
  }
);

Input.displayName = "Input";
export default Input;
