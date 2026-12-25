import { site, games, url } from "@/lib/games";
export default function sitemap() {
  return ["/", ...games.map(url), "/privacy"].map((path) => ({
    url: site + path,
  }));
}
