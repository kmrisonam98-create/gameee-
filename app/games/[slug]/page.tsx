import { notFound } from "next/navigation";
import { url, findGame, artwork } from "@/lib/games";
import GamePage from "@/components/GamePage";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const game = findGame((await params).slug);
  if (!game) notFound();
  return {
    title: "Play " + game.name + " online",
    description: game.objective,
    alternates: { canonical: url(game) },
    openGraph: {
      title: game.name + " | KhelPop",
      description: game.objective,
      url: url(game),
      images: [artwork(game, true).replace(".webp", ".jpg")],
    },
  };
}
export default async function Page({ params }: Props) {
  const game = findGame((await params).slug);
  if (!game) notFound();
  return <GamePage id={game.id} />;
}
