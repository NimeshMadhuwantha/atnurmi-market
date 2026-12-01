import type { MetadataRoute } from "next";
import { listPublishedArtworks } from "@/lib/firestore-rest";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes = ["", "/explore", "/artist-gigs", "/orders", "/about"];
  const staticRoutes: MetadataRoute.Sitemap = routes.map((route) => ({ url: `https://market.atnurmi.com${route}`, lastModified: new Date(), changeFrequency: route === "" || route === "/explore" ? "daily" : "monthly", priority: route === "" ? 1 : .8 }));
  try {
    const artworks = await listPublishedArtworks();
    return [...staticRoutes, ...artworks.map((art) => ({ url: `https://market.atnurmi.com/artworks/${art.id}`, lastModified: new Date(), changeFrequency: "weekly" as const, priority: .7 }))];
  } catch { return staticRoutes; }
}

