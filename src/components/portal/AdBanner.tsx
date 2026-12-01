import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { AdBannerData } from "@/domain/entities/banner";

interface AdBannerProps {
  banner: AdBannerData;
}

const THEME_STYLES: Record<
  AdBannerData["theme"],
  { bg: string; accent: string; badge: string }
> = {
  "salvador-blue": {
    bg: "bg-[#123B50]",
    accent: "text-[#D6A843]",
    badge: "bg-white/10 text-[#EAF0F2] border-white/20",
  },
  "agro-green": {
    bg: "bg-[#194A48]",
    accent: "text-[#D6A843]",
    badge: "bg-white/10 text-[#EAF0F2] border-white/20",
  },
  "commerce-gold": {
    bg: "bg-[#263746]",
    accent: "text-[#D6A843]",
    badge: "bg-[#D6A843] text-[#123B50] border-[#D6A843]",
  },
  "institutional-navy": {
    bg: "bg-[#1E3345]",
    accent: "text-[#D6A843]",
    badge: "bg-white/10 text-[#EAF0F2] border-white/20",
  },
};

export function AdBanner({ banner }: AdBannerProps) {
  const styles = THEME_STYLES[banner.theme] ?? THEME_STYLES["salvador-blue"];
  const isExternal =
    banner.href.startsWith("https://") || banner.href.startsWith("http://");

  if (banner.variant === "leaderboard") {
    const content = (
      <div
        className={`group relative flex min-h-[84px] w-full items-center justify-between gap-4 overflow-hidden rounded-sm border-l-4 border-[#D6A843] ${styles.bg} px-5 py-3.5 shadow-2xs transition hover:brightness-105 sm:px-7`}
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-4">
          <span
            className={`inline-flex w-fit items-center rounded-xs border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${styles.badge}`}
          >
            {banner.badgeText ?? "Publicidade"}
          </span>
          <div>
            <p
              className={`font-display text-lg font-black leading-tight tracking-tight sm:text-2xl ${styles.accent}`}
            >
              {banner.headline}
            </p>
            {banner.subheadline && (
              <p className="mt-0.5 text-xs font-medium text-white/90 sm:text-sm">
                {banner.subheadline}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 text-white">
          <div className="hidden text-right sm:block">
            <p className="text-xs font-extrabold uppercase tracking-wider">
              {banner.advertiser}
            </p>
            <p className="text-[10px] uppercase tracking-wider text-white/75">
              {banner.ctaLabel ?? "Saiba mais"}
            </p>
          </div>
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 transition group-hover:bg-[#D6A843] group-hover:text-[#123B50]">
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
      </div>
    );

    return (
      <aside aria-label={`Publicidade: ${banner.advertiser}`} className="w-full">
        {isExternal ? (
          <a href={banner.href} target="_blank" rel="noopener noreferrer">
            {content}
          </a>
        ) : (
          <Link href={banner.href}>{content}</Link>
        )}
      </aside>
    );
  }

  const cardContent = (
    <div
      className={`group relative flex min-h-[210px] w-full flex-col justify-between overflow-hidden rounded-sm border-t-4 border-[#D6A843] ${styles.bg} p-5 shadow-2xs transition hover:brightness-105`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center rounded-xs border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${styles.badge}`}
        >
          {banner.badgeText ?? "Publicidade"}
        </span>
        <span className="text-[10px] font-bold uppercase tracking-wider text-white/70">
          {banner.advertiser}
        </span>
      </div>

      <div className="my-4">
        {banner.subheadline && (
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-white/80">
            {banner.subheadline}
          </p>
        )}
        <p
          className={`font-display text-2xl font-black leading-tight tracking-tight ${styles.accent}`}
        >
          {banner.headline}
        </p>
      </div>

      <div className="flex items-center justify-between border-t border-white/15 pt-3 text-xs font-bold text-white">
        <span>{banner.ctaLabel ?? "Saiba mais"}</span>
        <ArrowUpRight
          className="h-4 w-4 text-[#D6A843] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          aria-hidden="true"
        />
      </div>
    </div>
  );

  return (
    <aside aria-label={`Publicidade: ${banner.advertiser}`} className="w-full">
      {isExternal ? (
        <a href={banner.href} target="_blank" rel="noopener noreferrer">
          {cardContent}
        </a>
      ) : (
        <Link href={banner.href}>{cardContent}</Link>
      )}
    </aside>
  );
}
