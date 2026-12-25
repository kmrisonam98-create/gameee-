import { artwork, type Game } from "@/lib/games";

export function GameArt({
  game,
  featured = false,
  small = false,
  className,
}: {
  game: Game;
  featured?: boolean;
  small?: boolean;
  className?: string;
}) {
  const source = artwork(game, featured);
  const name = source.slice(5);
  const max =
    game.art === "bhoot" ? 1280 : name === "chappal.webp" ? 900 : 1440;
  return (
    <img
      className={className}
      alt=""
      loading={featured ? "eager" : "lazy"}
      fetchPriority={featured ? "high" : "auto"}
      decoding="async"
      sizes={
        small
          ? "88px"
          : featured
            ? className === "keyart"
              ? "(max-width: 1100px) 68vw, 830px"
              : "(max-width: 700px) calc(100vw - 24px), (max-width: 1100px) 70vw, 830px"
            : "(max-width: 700px) 45vw, (max-width: 990px) 31vw, 330px"
      }
      srcSet={
        "/art/sizes/384-" +
        name +
        " 384w, /art/sizes/768-" +
        name +
        " 768w, " +
        source +
        " " +
        max +
        "w"
      }
      src={source}
    />
  );
}
