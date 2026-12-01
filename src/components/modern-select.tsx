"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CheckIcon, ChevronDownIcon } from "./icons";

export type SelectOption = { value: string; label: string };

type ModernSelectProps = {
  options: SelectOption[];
  value?: string | number;
  defaultValue?: string | number;
  onValueChange?: (value: string) => void;
  label?: string;
  ariaLabel?: string;
  name?: string;
  required?: boolean;
  className?: string;
};

export function ModernSelect({ options, value, defaultValue, onValueChange, label, ariaLabel, name, required, className = "" }: ModernSelectProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const controlled = value !== undefined;
  const [internalValue, setInternalValue] = useState(String(defaultValue ?? options[0]?.value ?? ""));
  const selectedValue = String(controlled ? value : internalValue);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === selectedValue));
  const selected = options[selectedIndex];
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(selectedIndex);
  const optionId = useMemo(() => `${id}-option`, [id]);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const choose = (index: number) => {
    const option = options[index];
    if (!option) return;
    if (!controlled) setInternalValue(option.value);
    onValueChange?.(option.value);
    setActiveIndex(index);
    setOpen(false);
  };

  const keyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      if (!open) { setOpen(true); setActiveIndex(selectedIndex); return; }
      setActiveIndex((current) => (current + direction + options.length) % options.length);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open) choose(activeIndex); else setOpen(true);
    } else if (event.key === "Escape") {
      setOpen(false);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex(event.key === "Home" ? 0 : options.length - 1);
    }
  };

  return <div ref={root} className={`modern-select ${open ? "open" : ""} ${className}`.trim()}>
    {name && <input type="hidden" name={name} value={selectedValue} required={required}/>} 
    <button type="button" className="modern-select-trigger" role="combobox" aria-label={ariaLabel ?? label} aria-expanded={open} aria-controls={`${id}-listbox`} aria-activedescendant={open ? `${optionId}-${activeIndex}` : undefined} onClick={() => { setOpen((current) => !current); setActiveIndex(selectedIndex); }} onKeyDown={keyDown}>
      <span className="modern-select-copy">{label && <small>{label}</small>}<strong>{selected?.label ?? "Select"}</strong></span><ChevronDownIcon size={16}/>
    </button>
    {open && <div id={`${id}-listbox`} className="modern-select-menu" role="listbox" aria-label={ariaLabel ?? label}>
      {options.map((option, index) => <button type="button" id={`${optionId}-${index}`} role="option" aria-selected={option.value === selectedValue} className={index === activeIndex ? "active" : ""} key={option.value} onPointerMove={() => setActiveIndex(index)} onClick={() => choose(index)}><span>{option.label}</span>{option.value === selectedValue && <CheckIcon size={15}/>}</button>)}
    </div>}
  </div>;
}
