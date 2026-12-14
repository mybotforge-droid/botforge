"use client";

import { X } from "lucide-react";
import { sheetClose } from "@/components/member/sheet-ui";

export function SheetCloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Close" className={sheetClose}>
      <X className="h-4 w-4" strokeWidth={2.5} />
    </button>
  );
}