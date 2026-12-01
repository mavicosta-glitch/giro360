import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  ChevronRight,
  Clock,
  Eye,
  Globe,
  Instagram,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  ShoppingBag,
  Sparkles,
  Store,
} from "lucide-react";
import { portalService } from "@/application/services/portal-service";
import { BusinessGalleryLightbox } from "@/components/classifieds/BusinessGalleryLightbox";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { JsonLdScript } from "@/components/portal/JsonLdScript";
import {
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsLink,
  buildInstagramLink,
  buildWhatsAppLink,
} from "@/domain/entities/classified-business";
import { formatNumberPtBr } from "@/lib/formatters";
import { buildBreadcrumbJsonLd, SITE_CONFIG } from "@/lib/seo";

export const dynamic = "force-dynamic";

interface ClassifiedDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ClassifiedDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await portalService.getClassifiedDetailPageData(slug, false);
  if (!data) {
    return {
      title: "Empresa não encontrada",
      robots: { index: false, follow: false },
    };
  }

  const { business } = data;
  const canonical = `${SITE_CONFIG.url}/classificados/${business.slug}`;

  return {
    title: `${business.name} — Classificados`,
    description:
      business.tagline ||
      business.description.slice(0, 160) ||
      `${business.name} em ${business.location.city}, ${business.location.state}.`,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      title: `${business.name} | Classificados Foco Bahia`,
      description: business.tagline || business.description.slice(0, 160),
      images: [{ url: business.bannerImage, alt: business.name }],
    },
  };
}

