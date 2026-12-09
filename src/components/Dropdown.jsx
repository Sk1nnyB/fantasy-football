import { ChevronDown } from "lucide-react";
import "./dropdown.css";

/**
 * @typedef {{ value: string, label: string, disabled?: boolean }} DropdownOption
 */

/**
 * A labelled drop-down list. It wraps the browser's own <select>, so it works
 * with the keyboard, screen readers and the phone's native picker.
 *
 * Pass `value` and `onChange` (called with the chosen value) to control it,
 * or `name` and `defaultValue` to use it inside a plain form.
 *
 * @param {{
 *   label?: string,
 *   options: DropdownOption[],
 *   value?: string,
 *   onChange?: (value: string) => void,
 *   inline?: boolean,
 *   className?: string,
 * } & Omit<import('react').SelectHTMLAttributes<HTMLSelectElement>, 'onChange'>} props
 */
export default function Dropdown({
  label,
  options,
  value,
  onChange,
  inline = false,
  className = "",
  ...selectProps
}) {
  return (
    <label className={`dropdown${inline ? " dropdown-inline" : ""} ${className}`.trim()}>
      {label && <span className="dropdown-label">{label}</span>}
      <span className="dropdown-control">
        <select
          value={value}
          onChange={onChange ? (event) => onChange(event.target.value) : undefined}
          {...selectProps}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown size={14} className="dropdown-chevron" aria-hidden="true" />
      </span>
    </label>
  );
}
