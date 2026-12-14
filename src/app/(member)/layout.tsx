import { PhoneFrame } from "@/components/PhoneFrame";
import { MintBottomNav } from "@/components/mint/MintBottomNav";
import { ImmersiveWatchProvider } from "@/components/member/ImmersiveWatchContext";
import { MemberMotionConfig } from "@/components/member/MemberMotionConfig";
import { PostLoginPromoHost } from "@/components/member/PostLoginPromoHost";
import { TabTransition } from "@/components/member/TabTransition";
import { PwaInstallPrompt } from "@/components/PwaInstallPrompt";

export default function MemberLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PhoneFrame>
      <ImmersiveWatchProvider>
        <MemberMotionConfig>
          <div className="flex min-h-0 flex-1 flex-col">
            <TabTransition>{children}</TabTransition>
          </div>
          <MintBottomNav />
          <PwaInstallPrompt />
          <PostLoginPromoHost />
        </MemberMotionConfig>
      </ImmersiveWatchProvider>
    </PhoneFrame>
  );
}
