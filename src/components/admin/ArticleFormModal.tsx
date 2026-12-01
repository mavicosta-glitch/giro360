"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  CheckCircle2,
  ImagePlus,
  Images,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { Article, ArticleStatus } from "@/domain/entities/article";
import type { Category } from "@/domain/entities/category";
import type { CreateArticleInput } from "@/domain/validation/schemas";
import {
  composeArticleContent,
  splitBodyAndGallery,
} from "@/lib/article-media";
import { estimateReadingTime, slugify } from "@/lib/formatters";
import {
  compressImagesToKb,
  compressImageToKb,
  computeSavingsPercent,
  formatFileSize,
} from "@/lib/image-compressor";

const GALLERY_PRESETS = [
  { label: "Esportes / Estádio", url: "/images/news/hero-esportes.jpg" },
  { label: "Brasil / Economia Doméstica", url: "/images/news/brasil-gas.jpg" },
  { label: "Salvador / Baía", url: "/images/news/bahia-ferry.jpg" },
  { label: "Economia / Porto", url: "/images/news/economia-porto.jpg" },
  { label: "Agro / Oeste BA", url: "/images/news/agro-bahia.jpg" },
  { label: "Cultura / Pelourinho", url: "/images/news/cultura-salvador.jpg" },
  { label: "Tech / Smartphones", url: "/images/news/mundo-cameras.jpg" },
  { label: "Segurança / Polícia", url: "/images/news/policia-bahia.jpg" },
];

interface PendingCoverDraft {
  file: File;
  previewUrl: string;
  originalBytes: number;
  compressedBytes: number;
  savingsPercent: number;
  mimeType: string;
}

interface GalleryDraftItem {
  id: string;
  caption: string;
  uploadedUrl?: string;
  previewUrl: string;
  pendingFile?: File;
  originalBytes?: number;
  compressedBytes?: number;
  savingsPercent?: number;
}

interface ArticleFormModalProps {
  article?: Article | null;
  categories: Category[];
  isSubmitting: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onSave: (payload: CreateArticleInput & { id?: string }) => Promise<void>;
}

async function uploadCompressedImage(
  file: File,
  folder: "covers" | "gallery"
): Promise<{ url: string; sizeBytes: number }> {
  // Garantia adicional de que o arquivo enviado esteja sempre em KB (< 1 MB)
  const fileToSend =
    file.size >= 1024 * 1024 ? (await compressImageToKb(file)).file : file;

  const formData = new FormData();
  formData.append("file", fileToSend);
  formData.append("folder", folder);

  const res = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  });
  const json = (await res.json()) as {
    url?: string;
    sizeBytes?: number;
    error?: string;
  };
  if (!res.ok || !json.url) {
    throw new Error(json.error ?? "Não foi possível enviar a imagem.");
  }
  return { url: json.url, sizeBytes: json.sizeBytes ?? fileToSend.size };
}

