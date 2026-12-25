import { useState } from 'react';
import { Languages } from 'lucide-react';

interface TranslatableTextProps {
  es: string;
  hy: string;
  className?: string;
  hyClassName?: string;
  showHintIcon?: boolean;
  block?: boolean;
  defaultOpen?: boolean;
}

export function TranslatableText({
  es,
  hy,
  className = '',
  hyClassName = '',
  showHintIcon = false,
  block = true,
  defaultOpen = false,
}: TranslatableTextProps) {
  const [open, setOpen] = useState(defaultOpen);

  if (!block) {
    return (
      <span className="inline">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setOpen((prev) => !prev);
          }}
          title="Haz clic para ver la traducción al armenio"
          className={`inline text-left transition-colors duration-150 cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C81E1E] hover:text-[#B91C1C] border-b border-dotted border-[#EA580C] hover:border-[#B91C1C] ${className}`}
        >
          {es}
        </button>
        {open && (
          <span
            className={`font-hy animate-reveal block mt-2 text-base leading-relaxed text-[#5C0A1E] bg-[#FFF0E3] border border-[#F5A87A] rounded-lg px-3.5 py-2 ${hyClassName}`}
          >
            {hy}
          </span>
        )}
      </span>
    );
  }

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        aria-expanded={open}
        className={`group w-full text-left transition-colors duration-150 cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C81E1E] ${className}`}
      >
        <span className="inline-flex items-baseline gap-2">
          <span className="group-hover:text-[#B91C1C] transition-colors duration-150">
            {es}
          </span>
          {showHintIcon && (
            <Languages
              className={`w-4 h-4 shrink-0 translate-y-[2px] transition-colors duration-150 ${
                open ? 'text-[#C81E1E]' : 'text-[#EA580C] group-hover:text-[#B91C1C]'
              }`}
              aria-hidden="true"
            />
          )}
        </span>
      </button>
      {open && (
        <p
          className={`font-hy animate-reveal mt-2 text-[15.5px] leading-relaxed text-[#5C0A1E] bg-[#FFF0E3] border border-[#F5A87A] rounded-lg px-3.5 py-2 ${hyClassName}`}
        >
          {hy}
        </p>
      )}
    </div>
  );
}
