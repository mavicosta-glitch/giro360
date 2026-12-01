"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  Camera,
  Edit3,
  ExternalLink,
  MapPin,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
} from "lucide-react";
import type { ClassifiedBusiness } from "@/domain/entities/classified-business";
import type { CreateClassifiedBusinessInput } from "@/domain/validation/schemas";
import { ClassifiedBusinessFormModal } from "@/components/admin/ClassifiedBusinessFormModal";
import { formatNumberPtBr } from "@/lib/formatters";

interface ClassifiedBusinessManagerProps {
  businesses: ClassifiedBusiness[];
  tableReady: boolean;
  isMutating: boolean;
  onCreate: (payload: CreateClassifiedBusinessInput) => Promise<void>;
  onUpdate: (
    payload: Partial<CreateClassifiedBusinessInput> & { id: string }
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function ClassifiedBusinessManager({
  businesses,
  tableReady,
  isMutating,
  onCreate,
  onUpdate,
  onDelete,
}: ClassifiedBusinessManagerProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "hidden">(
    "all"
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBusiness, setEditingBusiness] =
    useState<ClassifiedBusiness | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return businesses.filter((biz) => {
      if (statusFilter === "active" && !biz.isActive) return false;
      if (statusFilter === "hidden" && biz.isActive) return false;
      if (!q) return true;
      return (
        biz.name.toLowerCase().includes(q) ||
        biz.segment.toLowerCase().includes(q) ||
        biz.location.city.toLowerCase().includes(q) ||
        biz.location.neighborhood.toLowerCase().includes(q)
      );
    });
  }, [businesses, search, statusFilter]);

  const openCreate = () => {
    setEditingBusiness(null);
    setModalError(null);
    setModalOpen(true);
  };

  const openEdit = (biz: ClassifiedBusiness) => {
    setEditingBusiness(biz);
    setModalError(null);
    setModalOpen(true);
  };

