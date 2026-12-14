"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, MapPin, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  locationLabel,
  searchLocations,
  type PhLocation,
} from "@/lib/ph-locations";
import { cn } from "@/lib/utils";

type Props = {
  value: PhLocation | null;
  onChange: (loc: PhLocation | null) => void;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  delay?: number;
};

export function SignupLocationCombobox({
  value,
  onChange,
  required,
  disabled,
  className,
  delay = 0,
}: Props) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (value) setQuery(locationLabel(value));
  }, [value]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const results = useMemo(() => searchLocations(query, 20), [query]);

  function select(loc: PhLocation) {
    onChange(loc);
    setQuery(locationLabel(loc));
    setOpen(false);
  }

  function clear() {
    onChange(null);
    setQuery("");
    setOpen(true);
  }

  return (
    <motion.div
      ref={rootRef}
      className={cn("relative", className)}
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ type: "spring", damping: 22, stiffness: 200, delay }}
    >
      <div className="block">
        <motion.div
          className="relative flex items-center gap-4 border-b pb-2.5 transition-colors"
          animate={{
            borderColor: focused
              ? "rgba(99,102,241,0.85)"
              : "rgba(148,163,184,0.75)",
          }}
        >
          <MapPin
            className={cn(
              "h-[18px] w-[18px] shrink-0 transition-colors",
              focused ? "text-indigo-500" : "text-slate-400",
            )}
            strokeWidth={1.75}
          />
          <input
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-label="City or municipality"
            required={required && !value}
            disabled={disabled}
            autoComplete="off"
            value={query}
            placeholder="Search city or province"
            onFocus={() => {
              setFocused(true);
              setOpen(true);
            }}
            onBlur={() => setFocused(false)}
            onChange={(e) => {
              const next = e.target.value;
              setQuery(next);
              setOpen(true);
              if (
                value &&
                next.trim().toLowerCase() !== locationLabel(value).toLowerCase()
              ) {
                onChange(null);
              }
            }}
            className="auth-no-autofill auth-no-autofill--underline-light min-w-0 flex-1 bg-transparent pr-14 text-[15px] text-slate-900 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-70"
          />
          <div className="absolute right-0 top-1/2 flex -translate-y-1/2 items-center gap-0.5">
            {query && !disabled ? (
              <button
                type="button"
                aria-label="Clear location"
                onClick={clear}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:text-indigo-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
            <ChevronDown
              className={cn(
                "h-4 w-4 text-slate-400 transition",
                open && "rotate-180 text-indigo-500",
              )}
            />
          </div>
        </motion.div>
        <span className="mt-1.5 block text-[11px] text-slate-500">
          Pick your city from the list — required for your forge profile.
        </span>
      </div>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={listId}
            role="listbox"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute z-30 mt-2 max-h-52 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-[0_12px_40px_rgba(15,23,42,0.12)]"
          >
            {results.length === 0 ? (
              <li className="px-3 py-2.5 text-xs text-slate-500">
                No matching city or province
              </li>
            ) : (
              results.map((loc) => {
                const selected =
                  value?.city === loc.city && value?.province === loc.province;
                return (
                  <li
                    key={`${loc.city}|${loc.province}`}
                    role="option"
                    aria-selected={selected}
                  >
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => select(loc)}
                      className={cn(
                        "flex w-full cursor-pointer flex-col items-start px-3 py-2 text-left text-sm transition hover:bg-indigo-50",
                        selected && "bg-indigo-50/80",
                      )}
                    >
                      <span className="font-medium text-slate-900">
                        {loc.city}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {loc.province}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </motion.div>
  );
}