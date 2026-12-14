import { GameStage } from "@/components/game/GameStage";

export default function GameLaunchPage({
  params,
}: {
  params: { slug: string };
}) {
  return <GameStage slug={params.slug} />;
}