export function ArticleFormModal({
  article,
  categories,
  isSubmitting,
  errorMessage,
  onClose,
  onSave,
}: ArticleFormModalProps) {
  const isEditing = Boolean(article);

  const initialMedia = useMemo(
    () => splitBodyAndGallery(article?.content ?? ""),
    [article?.content]
  );

  const [title, setTitle] = useState(article?.title ?? "");
  const [slug, setSlug] = useState(article?.slug ?? "");
  const [subtitle, setSubtitle] = useState(article?.subtitle ?? "");
  const [content, setContent] = useState(initialMedia.bodyText);
  const [categoryId, setCategoryId] = useState(
    article?.categoryId ?? categories[0]?.id ?? ""
  );
  const [coverImage, setCoverImage] = useState(
    article?.coverImage ?? "/images/news/bahia-ferry.jpg"
  );
  const [coverAlt, setCoverAlt] = useState(article?.coverAlt ?? "");
  const [imageCaption, setImageCaption] = useState(article?.imageCaption ?? "");
  const [authorName, setAuthorName] = useState(
    article?.authorName ?? "Redação Foco Bahia"
  );
  const [authorRole, setAuthorRole] = useState(
    article?.authorRole ?? "Redação"
  );
  const [status, setStatus] = useState<ArticleStatus>(
    article?.status ?? "published"
  );
  const [isHero, setIsHero] = useState(article?.isHero ?? false);
  const [isBreaking, setIsBreaking] = useState(article?.isBreaking ?? false);
  const [isFeatured, setIsFeatured] = useState(article?.isFeatured ?? false);
  const [tagsRaw, setTagsRaw] = useState(article?.tags.join(", ") ?? "");

  const [pendingCover, setPendingCover] = useState<PendingCoverDraft | null>(
    null
  );
  const [galleryPhotos, setGalleryPhotos] = useState<GalleryDraftItem[]>(() =>
    initialMedia.gallery.map((photo, idx) => ({
      id: `existing-${idx}-${photo.url}`,
      caption: photo.caption,
      uploadedUrl: photo.url,
      previewUrl: photo.url,
    }))
  );

  const [compressingCover, setCompressingCover] = useState(false);
  const [compressingGallery, setCompressingGallery] = useState(false);
  const [uploadingOnSubmit, setUploadingOnSubmit] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const objectUrlsRef = useRef<Set<string>>(new Set());

  const registerObjectUrl = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    objectUrlsRef.current.add(url);
    return url;
  };

  const revokeObjectUrl = (url?: string) => {
    if (!url || !url.startsWith("blob:")) return;
    URL.revokeObjectURL(url);
    objectUrlsRef.current.delete(url);
  };

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const previewSlug = slug.trim() ? slugify(slug) : slugify(title);
  const readingTime = estimateReadingTime(content);
  const displayedCoverPreview = pendingCover?.previewUrl || coverImage;

  const galleryStats = useMemo(() => {
    const compressedItems = galleryPhotos.filter(
      (item) =>
        typeof item.originalBytes === "number" &&
        typeof item.compressedBytes === "number"
    );
    if (compressedItems.length === 0) return null;

    const totalOriginal = compressedItems.reduce(
      (sum, item) => sum + (item.originalBytes ?? 0),
      0
    );
    const totalCompressed = compressedItems.reduce(
      (sum, item) => sum + (item.compressedBytes ?? 0),
      0
    );
    return {
      count: compressedItems.length,
      totalOriginal,
      totalCompressed,
      savingsPercent: computeSavingsPercent(totalOriginal, totalCompressed),
    };
  }, [galleryPhotos]);

  const handleCoverFileSelect = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setCompressingCover(true);
    setUploadError(null);
    try {
      const compressed = await compressImageToKb(file);
      const previewUrl = registerObjectUrl(compressed.file);
      setPendingCover((prev) => {
        if (prev) revokeObjectUrl(prev.previewUrl);
        return {
          file: compressed.file,
          previewUrl,
          originalBytes: compressed.originalBytes,
          compressedBytes: compressed.compressedBytes,
          savingsPercent: compressed.savingsPercent,
          mimeType: compressed.mimeType,
        };
      });
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : "Não foi possível comprimir a foto de capa."
      );
    } finally {
      setCompressingCover(false);
    }
  };

  const handleRemovePendingCover = () => {
    setPendingCover((prev) => {
      if (prev) revokeObjectUrl(prev.previewUrl);
      return null;
    });
  };

  const handleGalleryFilesSelect = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    setCompressingGallery(true);
    setUploadError(null);
    try {
      const compressedList = await compressImagesToKb(files);
      const newItems: GalleryDraftItem[] = compressedList.map((item, idx) => ({
        id: `gallery-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        caption: "",
        previewUrl: registerObjectUrl(item.file),
        pendingFile: item.file,
        originalBytes: item.originalBytes,
        compressedBytes: item.compressedBytes,
        savingsPercent: item.savingsPercent,
      }));
      setGalleryPhotos((prev) => [...prev, ...newItems]);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : "Não foi possível comprimir uma ou mais fotos da galeria."
      );
    } finally {
      setCompressingGallery(false);
    }
  };

  const handleUpdateGalleryCaption = (id: string, caption: string) => {
    setGalleryPhotos((prev) =>
      prev.map((item) => (item.id === id ? { ...item, caption } : item))
    );
  };

  const handleRemoveGalleryPhoto = (id: string) => {
    setGalleryPhotos((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) revokeObjectUrl(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setUploadError(null);

    const hasPendingUploads =
      Boolean(pendingCover) ||
      galleryPhotos.some((photo) => Boolean(photo.pendingFile && !photo.uploadedUrl));

    let finalCoverImage = coverImage;
    let finalGallery = galleryPhotos;

    if (hasPendingUploads) {
      setUploadingOnSubmit(true);
      try {
        if (pendingCover) {
          const uploadedCover = await uploadCompressedImage(
            pendingCover.file,
            "covers"
          );
          finalCoverImage = uploadedCover.url;
          setCoverImage(uploadedCover.url);
          revokeObjectUrl(pendingCover.previewUrl);
          setPendingCover(null);
        }

        const updatedGallery = [...galleryPhotos];
        for (let idx = 0; idx < updatedGallery.length; idx += 1) {
          const item = updatedGallery[idx];
          if (item.pendingFile && !item.uploadedUrl) {
            const uploaded = await uploadCompressedImage(
              item.pendingFile,
              "gallery"
            );
            const oldPreview = item.previewUrl;
            updatedGallery[idx] = {
              ...item,
              uploadedUrl: uploaded.url,
              previewUrl: uploaded.url,
              pendingFile: undefined,
              compressedBytes: uploaded.sizeBytes,
            };
            setGalleryPhotos([...updatedGallery]);
            revokeObjectUrl(oldPreview);
          }
        }
        finalGallery = updatedGallery;
      } catch (err) {
        setUploadError(
          err instanceof Error
            ? err.message
            : "Erro ao enviar as imagens comprimidas."
        );
        return;
      } finally {
        setUploadingOnSubmit(false);
      }
    }

    const tags = tagsRaw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const finalContent = composeArticleContent(
      content,
      finalGallery
        .filter((item): item is GalleryDraftItem & { uploadedUrl: string } =>
          Boolean(item.uploadedUrl)
        )
        .map((item) => ({
          url: item.uploadedUrl,
          caption: item.caption,
        }))
    );

    await onSave({
      id: article?.id,
      title,
      slug: slug.trim() || undefined,
      subtitle,
      content: finalContent,
      coverImage: finalCoverImage,
      coverAlt: coverAlt.trim() || title.trim(),
      imageCaption,
      categoryId,
      authorName,
      authorRole,
      status,
      isHero,
      isBreaking,
      isFeatured,
      tags,
    });
  };

  const isBusy =
    isSubmitting ||
    compressingCover ||
    compressingGallery ||
    uploadingOnSubmit;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#263746]/75 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="article-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl">
        {/* Cabeçalho do Modal */}
        <div className="flex items-center justify-between border-b-2 border-[#D6A843] bg-[#123B50] px-5 py-4 text-white">
          <div>
            <h2
              id="article-modal-title"
              className="font-display text-lg font-extrabold"
            >
              {isEditing ? "Editar Notícia" : "Nova Matéria Editorial"}
            </h2>
            <p className="text-xs text-white/80">
              Preencha os campos com foco em SEO, acessibilidade e compressão automática de fotos (MB → KB).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar formulário de notícia"
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Corpo com Scroll */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6"
        >
          {errorMessage && (
            <div
              role="alert"
              className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800"
            >
              {errorMessage}
            </div>
          )}

          {/* Manchete e Slug */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="md:col-span-8">
              <label
                htmlFor="article-title"
                className="block text-xs font-bold uppercase tracking-wider text-[#123B50]"
              >
                Manchete Principal *
              </label>
              <input
                id="article-title"
                type="text"
                required
                minLength={8}
                maxLength={180}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Porto de Salvador bate recorde de exportações no trimestre"
                className="mt-1.5 w-full rounded-md border border-[#123B50]/20 px-3 py-2 text-sm text-[#263746] focus:border-[#123B50] focus:outline-none"
              />
            </div>

            <div className="md:col-span-4">
              <label
                htmlFor="article-category"
                className="block text-xs font-bold uppercase tracking-wider text-[#123B50]"
              >
                Editoria (Categoria) *
              </label>
              <select
                id="article-category"
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#123B50]/20 bg-white px-3 py-2 text-sm text-[#263746] focus:border-[#123B50] focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="md:col-span-7">
              <label
                htmlFor="article-subtitle"
                className="block text-xs font-bold uppercase tracking-wider text-[#123B50]"
              >
                Subtítulo / Linha Fina *
              </label>
              <textarea
                id="article-subtitle"
                required
                rows={2}
                minLength={10}
                maxLength={320}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Resumo objetivo que complementa a manchete e melhora o snippet de SEO."
                className="mt-1.5 w-full rounded-md border border-[#123B50]/20 px-3 py-2 text-sm text-[#263746] focus:border-[#123B50] focus:outline-none"
              />
            </div>

            <div className="md:col-span-5">
              <label
                htmlFor="article-slug"
                className="block text-xs font-bold uppercase tracking-wider text-[#123B50]"
              >
                Slug da URL (Opcional)
              </label>
              <input
                id="article-slug"
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="gerado-automaticamente"
                className="mt-1.5 w-full rounded-md border border-[#123B50]/20 px-3 py-2 text-sm text-[#263746] focus:border-[#123B50] focus:outline-none"
              />
              <p className="mt-1 truncate text-[11px] text-slate-500">
                URL: /noticia/
                <span className="font-semibold text-slate-700">
                  {previewSlug || "..."}
                </span>
              </p>
            </div>
          </div>

          {/* Imagem de Capa + Compressão Automática + Presets */}
          <div className="rounded-md border border-[#123B50]/15 bg-[#EAF0F2] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#123B50]">
                  <ImagePlus
                    className="h-4 w-4 text-[#D6A843]"
                    aria-hidden="true"
                  />
                  Imagem de Capa & Compressão Automática (MB → KB)
                </span>
                <p className="mt-0.5 text-[11px] text-[#263746]/70">
                  Fotos pesadas em MB são convertidas automaticamente para KB antes de publicar.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#123B50] bg-white px-3 py-1.5 text-xs font-bold text-[#123B50] transition hover:bg-[#123B50] hover:text-[#D6A843]">
                {compressingCover ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {compressingCover
                    ? "Comprimindo para KB..."
                    : "Anexar foto de capa"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverFileSelect}
                  disabled={compressingCover || uploadingOnSubmit}
                  className="sr-only"
                />
              </label>
            </div>

            {pendingCover && (
              <div
                role="status"
                className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#123B50]/20 bg-white px-3 py-2 text-xs"
              >
                <span className="flex items-center gap-1.5 font-semibold text-[#123B50]">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>
                    Foto comprimida:{" "}
                    <strong className="text-[#263746]">
                      {formatFileSize(pendingCover.originalBytes)}
                    </strong>{" "}
                    →{" "}
                    <strong className="text-emerald-700">
                      {formatFileSize(pendingCover.compressedBytes)}
                    </strong>
                    {pendingCover.savingsPercent > 0
                      ? ` (-${pendingCover.savingsPercent}%)`
                      : ""}
                    {" • "}
                    {pendingCover.mimeType === "image/webp" ? "WebP" : "JPEG"}
                    {" (será enviada em KB ao postar)"}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleRemovePendingCover}
                  className="text-[11px] font-bold text-red-700 hover:underline"
                >
                  Remover anexo
                </button>
              </div>
            )}

            {uploadError && (
              <p role="alert" className="mt-2 text-xs font-semibold text-red-700">
                {uploadError}
              </p>
            )}

            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="space-y-3 md:col-span-7">
                <div>
                  <label
                    htmlFor="article-cover-url"
                    className="block text-[11px] font-bold uppercase text-slate-600"
                  >
                    URL ou Caminho da Imagem {pendingCover ? "(opcional com anexo)" : "*"}
                  </label>
                  <input
                    id="article-cover-url"
                    type="text"
                    required={!pendingCover}
                    value={pendingCover ? "" : coverImage}
                    onChange={(e) => {
                      if (pendingCover) handleRemovePendingCover();
                      setCoverImage(e.target.value);
                    }}
                    placeholder={
                      pendingCover
                        ? `Anexo pronto em KB (${formatFileSize(pendingCover.compressedBytes)}) — será enviado ao publicar`
                        : "https://... ou /images/news/..."
                    }
                    className="mt-1 w-full rounded-md border border-[#123B50]/20 bg-white px-3 py-2 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="article-cover-alt"
                      className="block text-[11px] font-bold uppercase text-slate-600"
                    >
                      Texto Alternativo (ALT) *
                    </label>
                    <button
                      type="button"
                      onClick={() => title.trim() && setCoverAlt(title.trim())}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#123B50] hover:text-[#263746] hover:underline"
                    >
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      Copiar da manchete
                    </button>
                  </div>
                  <input
                    id="article-cover-alt"
                    type="text"
                    required
                    minLength={5}
                    value={coverAlt}
                    onChange={(e) => setCoverAlt(e.target.value)}
                    placeholder="Descreva objetivamente o que aparece na foto"
                    className="mt-1 w-full rounded-md border border-[#123B50]/20 bg-white px-3 py-2 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="article-image-caption"
                    className="block text-[11px] font-bold uppercase text-slate-600"
                  >
                    Legenda / Crédito da Foto
                  </label>
                  <input
                    id="article-image-caption"
                    type="text"
                    value={imageCaption}
                    onChange={(e) => setImageCaption(e.target.value)}
                    placeholder="Ex: Foto: Redação Foco Bahia"
                    className="mt-1 w-full rounded-md border border-[#123B50]/20 bg-white px-3 py-2 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                  />
                </div>
              </div>

              <div className="md:col-span-5">
                <p className="mb-1 text-[11px] font-bold uppercase text-slate-600">
                  Pré-visualização
                </p>
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-md border border-slate-300 bg-slate-200">
                  {displayedCoverPreview ? (
                    <Image
                      src={displayedCoverPreview}
                      alt={coverAlt || "Pré-visualização da capa"}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : null}
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {GALLERY_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => {
                        if (pendingCover) handleRemovePendingCover();
                        setCoverImage(preset.url);
                      }}
                      className={`rounded border px-2 py-0.5 text-[10px] font-semibold transition ${
                        !pendingCover && coverImage === preset.url
                          ? "border-[#123B50] bg-[#123B50] text-[#D6A843]"
                          : "border-[#123B50]/20 bg-white text-[#263746] hover:bg-[#EAF0F2]"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Fotos Adicionais da Matéria (1 ou mais fotos comprimidas em KB) */}
          <div className="rounded-md border border-[#123B50]/15 bg-[#EAF0F2]/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#123B50]">
                  <Images
                    className="h-4 w-4 text-[#D6A843]"
                    aria-hidden="true"
                  />
                  Fotos Adicionais na Matéria ({galleryPhotos.length})
                </span>
                <p className="mt-0.5 text-[11px] text-[#263746]/70">
                  Anexe 1 ou mais fotos extras. Todas são comprimidas de MB para KB automaticamente ao postar.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#123B50] bg-white px-3 py-1.5 text-xs font-bold text-[#123B50] transition hover:bg-[#123B50] hover:text-[#D6A843]">
                {compressingGallery ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {compressingGallery
                    ? "Comprimindo fotos..."
                    : "Anexar fotos extras"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleGalleryFilesSelect}
                  disabled={compressingGallery || uploadingOnSubmit}
                  className="sr-only"
                />
              </label>
            </div>

            {galleryStats && (
              <div className="mt-3 flex items-center gap-1.5 rounded-md border border-[#123B50]/15 bg-white px-3 py-2 text-xs font-semibold text-[#123B50]">
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>
                  {galleryStats.count}{" "}
                  {galleryStats.count === 1
                    ? "foto comprimida"
                    : "fotos comprimidas"}
                  :{" "}
                  <strong className="text-[#263746]">
                    {formatFileSize(galleryStats.totalOriginal)}
                  </strong>{" "}
                  →{" "}
                  <strong className="text-emerald-700">
                    {formatFileSize(galleryStats.totalCompressed)}
                  </strong>
                  {galleryStats.savingsPercent > 0
                    ? ` (-${galleryStats.savingsPercent}% de peso)`
                    : ""}
                </span>
              </div>
            )}

            {galleryPhotos.length > 0 && (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {galleryPhotos.map((photo, index) => (
                  <div
                    key={photo.id}
                    className="overflow-hidden rounded-md border border-[#123B50]/15 bg-white p-2 shadow-2xs"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded bg-[#EAF0F2]">
                      <Image
                        src={photo.previewUrl}
                        alt={photo.caption || `Foto adicional ${index + 1}`}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveGalleryPhoto(photo.id)}
                        aria-label={`Remover foto adicional ${index + 1}`}
                        className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      {typeof photo.compressedBytes === "number" && (
                        <span className="absolute bottom-1.5 left-1.5 rounded bg-[#123B50]/90 px-1.5 py-0.5 text-[10px] font-bold text-[#D6A843]">
                          {typeof photo.originalBytes === "number"
                            ? `${formatFileSize(photo.originalBytes)} → ${formatFileSize(photo.compressedBytes)}`
                            : formatFileSize(photo.compressedBytes)}
                        </span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={photo.caption}
                      onChange={(e) =>
                        handleUpdateGalleryCaption(photo.id, e.target.value)
                      }
                      placeholder={`Legenda da foto ${index + 1} (opcional)`}
                      className="mt-2 w-full rounded border border-[#123B50]/20 px-2 py-1 text-[11px] text-[#263746] focus:border-[#123B50] focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Conteúdo da Matéria */}
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="article-content"
                className="block text-xs font-bold uppercase tracking-wider text-[#123B50]"
              >
                Corpo da Matéria *
              </label>
              <span className="text-[11px] font-medium text-slate-500">
                Tempo estimado de leitura: {readingTime} min
              </span>
            </div>
            <textarea
              id="article-content"
              required
              minLength={30}
              rows={7}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Escreva os parágrafos da reportagem separados por linha em branco..."
              className="mt-1.5 w-full rounded-md border border-[#123B50]/20 px-3 py-2.5 text-sm leading-relaxed text-[#263746] focus:border-[#123B50] focus:outline-none"
            />
          </div>

          {/* Autor, Tags, Status */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="article-author"
                className="block text-xs font-bold uppercase tracking-wider text-[#123B50]"
              >
                Autor *
              </label>
              <input
                id="article-author"
                type="text"
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#123B50]/20 px-3 py-2 text-sm text-[#263746] focus:border-[#123B50] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="article-role"
                className="block text-xs font-bold uppercase tracking-wider text-[#123B50]"
              >
                Cargo / Editoria
              </label>
              <input
                id="article-role"
                type="text"
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#123B50]/20 px-3 py-2 text-sm text-[#263746] focus:border-[#123B50] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="article-tags"
                className="block text-xs font-bold uppercase tracking-wider text-[#123B50]"
              >
                Tags (vírgula)
              </label>
              <input
                id="article-tags"
                type="text"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="Bahia, Salvador, Economia"
                className="mt-1.5 w-full rounded-md border border-[#123B50]/20 px-3 py-2 text-sm text-[#263746] focus:border-[#123B50] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="article-status"
                className="block text-xs font-bold uppercase tracking-wider text-[#123B50]"
              >
                Status
              </label>
              <select
                id="article-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ArticleStatus)}
                className="mt-1.5 w-full rounded-md border border-[#123B50]/20 bg-white px-3 py-2 text-sm font-semibold text-[#263746] focus:border-[#123B50] focus:outline-none"
              >
                <option value="published">Publicado</option>
                <option value="draft">Rascunho</option>
              </select>
            </div>
          </div>

          {/* Posicionamento Editorial */}
          <fieldset className="rounded-md border border-[#123B50]/15 bg-[#EAF0F2] p-4">
            <legend className="px-1 text-xs font-bold uppercase tracking-wider text-[#123B50]">
              Posicionamento na Capa do Portal
            </legend>
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-[#123B50]/15 bg-white p-3 hover:border-[#D6A843]">
                <input
                  type="checkbox"
                  checked={isHero}
                  onChange={(e) => setIsHero(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#D6A843]"
                />
                <span className="text-xs">
                  <strong className="block text-slate-900">
                    Manchete Principal (Hero)
                  </strong>
                  <span className="text-slate-500">
                    Destaque máximo no bloco principal da capa.
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-[#123B50]/15 bg-white p-3 hover:border-[#D6A843]">
                <input
                  type="checkbox"
                  checked={isBreaking}
                  onChange={(e) => setIsBreaking(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#D6A843]"
                />
                <span className="text-xs">
                  <strong className="block text-slate-900">
                    Ticker &ldquo;Destaques&rdquo;
                  </strong>
                  <span className="text-slate-500">
                    Exibir na barra rotativa de últimas notícias.
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-[#123B50]/15 bg-white p-3 hover:border-[#123B50]">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#123B50]"
                />
                <span className="text-xs">
                  <strong className="block text-slate-900">
                    Coluna Secundária
                  </strong>
                  <span className="text-slate-500">
                    Bloco de notícias recentes ao lado do Hero.
                  </span>
                </span>
              </label>
            </div>
          </fieldset>

          {/* Ações do Modal */}
          <div className="flex items-center justify-end gap-3 border-t border-[#123B50]/15 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#123B50]/20 bg-white px-4 py-2 text-sm font-semibold text-[#263746] hover:bg-[#EAF0F2]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex items-center gap-2 rounded-md bg-[#D6A843] px-5 py-2 text-sm font-bold text-[#123B50] shadow-xs transition hover:bg-[#C29534] disabled:opacity-60"
            >
              {isBusy && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {uploadingOnSubmit
                ? "Enviando fotos em KB..."
                : isEditing
                  ? "Salvar Alterações"
                  : "Publicar Matéria"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