  const handleSave = async (
    payload: CreateClassifiedBusinessInput & { id?: string }
  ) => {
    setModalError(null);
    try {
      if (payload.id) {
        await onUpdate({ ...payload, id: payload.id });
      } else {
        await onCreate(payload);
      }
      setModalOpen(false);
      setEditingBusiness(null);
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : "Erro ao salvar empresa."
      );
    }
  };

  return (
    <section
      aria-labelledby="classifieds-admin-heading"
      className="space-y-4 rounded-md border border-[#123B50]/15 bg-white p-4 shadow-2xs sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#123B50]/15 pb-4">
        <div>
          <h2
            id="classifieds-admin-heading"
            className="flex items-center gap-2 font-display text-base font-black text-[#123B50]"
          >
            <Store className="h-4 w-4 text-[#D6A843]" aria-hidden="true" />
            Empresas & Classificados ({businesses.length})
          </h2>
          <p className="text-xs text-[#263746]/70">
            Cadastre empresas com banners, fotos, catálogo de produtos e localização no mapa para os leitores em{" "}
            <Link
              href="/classificados"
              target="_blank"
              className="font-bold text-[#123B50] underline"
            >
              /classificados
            </Link>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/classificados"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#123B50]/20 bg-white px-3 py-2 text-xs font-bold text-[#263746] hover:bg-[#EAF0F2] hover:text-[#123B50]"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            Abrir Classificados
          </Link>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#D6A843] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-[#123B50] shadow-xs transition hover:bg-[#C29534]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Cadastrar Empresa
          </button>
        </div>
      </div>

      {!tableReady && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-[#D6A843] bg-[#EAF0F2] p-4 text-xs text-[#123B50]"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-[#D6A843]"
            aria-hidden="true"
          />
          <div>
            <strong className="block font-bold">
              Tabela <code className="font-mono">classified_businesses</code> ainda não criada no Supabase
            </strong>
            <p className="mt-1 leading-relaxed text-[#263746]">
              Execute o arquivo SQL{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono font-semibold">
                supabase/migrations/20261201_classified_businesses.sql
              </code>{" "}
              no <strong>Supabase SQL Editor</strong> para habilitar o salvamento de empresas nos Classificados.
            </p>
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar por nome da empresa, segmento, bairro ou cidade..."
            className="w-full rounded-md border border-[#123B50]/20 py-2 pl-9 pr-3 text-sm text-[#263746] focus:border-[#123B50] focus:outline-none"
          />
        </div>

        <select
          aria-label="Filtrar empresas por status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "all" | "active" | "hidden")
          }
          className="rounded-md border border-[#123B50]/20 bg-white px-3 py-2 text-xs font-semibold text-[#263746] focus:border-[#123B50] focus:outline-none"
        >
          <option value="all">Todas ({businesses.length})</option>
          <option value="active">Ativas</option>
          <option value="hidden">Ocultas</option>
        </select>
      </div>

      {/* Lista */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-[#123B50]/20 py-14 text-center">
          <Store className="h-10 w-10 text-slate-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-bold text-slate-700">
            Nenhuma empresa encontrada nos classificados.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-[#123B50] px-4 py-2 text-xs font-bold text-white hover:bg-[#263746]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Cadastrar Primeira Empresa
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#123B50]/15 bg-[#EAF0F2] text-[11px] font-bold uppercase tracking-wider text-[#123B50]">
              <tr>
                <th className="px-4 py-3">Empresa & Banner</th>
                <th className="px-4 py-3">Segmento / Local</th>
                <th className="px-4 py-3">Conteúdo</th>
                <th className="px-4 py-3">Exibição</th>
                <th className="px-4 py-3">Acessos</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAF0F2]">
              {filtered.map((biz) => (
                <tr key={biz.id} className="hover:bg-[#EAF0F2]/55">
                  <td className="max-w-md px-4 py-3">
                    <div className="flex items-start gap-3">
                      <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-xs border border-[#123B50]/15 bg-[#EAF0F2]">
                        <Image
                          src={biz.bannerImage}
                          alt={biz.name}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-[#123B50]">
                          {biz.name}
                        </p>
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                          {biz.tagline || biz.description}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="inline-block rounded-xs bg-[#123B50] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#D6A843]">
                      {biz.segment}
                    </span>
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-[#263746]/80">
                      <MapPin className="h-3 w-3 text-[#D6A843]" aria-hidden="true" />
                      {[biz.location.neighborhood, biz.location.city]
                        .filter(Boolean)
                        .join(" • ")}
                    </p>
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap text-xs text-[#263746]">
                    <div className="flex flex-col gap-1">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <ShoppingBag
                          className="h-3.5 w-3.5 text-[#123B50]"
                          aria-hidden="true"
                        />
                        {biz.products.length}{" "}
                        {biz.products.length === 1 ? "produto" : "produtos"}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#263746]/75">
                        <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                        {biz.galleryImages.length + 1} fotos
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={isMutating}
                        onClick={() =>
                          onUpdate({ id: biz.id, isFeatured: !biz.isFeatured })
                        }
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-bold transition ${
                          biz.isFeatured
                            ? "border-[#D6A843] bg-[#D6A843] text-[#123B50]"
                            : "border-[#123B50]/20 bg-white text-[#263746] hover:border-[#D6A843]"
                        }`}
                      >
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        Destaque
                      </button>

                      <button
                        type="button"
                        disabled={isMutating}
                        onClick={() =>
                          onUpdate({ id: biz.id, isActive: !biz.isActive })
                        }
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                          biz.isActive
                            ? "bg-[#123B50] text-white hover:bg-[#263746]"
                            : "bg-[#EAF0F2] text-[#263746] hover:bg-[#D6A843]/30"
                        }`}
                      >
                        {biz.isActive ? "Ativa" : "Oculta"}
                      </button>
                    </div>
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap text-xs font-semibold text-[#263746]">
                    {formatNumberPtBr(biz.views)}
                  </td>

                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      {biz.isActive && (
                        <Link
                          href={`/classificados/${biz.slug}`}
                          target="_blank"
                          aria-label={`Visualizar ${biz.name} nos classificados`}
                          className="rounded p-1.5 text-[#263746]/70 hover:bg-[#EAF0F2] hover:text-[#123B50]"
                        >
                          <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      )}

                      <button
                        type="button"
                        onClick={() => openEdit(biz)}
                        aria-label={`Editar ${biz.name}`}
                        className="rounded p-1.5 text-[#263746] hover:bg-[#EAF0F2] hover:text-[#123B50]"
                      >
                        <Edit3 className="h-4 w-4" aria-hidden="true" />
                      </button>

                      {confirmDeleteId === biz.id ? (
                        <div className="inline-flex items-center gap-1 rounded bg-red-50 px-1.5 py-0.5">
                          <button
                            type="button"
                            onClick={async () => {
                              await onDelete(biz.id);
                              setConfirmDeleteId(null);
                            }}
                            className="text-[11px] font-bold text-red-700 hover:underline"
                          >
                            Excluir
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-[11px] text-slate-600 hover:underline"
                          >
                            Não
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(biz.id)}
                          aria-label={`Excluir ${biz.name}`}
                          className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <ClassifiedBusinessFormModal
          key={editingBusiness?.id ?? "new-classified-business"}
          business={editingBusiness}
          isSubmitting={isMutating}
          errorMessage={modalError}
          onClose={() => {
            setModalOpen(false);
            setEditingBusiness(null);
            setModalError(null);
          }}
          onSave={handleSave}
        />
      )}
    </section>
  );
}
