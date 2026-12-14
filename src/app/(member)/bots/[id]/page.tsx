import { BotDetailView } from "./bot-detail-view";

type Props = { params: Promise<{ id: string }> };

export const instant = false;

export default async function BotDetailPage({ params }: Props) {
  const { id } = await params;
  return <BotDetailView botId={id} />;
}