export default async function ClassifiedDetailPage({
  params,
}: ClassifiedDetailPageProps) {
  const { slug } = await params;
  const data = await portalService.getClassifiedDetailPageData(slug, true);
  if (!data) {
    notFound();
  }

  const { business, related, menuCategories } = data;

  const whatsappUrl = buildWhatsAppLink(
    business.whatsapp,
    `Olá! Encontrei a empresa ${business.name} nos Classificados do Foco Bahia.`
  );
  const instagramUrl = buildInstagramLink(business.instagram);
  const mapsLink = buildGoogleMapsLink(business.location);
  const mapsEmbedUrl = buildGoogleMapsEmbedUrl(business.location);

  const formattedAddress = [
    business.location.address,
    business.location.neighborhood,
    [business.location.city, business.location.state].filter(Boolean).join(" - "),
    business.location.zipCode ? `CEP ${business.location.zipCode}` : "",
  ]
    .filter(Boolean)
    .join(" • ");

  const allGalleryPhotos = Array.from(
    new Set([business.bannerImage, ...business.galleryImages].filter(Boolean))
  );

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Classificados", path: "/classificados" },
    { name: business.name, path: `/classificados/${business.slug}` },
  ]);

  const localBusinessJsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: business.name,
    description: business.description,
    url: `${SITE_CONFIG.url}/classificados/${business.slug}`,
    image: allGalleryPhotos.map((img) =>
      img.startsWith("http") ? img : `${SITE_CONFIG.url}${img}`
    ),
    telephone: business.phone || undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: business.location.address,
      addressLocality: business.location.city,
      addressRegion: business.location.state,
      postalCode: business.location.zipCode || undefined,
      addressCountry: "BR",
    },
  };

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <JsonLdScript data={localBusinessJsonLd} />

      <Header categories={menuCategories} />

      <main id="conteudo-principal" className="min-h-screen bg-white pb-14">
        <div className="mx-auto max-w-[1200px] px-4 pt-5 sm:px-6">
          {/* Breadcrumb */}
          <nav
            aria-label="Navegação estrutural"
            className="mb-4 flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#263746]/75"
          >
            <Link href="/" className="hover:text-[#123B50] hover:underline">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-[#263746]/40" aria-hidden="true" />
            <Link
              href="/classificados"
              className="font-semibold text-[#123B50] hover:underline"
            >
              Classificados
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-[#263746]/40" aria-hidden="true" />
            <span className="truncate text-[#263746]/70 max-w-xs sm:max-w-md">
              {business.name}
            </span>
          </nav>

          {/* Hero Banner da Empresa */}
          <section className="overflow-hidden rounded-xl border border-[#123B50]/15 bg-white shadow-sm">
            <div className="relative aspect-[16/7] max-h-[380px] w-full bg-[#123B50]">
              <Image
                src={business.bannerImage}
                alt={`Banner principal de ${business.name}`}
                fill
                priority
                unoptimized
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#123B50]/95 via-[#123B50]/40 to-transparent" />

              <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-xs bg-[#D6A843] px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-[#123B50]">
                  {business.isFeatured && (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {business.segment}
                </span>
              </div>

              <div className="absolute inset-x-4 bottom-4 flex flex-col gap-3 sm:inset-x-6 sm:bottom-6 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex items-end gap-4">
                  {business.logoImage && (
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 border-white bg-white shadow-md sm:h-20 sm:w-20">
                      <Image
                        src={business.logoImage}
                        alt={`Logo de ${business.name}`}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="text-white">
                    <h1 className="font-display text-2xl font-black leading-tight sm:text-3xl">
                      {business.name}
                    </h1>
                    {business.tagline && (
                      <p className="mt-1 max-w-2xl text-xs text-[#EAF0F2] sm:text-sm">
                        {business.tagline}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#EAF0F2]/90">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#D6A843]" aria-hidden="true" />
                        {[
                          business.location.neighborhood,
                          business.location.city,
                          business.location.state,
                        ]
                          .filter(Boolean)
                          .join(" • ")}
                      </span>
                      {business.openingHours && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#D6A843]" aria-hidden="true" />
                          {business.openingHours}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5 text-[#D6A843]" aria-hidden="true" />
                        {formatNumberPtBr(business.views)} visualizações
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Barra de Ações Rápidas */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#123B50]/10 bg-[#EAF0F2]/60 px-4 py-3 sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white shadow-2xs transition hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Falar no WhatsApp
                  </a>
                )}

                {business.phone && (
                  <a
                    href={`tel:${business.phone.replace(/[^\d+]/g, "")}`}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#123B50]/20 bg-white px-3.5 py-2 text-xs font-bold text-[#123B50] transition hover:bg-[#123B50] hover:text-white"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    {business.phone}
                  </a>
                )}

                <a
                  href={mapsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#123B50]/20 bg-white px-3.5 py-2 text-xs font-bold text-[#123B50] transition hover:bg-[#123B50] hover:text-[#D6A843]"
                >
                  <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                  Como Chegar
                </a>

                {instagramUrl && (
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#123B50]/20 bg-white px-3 py-2 text-xs font-bold text-[#263746] transition hover:border-[#123B50] hover:text-[#123B50]"
                  >
                    <Instagram className="h-3.5 w-3.5 text-[#D6A843]" aria-hidden="true" />
                    Instagram
                  </a>
                )}

                {business.website && (
                  <a
                    href={business.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#123B50]/20 bg-white px-3 py-2 text-xs font-bold text-[#263746] transition hover:border-[#123B50] hover:text-[#123B50]"
                  >
                    <Globe className="h-3.5 w-3.5 text-[#123B50]" aria-hidden="true" />
                    Site Oficial
                  </a>
                )}
              </div>

              <Link
                href="/classificados"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#123B50] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Voltar aos Classificados
              </Link>
            </div>
          </section>

          {/* Grid Principal */}
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Coluna Esquerda: Sobre, Produtos e Galeria */}
            <div className="space-y-8 lg:col-span-8">
              {/* Sobre a Empresa */}
              <section aria-labelledby="about-business-heading">
                <h2
                  id="about-business-heading"
                  className="mb-3 border-l-4 border-[#D6A843] pl-3 font-display text-lg font-black uppercase tracking-tight text-[#123B50]"
                >
                  Sobre a Empresa
                </h2>
                <div className="space-y-3 rounded-lg border border-[#123B50]/12 bg-white p-5 text-sm leading-7 text-[#263746]">
                  {business.description
                    .split(/\n+/)
                    .map((line) => line.trim())
                    .filter(Boolean)
                    .map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                </div>
              </section>

              {/* Catálogo de Produtos & Serviços */}
              {business.products.length > 0 && (
                <section aria-labelledby="products-heading">
                  <div className="mb-4 flex items-center justify-between">
                    <h2
                      id="products-heading"
                      className="flex items-center gap-2 border-l-4 border-[#D6A843] pl-3 font-display text-lg font-black uppercase tracking-tight text-[#123B50]"
                    >
                      <ShoppingBag
                        className="h-5 w-5 text-[#D6A843]"
                        aria-hidden="true"
                      />
                      Produtos & Serviços ({business.products.length})
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {business.products.map((product) => {
                      const productWaUrl = buildWhatsAppLink(
                        business.whatsapp,
                        `Olá! Vi o produto "${product.name}" da empresa ${business.name} nos Classificados do Foco Bahia e gostaria de mais informações.`
                      );
                      return (
                        <article
                          key={product.id}
                          className="flex flex-col overflow-hidden rounded-lg border border-[#123B50]/15 bg-white shadow-2xs transition hover:border-[#D6A843]"
                        >
                          {product.imageUrl ? (
                            <div className="relative aspect-[16/10] w-full bg-[#EAF0F2]">
                              <Image
                                src={product.imageUrl}
                                alt={product.name}
                                fill
                                unoptimized
                                className="object-cover"
                              />
                            </div>
                          ) : null}

                          <div className="flex flex-1 flex-col p-4">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-display text-sm font-black text-[#123B50]">
                                {product.name}
                              </h3>
                              {product.price && (
                                <span className="shrink-0 rounded-xs bg-[#D6A843]/20 px-2 py-0.5 text-xs font-extrabold text-[#123B50]">
                                  {product.price}
                                </span>
                              )}
                            </div>

                            {product.description && (
                              <p className="mt-2 flex-1 text-xs leading-relaxed text-[#263746]/85">
                                {product.description}
                              </p>
                            )}

                            {productWaUrl && (
                              <a
                                href={productWaUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-md bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
                              >
                                <MessageCircle
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Consultar no WhatsApp
                              </a>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Galeria de Fotos */}
              {allGalleryPhotos.length > 0 && (
                <section aria-labelledby="gallery-heading">
                  <h2
                    id="gallery-heading"
                    className="mb-4 flex items-center gap-2 border-l-4 border-[#D6A843] pl-3 font-display text-lg font-black uppercase tracking-tight text-[#123B50]"
                  >
                    <Camera
                      className="h-5 w-5 text-[#D6A843]"
                      aria-hidden="true"
                    />
                    Galeria de Fotos ({allGalleryPhotos.length})
                  </h2>
                  <BusinessGalleryLightbox
                    businessName={business.name}
                    images={allGalleryPhotos}
                  />
                </section>
              )}
            </div>

            {/* Coluna Direita: Localização, Mapa & Informações */}
            <aside className="space-y-6 lg:col-span-4">
              <section
                aria-labelledby="location-heading"
                className="overflow-hidden rounded-lg border border-[#123B50]/15 bg-white shadow-2xs"
              >
                <div className="border-b border-[#123B50]/15 bg-[#123B50] px-4 py-3 text-white">
                  <h2
                    id="location-heading"
                    className="flex items-center gap-2 font-display text-sm font-black uppercase tracking-wider"
                  >
                    <MapPin
                      className="h-4 w-4 text-[#D6A843]"
                      aria-hidden="true"
                    />
                    Localização
                  </h2>
                </div>

                <div className="aspect-[4/3] w-full bg-[#EAF0F2]">
                  <iframe
                    title={`Mapa de localização de ${business.name}`}
                    src={mapsEmbedUrl}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="h-full w-full border-0"
                  />
                </div>

                <div className="space-y-3 p-4">
                  <p className="text-xs leading-relaxed font-medium text-[#263746]">
                    {formattedAddress}
                  </p>

                  {business.openingHours && (
                    <p className="flex items-center gap-1.5 text-xs text-[#263746]/80">
                      <Clock
                        className="h-3.5 w-3.5 shrink-0 text-[#D6A843]"
                        aria-hidden="true"
                      />
                      {business.openingHours}
                    </p>
                  )}

                  <a
                    href={mapsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-1.5 rounded-md bg-[#D6A843] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide text-[#123B50] transition hover:bg-[#C29534]"
                  >
                    <Navigation className="h-4 w-4" aria-hidden="true" />
                    Abrir no Google Maps
                  </a>
                </div>
              </section>

              {/* Card de Contato Rápido */}
              <section className="rounded-lg border border-[#123B50]/15 bg-[#EAF0F2] p-4 space-y-3">
                <h2 className="font-display text-sm font-black uppercase tracking-wider text-[#123B50]">
                  Atendimento & Contato
                </h2>
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Enviar Mensagem no WhatsApp
                  </a>
                )}
                {business.phone && (
                  <p className="flex items-center gap-2 text-xs font-semibold text-[#263746]">
                    <Phone className="h-3.5 w-3.5 text-[#123B50]" aria-hidden="true" />
                    {business.phone}
                  </p>
                )}
                {business.instagram && (
                  <p className="flex items-center gap-2 text-xs font-semibold text-[#263746]">
                    <Instagram className="h-3.5 w-3.5 text-[#123B50]" aria-hidden="true" />
                    {business.instagram}
                  </p>
                )}
              </section>
            </aside>
          </div>

          {/* Outras Empresas */}
          {related.length > 0 && (
            <section
              aria-labelledby="related-businesses-heading"
              className="mt-12 border-t-2 border-[#123B50] pt-6"
            >
              <h2
                id="related-businesses-heading"
                className="mb-4 flex items-center gap-2 font-display text-lg font-black uppercase tracking-tight text-[#123B50]"
              >
                <Store className="h-5 w-5 text-[#D6A843]" aria-hidden="true" />
                Outras Empresas nos Classificados
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {related.map((item) => (
                  <Link
                    key={item.id}
                    href={`/classificados/${item.slug}`}
                    className="group overflow-hidden rounded-lg border border-[#123B50]/15 bg-white shadow-2xs transition hover:border-[#D6A843]"
                  >
                    <div className="relative aspect-[16/9] w-full bg-[#EAF0F2]">
                      <Image
                        src={item.bannerImage}
                        alt={item.name}
                        fill
                        unoptimized
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute left-2 top-2 rounded-xs bg-[#123B50]/90 px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#D6A843]">
                        {item.segment}
                      </span>
                    </div>
                    <div className="p-3.5">
                      <h3 className="font-display text-sm font-black text-[#123B50] group-hover:underline">
                        {item.name}
                      </h3>
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-[#263746]/75">
                        <MapPin className="h-3 w-3 text-[#D6A843]" aria-hidden="true" />
                        {[item.location.city, item.location.state]
                          .filter(Boolean)
                          .join(" - ")}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <Footer categories={menuCategories} />
    </>
  );
}
