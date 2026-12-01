import type { Metadata } from "next";
import { Store } from "lucide-react";
import { portalService } from "@/application/services/portal-service";
import { ClassifiedsDirectoryClient } from "@/components/classifieds/ClassifiedsDirectoryClient";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { JsonLdScript } from "@/components/portal/JsonLdScript";
import { buildBreadcrumbJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Classificados & Guia Comercial",
  description:
    "Encontre empresas, lojas, serviços, produtos, fotos, contatos e localização no Classificados do Foco Bahia.",
};

export default async function ClassifiedsPage() {
  const { menuCategories, businesses } =
    await portalService.getClassifiedsPageData();

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Classificados", path: "/classificados" },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <Header categories={menuCategories} />

      <main id="conteudo-principal" className="min-h-screen bg-white pb-12">
        {/* Banner Editorial dos Classificados */}
        <section className="border-b-4 border-[#D6A843] bg-[#123B50] text-white">
          <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 sm:py-10">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-xs bg-[#D6A843] px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-[#123B50]">
                  <Store className="h-3.5 w-3.5" aria-hidden="true" />
                  Guia Comercial & Classificados
                </span>
                <h1 className="mt-3 font-display text-2xl font-black tracking-tight sm:text-4xl">
                  Classificados Foco Bahia
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#EAF0F2]/90">
                  Descubra empresas, lojas, produtos, promoções e serviços da Bahia com galeria de fotos, contato direto no WhatsApp e mapa de localização.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3 rounded-md border border-white/15 bg-white/10 px-4 py-3 text-xs">
                <div>
                  <p className="font-display text-2xl font-black text-[#D6A843]">
                    {businesses.length}
                  </p>
                  <p className="text-[#EAF0F2]/85">
                    {businesses.length === 1
                      ? "Empresa ativa"
                      : "Empresas ativas"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto mt-6 max-w-[1200px] px-4 sm:px-6">
          <ClassifiedsDirectoryClient businesses={businesses} />
        </div>
      </main>

      <Footer categories={menuCategories} />
    </>
  );
}
