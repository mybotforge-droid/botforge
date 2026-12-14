"use client";

import { useEffect, useState } from "react";
import { BotPricingPromoModal } from "@/components/member/BotPricingPromoModal";
import { consumePostLoginPricingPromo } from "@/lib/post-login-promo";

export function PostLoginPromoHost() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (consumePostLoginPricingPromo()) setOpen(true);
  }, []);

  return (
    <BotPricingPromoModal open={open} onClose={() => setOpen(false)} />
  );
}