import { Suspense } from "react";
import { HomeView } from "./home-view";

export const instant = false;

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <HomeView />
    </Suspense>
  );
}