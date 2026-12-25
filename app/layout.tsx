import { connection } from "next/server";
import type { Metadata, Viewport } from "next";
import "@fontsource/lilita-one/latin-400.css";
import "@fontsource-variable/outfit";
import "./globals.css";
import { site } from "@/lib/games";
import { Arcade } from "@/components/Arcade";
export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: {
    default: "KhelPop – Free Indian Browser Games",
    template: "%s | KhelPop",
  },
  description:
    "Play original Indian arcade games on mobile or desktop. Dodge chappals, outsmart wardens, race autos and outrun a ghost in a haunted haveli.",
  alternates: { canonical: "/" },
  openGraph: {
    siteName: "KhelPop",
    title: "KhelPop – Play free Indian games",
    type: "website",
    images: ["/art/feature.jpg"],
  },
};
export const viewport: Viewport = {
  themeColor: "#FFFBEA",
  viewportFit: "cover",
};
export default async function Layout({ children }: { children: React.ReactNode }) {
  await connection();
  return (
    <html lang="en">
      <body>
        <Arcade>{children}</Arcade>
      </body>
    </html>
  );
}
