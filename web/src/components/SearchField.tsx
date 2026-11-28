import { useEffect, useRef } from "react";
import { Search, X } from "lucide-react";

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
  lead?: boolean;
}

export function SearchField({ value, onChange, onSubmit, placeholder, autoFocus, lead = true }: Props) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  return (
    <form
      className="search-field"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
    >
      {lead && (
        <span className="lead" aria-hidden="true">
          <Search size={19} />
        </span>
      )}
      <input
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? "ابحث باسم الدواء أو المادة الفعالة…"}
        aria-label="بحث عن دواء"
        autoComplete="off"
        enterKeyHint="search"
      />
      {value && (
        <button type="button" className="clear" aria-label="مسح البحث" onClick={() => onChange("")}>
          <X size={16} />
        </button>
      )}
      {onSubmit && (
        <button type="submit" className="search-submit">
          بحث
        </button>
      )}
    </form>
  );
}
