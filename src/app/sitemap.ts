import type { MetadataRoute } from "next";
import { portalService } from "@/application/services/portal-service";
import { articleRepository } from "@/infrastructure/repositories/article-repository";
import { classifiedBusinessRepository } from "@/infrastructure/repositories/classified-business-repository";
import { SITE_CONFIG } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, articles, classifieds] = await Promise.all([
    portalService.getAllCategories(false),
    articleRepository.findAll({
      status: "published",
      limit: 500,
      orderBy: "publishedAt",
    }),
    classifiedBusinessRepository.findAll({ activeOnly: true }),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_CONFIG.url,
      lastModified: new Date(),
      changeFrequency: "hourly",
      priority: 1.0,
    },
    {
      url: `${SITE_CONFIG.url}/classificados`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_CONFIG.url}/busca`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.5,
    },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: `${SITE_CONFIG.url}/categoria/${cat.slug}`,
    lastModified: new Date(cat.updatedAt),
    changeFrequency: "hourly",
    priority: 0.8,
  }));

  const articleRoutes: MetadataRoute.Sitemap = articles.map((article) => ({
    url: `${SITE_CONFIG.url}/noticia/${article.slug}`,
    lastModified: new Date(article.updatedAt),
    changeFrequency: "daily",
    priority: 0.9,
  }));

  const classifiedRoutes: MetadataRoute.Sitemap = classifieds.map((biz) => ({
    url: `${SITE_CONFIG.url}/classificados/${biz.slug}`,
    lastModified: new Date(biz.updatedAt),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [
    ...staticRoutes,
    ...categoryRoutes,
    ...articleRoutes,
    ...classifiedRoutes,
  ];
}
