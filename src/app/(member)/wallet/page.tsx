import { Suspense } from "react";
import { WalletView } from "./wallet-view";

export const instant = false;

export default function WalletPage() {
  return (
    <Suspense fallback={null}>
      <WalletView />
    </Suspense>
  );
}