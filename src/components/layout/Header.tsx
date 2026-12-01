"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  Menu,
  Search,
  Store,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import {
  MobileDrawer,
  type MenuCategoryItem,
} from "@/components/layout/MobileDrawer";

interface HeaderProps {
  categories: MenuCategoryItem[];
}

/**
 * Cabeçalho Institucional Foco Bahia:
 * - Faixa superior branca com Menu Hambúrguer, Logotipo centralizado, Busca e Acesso Admin.
 * - Faixa secundária em Azul-Petróleo (#123B50) com filete Dourado (#D6A843) e rolagem horizontal fluida em mobile.
 */
export function Header({ categories }: HeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const navListRef = useRef<HTMLUListElement>(null);
  const pathname = usePathname();
  const router = useRouter();

  const updateNavScrollButtons = useCallback(() => {
    const el = navListRef.current;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(maxScrollLeft > 4 && el.scrollLeft < maxScrollLeft - 4);
  }, []);

  useEffect(() => {
    const el = navListRef.current;
    if (!el) return;

    const frameId = window.requestAnimationFrame(updateNavScrollButtons);
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateNavScrollButtons)
        : null;
    resizeObserver?.observe(el);
    window.addEventListener("resize", updateNavScrollButtons);

    return () => {
      window.cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", updateNavScrollButtons);
    };
  }, [updateNavScrollButtons]);

  const scrollNavBy = (delta: number) => {
    navListRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  };

  const activeCategorySlug = pathname.startsWith("/categoria/")
    ? pathname.replace("/categoria/", "").split("/")[0]
    : undefined;

  const isHome = pathname === "/";
  const isClassifieds = pathname.startsWith("/classificados");

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (!trimmed) return;
    setSearchOpen(false);
    router.push(`/busca?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white shadow-xs">
      {/* Barra Institucional Superior */}
      <div className="mx-auto flex max-w-[1200px] items-center justify-between px-4 py-3 sm:px-6">
        {/* Esquerda: Menu Hambúrguer */}
        <div className="flex flex-1 items-center gap-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Abrir menu completo de editorias"
            aria-expanded={drawerOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[#263746] transition-colors hover:bg-[#EAF0F2] hover:text-[#123B50]"
          >
            <Menu className="h-6 w-6 stroke-[1.8]" aria-hidden="true" />
          </button>
          <span className="hidden text-xs font-medium text-[#263746]/70 md:inline-block">
            Salvador, Bahia • Tempo Real
          </span>
        </div>

        {/* Centro: Logotipo Institucional */}
        <div className="flex shrink-0 items-center justify-center">
          <BrandLogo />
        </div>

        {/* Direita: Classificados + Busca + Painel Admin */}
        <div className="flex flex-1 items-center justify-end gap-2">
          <Link
            href="/classificados"
            aria-current={isClassifieds ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-extrabold transition-colors ${
              isClassifieds
                ? "border-[#D6A843] bg-[#D6A843] text-[#123B50]"
                : "border-[#D6A843]/70 bg-[#D6A843]/15 text-[#123B50] hover:bg-[#D6A843] hover:text-[#123B50]"
            }`}
            aria-label="Acessar página de Classificados"
          >
            <Store className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Classificados</span>
          </Link>

          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label={searchOpen ? "Fechar barra de busca" : "Buscar notícias"}
            aria-expanded={searchOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#263746] transition-colors hover:bg-[#EAF0F2] hover:text-[#123B50]"
          >
            {searchOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Search className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#123B50]/20 bg-[#EAF0F2] px-2.5 py-1.5 text-xs font-bold text-[#123B50] transition-colors hover:border-[#123B50] hover:bg-[#123B50] hover:text-white"
            aria-label="Acessar Painel Administrativo"
          >
            <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Painel Admin</span>
            <span className="sm:hidden">Admin</span>
          </Link>
        </div>
      </div>

      {/* Barra de Busca Expansível */}
      {searchOpen && (
        <div className="border-t border-[#123B50]/10 bg-[#EAF0F2] px-4 py-2.5">
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            aria-label="Pesquisar notícias"
            className="mx-auto flex max-w-[1200px] items-center gap-2"
          >
            <label htmlFor="header-search-input" className="sr-only">
              Pesquisar no portal
            </label>
            <input
              id="header-search-input"
              type="search"
              autoFocus
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Digite palavras-chave, assunto ou editoria..."
              className="flex-1 rounded-md border border-[#263746]/25 bg-white px-3 py-2 text-sm text-[#263746] placeholder:text-[#263746]/55 focus:border-[#123B50] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-md bg-[#D6A843] px-4 py-2 text-sm font-extrabold text-[#123B50] transition-colors hover:bg-[#C29534]"
            >
              Buscar
            </button>
          </form>
        </div>
      )}

      {/* Barra de Navegação Secundária em Azul-Petróleo (#123B50) */}
      <nav
        aria-label="Editorias principais"
        className="w-full bg-[#123B50] text-white border-b-2 border-[#D6A843]"
      >
        <div className="relative mx-auto max-w-[1200px] px-2 sm:px-4">
          {canScrollLeft && (
            <button
              type="button"
              onClick={() => scrollNavBy(-180)}
              aria-label="Rolar editorias para a esquerda"
              className="absolute left-0 top-0 bottom-0 z-10 flex items-center bg-gradient-to-r from-[#123B50] via-[#123B50]/95 to-transparent pl-1 pr-3 text-[#D6A843] md:hidden"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          <ul
            ref={navListRef}
            onScroll={updateNavScrollButtons}
            className="no-scrollbar flex w-full items-center gap-0.5 overflow-x-auto py-0.5 md:flex-wrap md:justify-center md:overflow-visible"
          >
            <li className="shrink-0">
              <Link
                href="/"
                aria-current={isHome ? "page" : undefined}
                className={`block whitespace-nowrap px-2.5 py-2.5 text-[11px] font-bold uppercase tracking-[0.03em] transition-colors md:px-2 ${
                  isHome
                    ? "bg-[#D6A843] text-[#123B50] font-extrabold"
                    : "text-white/95 hover:bg-[#263746] hover:text-[#D6A843]"
                }`}
              >
                HOME
              </Link>
            </li>
            {categories.map((cat) => {
              const isActive = activeCategorySlug === cat.slug;
              return (
                <li key={cat.id} className="shrink-0">
                  <Link
                    href={`/categoria/${cat.slug}`}
                    aria-current={isActive ? "page" : undefined}
                    className={`block whitespace-nowrap px-2.5 py-2.5 text-[11px] font-bold uppercase tracking-[0.03em] transition-colors md:px-2 ${
                      isActive
                        ? "bg-[#D6A843] text-[#123B50] font-extrabold"
                        : "text-white/95 hover:bg-[#263746] hover:text-[#D6A843]"
                    }`}
                  >
                    {cat.name}
                  </Link>
                </li>
              );
            })}
          </ul>

          {canScrollRight && (
            <button
              type="button"
              onClick={() => scrollNavBy(180)}
              aria-label="Rolar editorias para a direita"
              className="absolute right-0 top-0 bottom-0 z-10 flex items-center bg-gradient-to-l from-[#123B50] via-[#123B50]/95 to-transparent pl-3 pr-1 text-[#D6A843] md:hidden"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </nav>

      {/* Drawer Mobile Acessível */}
      <MobileDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        categories={categories}
        activeSlug={activeCategorySlug}
      />
    </header>
  );
}

