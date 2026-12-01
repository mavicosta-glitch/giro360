import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Eye, Flame, MapPin, Store } from "lucide-react";
import type { Article } from "@/domain/entities/article";
import type { AdBannerData } from "@/domain/entities/banner";
import type { ClassifiedBusiness } from "@/domain/entities/classified-business";
import type { MenuCategoryItem } from "@/components/layout/MobileDrawer";
import { AdBanner } from "@/components/portal/AdBanner";
import { NewsletterBox } from "@/components/portal/NewsletterBox";
import { formatNumberPtBr } from "@/lib/formatters";

interface SidebarWidgetsProps {
  mostRead: Article[];
  categories: MenuCategoryItem[];
  banners?: AdBannerData[];
  featuredClassifieds?: ClassifiedBusiness[];
  showTopBanner?: boolean;
}

/**
 * Barra Lateral Editorial:
 * - Banner ativo cadastrado no painel (quando houver)
 * - Ranking "Mais Lidas"
 * - Vitrine Classificados Foco Bahia (dados reais do banco)
 * - Newsletter & Explorar Editorias
 */
export function SidebarWidgets({
  mostRead,
  categories,
  banners,
  featuredClassifieds = [],
  showTopBanner = true,
}: SidebarWidgetsProps) {
  const primaryBanner = banners?.[0] ?? null;
  const secondaryBanner = banners?.[1] ?? null;

  return (
    <aside aria-label="Destaques laterais" className="space-y-6">
      {showTopBanner && primaryBanner && <AdBanner banner={primaryBanner} />}

      {/* Widget Mais Lidas */}
      {mostRead.length > 0 && (
        <section
          aria-labelledby="most-read-heading"
          className="rounded-sm border border-[#123B50]/12 bg-white p-4 shadow-2xs"
        >
          <div className="flex items-center justify-between border-b-2 border-[#123B50] pb-2.5">
            <h2
              id="most-read-heading"
              className="flex items-center gap-2 font-display text-sm font-black uppercase tracking-wider text-[#123B50]"
            >
              <Flame className="h-4 w-4 text-[#D6A843]" aria-hidden="true" />
              Mais Lidas
            </h2>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Top 5
            </span>
          </div>

          <ol className="divide-y divide-slate-100">
            {mostRead.map((item, idx) => (
              <li key={item.id} className="py-3 first:pt-3 last:pb-1">
                <Link
                  href={`/noticia/${item.slug}`}
                  className="group flex items-start gap-3 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6A843]"
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xs font-display text-sm font-black ${
                      idx === 0
                        ? "bg-[#D6A843] text-[#123B50]"
                        : idx < 3
                          ? "bg-[#123B50] text-white"
                          : "bg-[#EAF0F2] text-[#263746]"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <span
                      className="text-[10px] font-extrabold uppercase tracking-wider"
                      style={{ color: item.categoryColor || "#123B50" }}
                    >
                      {item.categoryName}
                    </span>
                    <h3 className="mt-0.5 line-clamp-2 text-xs font-bold leading-snug text-[#263746] group-hover:text-[#123B50] group-hover:underline sm:text-[13px]">
                      {item.title}
                    </h3>
                    <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Eye className="h-3 w-3" aria-hidden="true" />
                      {formatNumberPtBr(item.views)} leituras
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Vitrine Real de Classificados Foco Bahia */}
      <section
        aria-labelledby="sidebar-classifieds-heading"
        className="rounded-sm border border-[#123B50]/15 bg-[#EAF0F2] p-4"
      >
        <div className="flex items-center justify-between border-b border-[#123B50]/15 pb-2">
          <h2
            id="sidebar-classifieds-heading"
            className="flex items-center gap-2 font-display text-xs font-black uppercase tracking-wider text-[#123B50]"
          >
            <Store className="h-4 w-4 text-[#D6A843]" aria-hidden="true" />
            Classificados Bahia
          </h2>
          <Link
            href="/classificados"
            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#123B50] hover:underline"
          >
            Ver guia
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>

        {featuredClassifieds.length > 0 ? (
          <ul className="mt-3 space-y-2.5">
            {featuredClassifieds.map((biz) => (
              <li key={biz.id}>
                <Link
                  href={`/classificados/${biz.slug}`}
                  className="group flex items-center gap-3 rounded-xs border border-[#123B50]/10 bg-white p-2 transition hover:border-[#D6A843]"
                >
                  <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xs bg-[#EAF0F2]">
                    <Image
                      src={biz.bannerImage}
                      alt={biz.name}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] font-extrabold uppercase tracking-wide text-[#9E7622]">
                      {biz.segment}
                    </span>
                    <p className="truncate font-display text-xs font-bold text-[#123B50] group-hover:underline">
                      {biz.name}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[10px] text-[#263746]/70">
                      <MapPin className="h-2.5 w-2.5 shrink-0 text-[#D6A843]" aria-hidden="true" />
                      {[biz.location.neighborhood, biz.location.city]
                        .filter(Boolean)
                        .join(" • ")}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-3 rounded-xs border border-[#123B50]/10 bg-white p-3">
            <p className="text-xs leading-relaxed text-[#263746]">
              Encontre empresas, lojas, produtos e serviços da Bahia com contato direto e mapa.
            </p>
            <Link
              href="/classificados"
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-xs bg-[#123B50] px-3 py-1.5 text-[11px] font-bold text-[#D6A843] transition hover:bg-[#263746]"
            >
              Explorar Classificados
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        )}
      </section>

      <NewsletterBox />

      {secondaryBanner && <AdBanner banner={secondaryBanner} />}

      {/* Mapa Rápido de Editorias */}
      {categories.length > 0 && (
        <section
          aria-labelledby="sidebar-categories-heading"
          className="rounded-sm border border-[#123B50]/12 bg-white p-4"
        >
          <h2
            id="sidebar-categories-heading"
            className="border-b border-[#123B50]/15 pb-2 font-display text-xs font-black uppercase tracking-wider text-[#123B50]"
          >
            Editorias
          </h2>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/categoria/${cat.slug}`}
                className="rounded-xs border border-[#123B50]/15 bg-[#EAF0F2] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#263746] transition-colors hover:border-[#123B50] hover:bg-[#123B50] hover:text-[#D6A843]"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </section>
      )}
    </aside>
  );
}
