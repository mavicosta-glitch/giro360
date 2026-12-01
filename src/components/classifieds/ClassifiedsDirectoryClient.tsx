"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  MapPin,
  MessageCircle,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import {
  buildWhatsAppLink,
  type ClassifiedBusiness,
} from "@/domain/entities/classified-business";

interface ClassifiedsDirectoryClientProps {
  businesses: ClassifiedBusiness[];
}

export function ClassifiedsDirectoryClient({
  businesses,
}: ClassifiedsDirectoryClientProps) {
  const [search, setSearch] = useState("");
  const [selectedSegment, setSelectedSegment] = useState("all");
  const [selectedCity, setSelectedCity] = useState("all");

  const segments = useMemo(() => {
    const unique = Array.from(new Set(businesses.map((b) => b.segment))).sort(
      (a, b) => a.localeCompare(b, "pt-BR")
    );
    return unique;
  }, [businesses]);

  const cities = useMemo(() => {
    const unique = Array.from(
      new Set(businesses.map((b) => b.location.city).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b, "pt-BR"));
    return unique;
  }, [businesses]);

  const filteredBusinesses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return businesses.filter((biz) => {
      if (selectedSegment !== "all" && biz.segment !== selectedSegment) {
        return false;
      }
      if (selectedCity !== "all" && biz.location.city !== selectedCity) {
        return false;
      }
      if (!q) return true;
      return (
        biz.name.toLowerCase().includes(q) ||
        biz.segment.toLowerCase().includes(q) ||
        biz.tagline.toLowerCase().includes(q) ||
        biz.description.toLowerCase().includes(q) ||
        biz.location.city.toLowerCase().includes(q) ||
        biz.location.neighborhood.toLowerCase().includes(q) ||
        biz.products.some(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q)
        )
      );
    });
  }, [businesses, search, selectedSegment, selectedCity]);

  const featuredBusinesses = useMemo(
    () => filteredBusinesses.filter((b) => b.isFeatured),
    [filteredBusinesses]
  );

  const hasFilters =
    search.trim().length > 0 ||
    selectedSegment !== "all" ||
    selectedCity !== "all";

  return (
    <div className="space-y-8">
      {/* Barra de Busca e Filtros */}
      <section
        aria-label="Filtros dos classificados"
        className="rounded-lg border border-[#123B50]/15 bg-[#EAF0F2] p-4 sm:p-5"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-7">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#263746]/55"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar empresa, produto, serviço, bairro ou cidade..."
              aria-label="Buscar nos classificados"
              className="w-full rounded-md border border-[#123B50]/20 bg-white py-2.5 pl-9 pr-3 text-sm text-[#263746] placeholder:text-[#263746]/55 focus:border-[#123B50] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filtrar por cidade"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full rounded-md border border-[#123B50]/20 bg-white px-3 py-2.5 text-sm font-semibold text-[#263746] focus:border-[#123B50] focus:outline-none"
            >
              <option value="all">Todas as Cidades ({cities.length})</option>
              {cities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-2 md:col-span-2 md:justify-end">
            <span className="text-xs font-bold text-[#123B50]">
              {filteredBusinesses.length}{" "}
              {filteredBusinesses.length === 1 ? "empresa" : "empresas"}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSelectedSegment("all");
                  setSelectedCity("all");
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#123B50]/25 bg-white px-2.5 py-1.5 text-xs font-bold text-[#123B50] hover:bg-[#123B50] hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Limpar
              </button>
            )}
          </div>
        </div>

        {/* Chips de Segmentos */}
        {segments.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedSegment("all")}
              className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                selectedSegment === "all"
                  ? "bg-[#123B50] text-[#D6A843] shadow-2xs"
                  : "border border-[#123B50]/20 bg-white text-[#263746] hover:border-[#123B50]"
              }`}
            >
              Todos os Segmentos
            </button>
            {segments.map((seg) => (
              <button
                key={seg}
                type="button"
                onClick={() => setSelectedSegment(seg)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  selectedSegment === seg
                    ? "bg-[#123B50] text-[#D6A843] shadow-2xs"
                    : "border border-[#123B50]/20 bg-white text-[#263746] hover:border-[#123B50]"
                }`}
              >
                {seg}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Banners em Destaque */}
      {featuredBusinesses.length > 0 && (
        <section aria-labelledby="featured-classifieds-heading">
          <div className="mb-4 flex items-center justify-between border-b-2 border-[#123B50] pb-2">
            <h2
              id="featured-classifieds-heading"
              className="flex items-center gap-2 font-display text-lg font-black uppercase tracking-tight text-[#123B50]"
            >
              <Sparkles className="h-5 w-5 text-[#D6A843]" aria-hidden="true" />
              Empresas em Destaque
            </h2>
            <span className="text-xs font-semibold text-[#263746]/70">
              Banners & Vitrine Premium
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {featuredBusinesses.map((biz) => {
              const whatsappUrl = buildWhatsAppLink(
                biz.whatsapp,
                `Olá! Vi a empresa ${biz.name} nos Classificados do Foco Bahia.`
              );
              return (
                <article
                  key={biz.id}
                  className="group overflow-hidden rounded-lg border-2 border-[#D6A843]/60 bg-white shadow-sm transition hover:border-[#D6A843] hover:shadow-md"
                >
                  <Link
                    href={`/classificados/${biz.slug}`}
                    className="relative block aspect-[16/7] w-full overflow-hidden bg-[#123B50]"
                  >
                    <Image
                      src={biz.bannerImage}
                      alt={`Banner promocional da empresa ${biz.name}`}
                      fill
                      unoptimized
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#123B50]/90 via-[#123B50]/35 to-transparent" />
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-xs bg-[#D6A843] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#123B50]">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      Destaque • {biz.segment}
                    </span>

                    <div className="absolute inset-x-3 bottom-3 flex items-end gap-3">
                      {biz.logoImage && (
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md border-2 border-white bg-white shadow-sm">
                          <Image
                            src={biz.logoImage}
                            alt={`Logo ${biz.name}`}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </div>
                      )}
                      <div className="min-w-0 text-white">
                        <h3 className="truncate font-display text-lg font-black leading-tight sm:text-xl">
                          {biz.name}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-[#EAF0F2]">
                          <MapPin
                            className="h-3.5 w-3.5 shrink-0 text-[#D6A843]"
                            aria-hidden="true"
                          />
                          <span className="truncate">
                            {[
                              biz.location.neighborhood,
                              biz.location.city,
                              biz.location.state,
                            ]
                              .filter(Boolean)
                              .join(" • ")}
                          </span>
                        </p>
                      </div>
                    </div>
                  </Link>

                  <div className="space-y-3 p-4">
                    {biz.tagline && (
                      <p className="line-clamp-2 text-sm text-[#263746]">
                        {biz.tagline}
                      </p>
                    )}

                    {biz.products.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {biz.products.slice(0, 3).map((prod) => (
                          <span
                            key={prod.id}
                            className="inline-flex items-center gap-1 rounded bg-[#EAF0F2] px-2 py-1 text-[11px] font-semibold text-[#123B50]"
                          >
                            <ShoppingBag
                              className="h-3 w-3 text-[#D6A843]"
                              aria-hidden="true"
                            />
                            {prod.name}
                            {prod.price ? (
                              <strong className="ml-0.5 text-[#263746]">
                                ({prod.price})
                              </strong>
                            ) : null}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#123B50]/10 pt-3">
                      <div className="flex items-center gap-3 text-[11px] font-semibold text-[#263746]/75">
                        <span className="inline-flex items-center gap-1">
                          <ShoppingBag className="h-3.5 w-3.5 text-[#123B50]" aria-hidden="true" />
                          {biz.products.length}{" "}
                          {biz.products.length === 1 ? "produto" : "produtos"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Camera className="h-3.5 w-3.5 text-[#123B50]" aria-hidden="true" />
                          {biz.galleryImages.length + 1} fotos
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {whatsappUrl && (
                          <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            WhatsApp
                          </a>
                        )}
                        <Link
                          href={`/classificados/${biz.slug}`}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#123B50] px-3 py-1.5 text-xs font-bold text-[#D6A843] transition hover:bg-[#263746]"
                        >
                          Ver Empresa
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Diretório Completo de Empresas */}
      <section aria-labelledby="all-classifieds-heading">
        <div className="mb-4 flex items-center justify-between border-b-2 border-[#123B50] pb-2">
          <h2
            id="all-classifieds-heading"
            className="flex items-center gap-2 font-display text-lg font-black uppercase tracking-tight text-[#123B50]"
          >
            <Store className="h-5 w-5 text-[#D6A843]" aria-hidden="true" />
            Guia Completo de Empresas & Serviços
          </h2>
          <span className="text-xs font-semibold text-[#263746]/70">
            Produtos, fotos e localização
          </span>
        </div>

        {filteredBusinesses.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#123B50]/25 bg-[#EAF0F2]/50 px-6 py-16 text-center">
            <Store className="h-10 w-10 text-[#123B50]/40" aria-hidden="true" />
            <p className="mt-3 font-display text-base font-bold text-[#123B50]">
              {businesses.length === 0
                ? "Nenhuma empresa cadastrada nos classificados ainda."
                : "Nenhuma empresa encontrada para os filtros selecionados."}
            </p>
            <p className="mt-1 max-w-md text-xs text-[#263746]/75">
              {businesses.length === 0
                ? "Cadastre empresas com banners, fotos, produtos e localização no Painel Administrativo."
                : "Tente buscar por outro termo, segmento ou limpar os filtros."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredBusinesses.map((biz) => {
              const whatsappUrl = buildWhatsAppLink(
                biz.whatsapp,
                `Olá! Encontrei a empresa ${biz.name} nos Classificados do Foco Bahia.`
              );
              return (
                <article
                  key={biz.id}
                  className="group flex flex-col overflow-hidden rounded-lg border border-[#123B50]/15 bg-white shadow-2xs transition hover:border-[#D6A843] hover:shadow-md"
                >
                  <Link
                    href={`/classificados/${biz.slug}`}
                    className="relative block aspect-[16/9] w-full overflow-hidden bg-[#EAF0F2]"
                  >
                    <Image
                      src={biz.bannerImage}
                      alt={`Banner da empresa ${biz.name}`}
                      fill
                      unoptimized
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute left-2.5 top-2.5 rounded-xs bg-[#123B50]/90 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#D6A843]">
                      {biz.segment}
                    </span>
                    {biz.logoImage && (
                      <div className="absolute bottom-2.5 left-2.5 h-11 w-11 overflow-hidden rounded-md border-2 border-white bg-white shadow-xs">
                        <Image
                          src={biz.logoImage}
                          alt={`Logo ${biz.name}`}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col p-4">
                    <Link
                      href={`/classificados/${biz.slug}`}
                      className="font-display text-base font-black text-[#123B50] transition group-hover:text-[#263746]"
                    >
                      {biz.name}
                    </Link>

                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#263746]/75">
                      <MapPin
                        className="h-3.5 w-3.5 shrink-0 text-[#D6A843]"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {[
                          biz.location.neighborhood,
                          biz.location.city,
                          biz.location.state,
                        ]
                          .filter(Boolean)
                          .join(" • ")}
                      </span>
                    </p>

                    <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-[#263746]/85">
                      {biz.tagline || biz.description}
                    </p>

                    {biz.products.length > 0 && (
                      <div className="mt-3 rounded-md bg-[#EAF0F2]/80 px-2.5 py-2">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#123B50]">
                          Destaques do catálogo ({biz.products.length})
                        </p>
                        <ul className="mt-1 space-y-0.5 text-[11px] text-[#263746]">
                          {biz.products.slice(0, 2).map((prod) => (
                            <li
                              key={prod.id}
                              className="flex items-center justify-between gap-2"
                            >
                              <span className="truncate">{prod.name}</span>
                              {prod.price && (
                                <span className="shrink-0 font-bold text-[#123B50]">
                                  {prod.price}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#123B50]/10 pt-3">
                      {whatsappUrl ? (
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-md border border-emerald-600/30 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-600 hover:text-white"
                        >
                          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          WhatsApp
                        </a>
                      ) : (
                        <span className="text-[11px] font-semibold text-[#263746]/65">
                          {biz.galleryImages.length + 1} fotos
                        </span>
                      )}

                      <Link
                        href={`/classificados/${biz.slug}`}
                        className="inline-flex items-center gap-1 rounded-md bg-[#123B50] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#D6A843] hover:text-[#123B50]"
                      >
                        Ver Detalhes
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
