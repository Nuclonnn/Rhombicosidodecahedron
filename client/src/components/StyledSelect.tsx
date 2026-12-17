import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

interface StyledSelectProps<T extends string = string> {
  label: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  tone?: 'dark' | 'light';
  compact?: boolean;
  disabled?: boolean;
}

export function StyledSelect<T extends string = string>({
  label,
  value,
  options,
  onChange,
  tone = 'dark',
  compact = false,
  disabled = false,
}: StyledSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const valueId = useId();
  const listboxId = useId();

  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const selectedOption = options[selectedIndex];

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [open]);

  function openMenu() {
    if (disabled || options.length === 0) {
      return;
    }
    setActiveIndex(selectedIndex);
    setOpen(true);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled || options.length === 0) {
      return;
    }

    if (event.key === 'Escape' || event.key === 'Tab') {
      setOpen(false);
      return;
    }

    if (event.key === 'Home') {
      event.preventDefault();
      if (!open) openMenu();
      setActiveIndex(0);
      return;
    }

    if (event.key === 'End') {
      event.preventDefault();
      if (!open) openMenu();
      setActiveIndex(options.length - 1);
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) {
        openMenu();
      } else {
        setActiveIndex((prev) => (prev + 1) % options.length);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        openMenu();
      } else {
        setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
      }
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!open) {
        openMenu();
      } else {
        const chosen = options[activeIndex];
        if (chosen) {
          onChange(chosen.value);
        }
        setOpen(false);
      }
    }
  }

  const isLight = tone === 'light';
  const activeOptionId = open && options[activeIndex] ? `${listboxId}-opt-${activeIndex}` : undefined;

  return (
    <div ref={containerRef} className={`relative flex flex-col ${compact ? 'gap-1' : 'gap-1.5'}`}>
      <span
        id={labelId}
        className={
          compact
            ? isLight
              ? 'text-[11px] font-bold text-[#181913]'
              : 'text-[11px] font-bold text-[#E1E0C3]'
            : isLight
              ? 'text-xs font-semibold uppercase tracking-wider text-[#22241C]'
              : 'text-xs font-semibold uppercase tracking-wider text-[#E1E0C3]'
        }
      >
        {label}
      </span>

      <button
        type="button"
        disabled={disabled}
        aria-labelledby={`${labelId} ${valueId}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={activeOptionId}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
        className={
          isLight
            ? `flex ${compact ? 'min-h-[42px] min-w-44 py-2' : 'min-w-52 py-2.5'} items-center justify-between gap-3 border border-[#181913] bg-[#F5F4EA] px-3.5 text-left text-sm font-medium text-[#181913] disabled:cursor-not-allowed disabled:opacity-60`
            : `flex ${compact ? 'min-h-[42px] min-w-44 py-2' : 'min-w-52 py-2.5'} items-center justify-between gap-3 border border-[#8B8A74] bg-[#22241C] px-3.5 text-left text-sm font-medium text-[#F5F4EA] hover:border-[#FDE844] disabled:cursor-not-allowed disabled:opacity-60`
        }
      >
        <span id={valueId}>{selectedOption?.label ?? ''}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-labelledby={labelId}
          className={
            isLight
              ? 'absolute top-full right-0 left-0 z-30 mt-1 border border-[#181913] bg-[#F5F4EA] shadow-lg'
              : 'absolute top-full right-0 left-0 z-30 mt-1 border border-[#FDE844] bg-[#181913] shadow-lg'
          }
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            const isActive = index === activeIndex;
            return (
              <li
                key={option.value}
                id={`${listboxId}-opt-${index}`}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={
                  isLight
                    ? `cursor-pointer px-3.5 py-2.5 text-sm ${
                        isSelected
                          ? 'bg-[#181913] font-semibold text-[#FDE844]'
                          : isActive
                            ? 'bg-[#E1E0C3] text-[#181913]'
                            : 'text-[#181913]'
                      }`
                    : `cursor-pointer px-3.5 py-2.5 text-sm ${
                        isSelected
                          ? 'bg-[#FDE844] font-semibold text-[#181913]'
                          : isActive
                            ? 'bg-[#22241C] text-[#FDE844]'
                            : 'text-[#F5F4EA]'
                      }`
                }
              >
                {option.label}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
