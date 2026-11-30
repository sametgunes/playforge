import type { MetadataRoute } from "next";
import { tools } from "@/tools/registry";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const toolEntries: MetadataRoute.Sitemap = tools.map((t) => ({
    url: `${site.url}/play/${t.slug}`,
    lastModified: new Date(t.createdAt),
    changeFrequency: "weekly",
    priority: t.featured ? 0.9 : 0.7,
  }));

  return [
    {
      url: site.url,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    ...toolEntries,
  ];
}
