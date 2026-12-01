"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Images,
  Loader2,
  MapPin,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  buildGoogleMapsLink,
  CLASSIFIED_SEGMENTS,
  type ClassifiedBusiness,
} from "@/domain/entities/classified-business";
import type { CreateClassifiedBusinessInput } from "@/domain/validation/schemas";
import { slugify } from "@/lib/formatters";
import {
  compressImagesToKb,
  compressImageToKb,
  formatFileSize,
} from "@/lib/image-compressor";

interface PendingImageDraft {
  file: File;
  previewUrl: string;
  originalBytes: number;
  compressedBytes: number;
  savingsPercent: number;
}

interface GalleryDraft {
  id: string;
  uploadedUrl?: string;
  previewUrl: string;
  pendingFile?: File;
  originalBytes?: number;
  compressedBytes?: number;
}

interface ProductDraft {
  id: string;
  name: string;
  price: string;
  description: string;
  uploadedImageUrl: string;
  pendingImage?: PendingImageDraft;
}

interface ClassifiedBusinessFormModalProps {
  business?: ClassifiedBusiness | null;
  isSubmitting: boolean;
  errorMessage?: string | null;
  onClose: () => void;
  onSave: (
    payload: CreateClassifiedBusinessInput & { id?: string }
  ) => Promise<void>;
}

async function uploadClassifiedImage(file: File): Promise<string> {
  const fileToSend =
    file.size >= 1024 * 1024 ? (await compressImageToKb(file)).file : file;

  const formData = new FormData();
  formData.append("file", fileToSend);
  formData.append("folder", "classifieds");

  const res = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  });
  const json = (await res.json()) as { url?: string; error?: string };
  if (!res.ok || !json.url) {
    throw new Error(json.error ?? "Falha ao enviar imagem para o Storage.");
  }
  return json.url;
}

export function ClassifiedBusinessFormModal({
  business,
  isSubmitting,
  errorMessage,
  onClose,
  onSave,
}: ClassifiedBusinessFormModalProps) {
  const isEditing = Boolean(business);

  const [name, setName] = useState(business?.name ?? "");
  const [slug, setSlug] = useState(business?.slug ?? "");
  const [segment, setSegment] = useState(
    business?.segment ?? CLASSIFIED_SEGMENTS[0]
  );
  const [tagline, setTagline] = useState(business?.tagline ?? "");
  const [description, setDescription] = useState(business?.description ?? "");

  const [bannerImage, setBannerImage] = useState(business?.bannerImage ?? "");
  const [pendingBanner, setPendingBanner] = useState<PendingImageDraft | null>(
    null
  );

  const [logoImage, setLogoImage] = useState(business?.logoImage ?? "");
  const [pendingLogo, setPendingLogo] = useState<PendingImageDraft | null>(null);

  const [gallery, setGallery] = useState<GalleryDraft[]>(() =>
    (business?.galleryImages ?? []).map((url, idx) => ({
      id: `existing-photo-${idx}-${url}`,
      uploadedUrl: url,
      previewUrl: url,
    }))
  );

  const [products, setProducts] = useState<ProductDraft[]>(() =>
    (business?.products ?? []).map((prod) => ({
      id: prod.id,
      name: prod.name,
      price: prod.price,
      description: prod.description,
      uploadedImageUrl: prod.imageUrl ?? "",
    }))
  );

  const [address, setAddress] = useState(business?.location.address ?? "");
  const [neighborhood, setNeighborhood] = useState(
    business?.location.neighborhood ?? ""
  );
  const [city, setCity] = useState(business?.location.city ?? "Salvador");
  const [stateUf, setStateUf] = useState(business?.location.state ?? "BA");
  const [zipCode, setZipCode] = useState(business?.location.zipCode ?? "");
  const [mapsUrl, setMapsUrl] = useState(business?.location.mapsUrl ?? "");
  const [latitude, setLatitude] = useState(
    typeof business?.location.latitude === "number"
      ? String(business.location.latitude)
      : ""
  );
  const [longitude, setLongitude] = useState(
    typeof business?.location.longitude === "number"
      ? String(business.location.longitude)
      : ""
  );

  const [phone, setPhone] = useState(business?.phone ?? "");
  const [whatsapp, setWhatsapp] = useState(business?.whatsapp ?? "");
  const [website, setWebsite] = useState(business?.website ?? "");
  const [instagram, setInstagram] = useState(business?.instagram ?? "");
  const [openingHours, setOpeningHours] = useState(
    business?.openingHours ?? ""
  );
  const [isFeatured, setIsFeatured] = useState(business?.isFeatured ?? false);
  const [isActive, setIsActive] = useState(business?.isActive ?? true);
  const [displayOrder, setDisplayOrder] = useState(
    String(business?.displayOrder ?? 0)
  );

  const [compressingTarget, setCompressingTarget] = useState<string | null>(
    null
  );
  const [uploadingOnSubmit, setUploadingOnSubmit] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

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

  const parseCoord = (raw: string): number | null => {
    const cleaned = raw.trim().replace(",", ".");
    if (!cleaned) return null;
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : null;
  };

  const previewSlug = slug.trim() ? slugify(slug) : slugify(name);
  const mapsPreviewHref = buildGoogleMapsLink({
    address,
    neighborhood,
    city,
    state: stateUf,
    zipCode,
    mapsUrl,
    latitude: parseCoord(latitude),
    longitude: parseCoord(longitude),
  });

  const handleBannerSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setCompressingTarget("banner");
    setLocalError(null);
    try {
      const compressed = await compressImageToKb(file);
      const previewUrl = registerObjectUrl(compressed.file);
      setPendingBanner((prev) => {
        if (prev) revokeObjectUrl(prev.previewUrl);
        return {
          file: compressed.file,
          previewUrl,
          originalBytes: compressed.originalBytes,
          compressedBytes: compressed.compressedBytes,
          savingsPercent: compressed.savingsPercent,
        };
      });
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : "Erro ao comprimir banner."
      );
    } finally {
      setCompressingTarget(null);
    }
  };

  const handleLogoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setCompressingTarget("logo");
    setLocalError(null);
    try {
      const compressed = await compressImageToKb(file, {
        maxWidth: 640,
        maxHeight: 640,
        targetMaxBytes: 120 * 1024,
      });
      const previewUrl = registerObjectUrl(compressed.file);
      setPendingLogo((prev) => {
        if (prev) revokeObjectUrl(prev.previewUrl);
        return {
          file: compressed.file,
          previewUrl,
          originalBytes: compressed.originalBytes,
          compressedBytes: compressed.compressedBytes,
          savingsPercent: compressed.savingsPercent,
        };
      });
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : "Erro ao comprimir logo."
      );
    } finally {
      setCompressingTarget(null);
    }
  };

  const handleGallerySelect = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    setCompressingTarget("gallery");
    setLocalError(null);
    try {
      const compressedList = await compressImagesToKb(files);
      const added: GalleryDraft[] = compressedList.map((item, idx) => ({
        id: `photo-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        previewUrl: registerObjectUrl(item.file),
        pendingFile: item.file,
        originalBytes: item.originalBytes,
        compressedBytes: item.compressedBytes,
      }));
      setGallery((prev) => [...prev, ...added]);
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : "Erro ao comprimir fotos da galeria."
      );
    } finally {
      setCompressingTarget(null);
    }
  };

  const handleRemoveGalleryItem = (id: string) => {
    setGallery((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) revokeObjectUrl(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleAddProduct = () => {
    setProducts((prev) => [
      ...prev,
      {
        id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: "",
        price: "",
        description: "",
        uploadedImageUrl: "",
      },
    ]);
  };

  const handleUpdateProduct = (
    id: string,
    patch: Partial<Pick<ProductDraft, "name" | "price" | "description" | "uploadedImageUrl">>
  ) => {
    setProducts((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleProductPhotoSelect = async (
    productId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setCompressingTarget(`product-${productId}`);
    setLocalError(null);
    try {
      const compressed = await compressImageToKb(file, {
        maxWidth: 1000,
        maxHeight: 1000,
        targetMaxBytes: 180 * 1024,
      });
      const previewUrl = registerObjectUrl(compressed.file);
      setProducts((prev) =>
        prev.map((item) => {
          if (item.id !== productId) return item;
          if (item.pendingImage) revokeObjectUrl(item.pendingImage.previewUrl);
          return {
            ...item,
            pendingImage: {
              file: compressed.file,
              previewUrl,
              originalBytes: compressed.originalBytes,
              compressedBytes: compressed.compressedBytes,
              savingsPercent: compressed.savingsPercent,
            },
          };
        })
      );
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : "Erro ao comprimir imagem do produto."
      );
    } finally {
      setCompressingTarget(null);
    }
  };

  const handleRemoveProduct = (id: string) => {
    setProducts((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.pendingImage) {
        revokeObjectUrl(target.pendingImage.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLocalError(null);

    if (!pendingBanner && !bannerImage.trim()) {
      setLocalError(
        "Anexe uma imagem de banner ou informe a URL do banner da empresa."
      );
      return;
    }

    const hasPendingUploads =
      Boolean(pendingBanner) ||
      Boolean(pendingLogo) ||
      gallery.some((g) => Boolean(g.pendingFile && !g.uploadedUrl)) ||
      products.some((p) => Boolean(p.pendingImage));

    let finalBanner = bannerImage.trim();
    let finalLogo = logoImage.trim();
    const updatedGallery = [...gallery];
    const updatedProducts = [...products];

    if (hasPendingUploads) {
      setUploadingOnSubmit(true);
      try {
        if (pendingBanner) {
          finalBanner = await uploadClassifiedImage(pendingBanner.file);
          setBannerImage(finalBanner);
          revokeObjectUrl(pendingBanner.previewUrl);
          setPendingBanner(null);
        }

        if (pendingLogo) {
          finalLogo = await uploadClassifiedImage(pendingLogo.file);
          setLogoImage(finalLogo);
          revokeObjectUrl(pendingLogo.previewUrl);
          setPendingLogo(null);
        }

        for (let i = 0; i < updatedGallery.length; i += 1) {
          const item = updatedGallery[i];
          if (item.pendingFile && !item.uploadedUrl) {
            const url = await uploadClassifiedImage(item.pendingFile);
            const oldPreview = item.previewUrl;
            updatedGallery[i] = {
              ...item,
              uploadedUrl: url,
              previewUrl: url,
              pendingFile: undefined,
            };
            setGallery([...updatedGallery]);
            revokeObjectUrl(oldPreview);
          }
        }

        for (let i = 0; i < updatedProducts.length; i += 1) {
          const prod = updatedProducts[i];
          if (prod.pendingImage) {
            const url = await uploadClassifiedImage(prod.pendingImage.file);
            const oldPreview = prod.pendingImage.previewUrl;
            updatedProducts[i] = {
              ...prod,
              uploadedImageUrl: url,
              pendingImage: undefined,
            };
            setProducts([...updatedProducts]);
            revokeObjectUrl(oldPreview);
          }
        }
      } catch (err) {
        setLocalError(
          err instanceof Error
            ? err.message
            : "Erro ao enviar imagens da empresa."
        );
        return;
      } finally {
        setUploadingOnSubmit(false);
      }
    }

    const validProducts = updatedProducts
      .filter((prod) => prod.name.trim().length >= 2)
      .map((prod) => ({
        id: prod.id,
        name: prod.name.trim(),
        price: prod.price.trim(),
        description: prod.description.trim(),
        imageUrl: prod.uploadedImageUrl.trim(),
      }));

    await onSave({
      id: business?.id,
      name: name.trim(),
      slug: slug.trim() || undefined,
      segment: segment.trim(),
      tagline: tagline.trim(),
      description: description.trim(),
      bannerImage: finalBanner,
      logoImage: finalLogo,
      galleryImages: updatedGallery
        .map((g) => g.uploadedUrl?.trim())
        .filter((u): u is string => Boolean(u)),
      products: validProducts,
      location: {
        address: address.trim(),
        neighborhood: neighborhood.trim(),
        city: city.trim(),
        state: stateUf.trim() || "BA",
        zipCode: zipCode.trim(),
        mapsUrl: mapsUrl.trim(),
        latitude: parseCoord(latitude),
        longitude: parseCoord(longitude),
      },
      phone: phone.trim(),
      whatsapp: whatsapp.trim(),
      website: website.trim(),
      instagram: instagram.trim(),
      openingHours: openingHours.trim(),
      isFeatured,
      isActive,
      displayOrder: Number(displayOrder) || 0,
    });
  };

  const isBusy =
    isSubmitting || uploadingOnSubmit || compressingTarget !== null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#263746]/75 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="classified-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b-2 border-[#D6A843] bg-[#123B50] px-5 py-4 text-white">
          <div>
            <h2
              id="classified-modal-title"
              className="flex items-center gap-2 font-display text-lg font-extrabold"
            >
              <Store className="h-5 w-5 text-[#D6A843]" aria-hidden="true" />
              {isEditing
                ? "Editar Empresa nos Classificados"
                : "Cadastrar Nova Empresa nos Classificados"}
            </h2>
            <p className="text-xs text-white/80">
              Cadastre banner, logo, fotos, produtos e localização. Todas as imagens são comprimidas automaticamente (MB → KB).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar formulário de empresa"
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6"
        >
          {(errorMessage || localError) && (
            <div
              role="alert"
              className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800"
            >
              {localError || errorMessage}
            </div>
          )}

          {/* 1. Dados Básicos */}
          <fieldset className="space-y-4">
            <legend className="text-xs font-black uppercase tracking-wider text-[#123B50]">
              1. Dados da Empresa & Contato
            </legend>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-5">
                <label
                  htmlFor="biz-name"
                  className="block text-xs font-bold uppercase text-[#123B50]"
                >
                  Nome da Empresa *
                </label>
                <input
                  id="biz-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Empório Dendê & Sabores"
                  className="mt-1 w-full rounded-md border border-[#123B50]/20 px-3 py-2 text-sm text-[#263746] focus:border-[#123B50] focus:outline-none"
                />
              </div>

              <div className="md:col-span-4">
                <label
                  htmlFor="biz-segment"
                  className="block text-xs font-bold uppercase text-[#123B50]"
                >
                  Segmento / Categoria *
                </label>
                <input
                  id="biz-segment"
                  type="text"
                  list="classified-segments-list"
                  required
                  value={segment}
                  onChange={(e) => setSegment(e.target.value)}
                  placeholder="Ex: Gastronomia, Saúde, Imóveis..."
                  className="mt-1 w-full rounded-md border border-[#123B50]/20 px-3 py-2 text-sm text-[#263746] focus:border-[#123B50] focus:outline-none"
                />
                <datalist id="classified-segments-list">
                  {CLASSIFIED_SEGMENTS.map((seg) => (
                    <option key={seg} value={seg} />
                  ))}
                </datalist>
              </div>

              <div className="md:col-span-3">
                <label
                  htmlFor="biz-slug"
                  className="block text-xs font-bold uppercase text-[#123B50]"
                >
                  Slug (Opcional)
                </label>
                <input
                  id="biz-slug"
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="automatico"
                  className="mt-1 w-full rounded-md border border-[#123B50]/20 px-3 py-2 text-sm text-[#263746] focus:border-[#123B50] focus:outline-none"
                />
                <p className="mt-0.5 truncate text-[10px] text-slate-500">
                  /classificados/{previewSlug || "..."}
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="biz-tagline"
                className="block text-xs font-bold uppercase text-[#123B50]"
              >
                Frase Curta / Slogan de Destaque
              </label>
              <input
                id="biz-tagline"
                type="text"
                maxLength={180}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Ex: Culinária baiana autoral com entrega rápida em Salvador."
                className="mt-1 w-full rounded-md border border-[#123B50]/20 px-3 py-2 text-sm text-[#263746] focus:border-[#123B50] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="biz-description"
                className="block text-xs font-bold uppercase text-[#123B50]"
              >
                Descrição Completa da Empresa *
              </label>
              <textarea
                id="biz-description"
                required
                minLength={10}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Conte aos leitores os diferenciais, especialidades e atendimento da empresa..."
                className="mt-1 w-full rounded-md border border-[#123B50]/20 px-3 py-2 text-sm text-[#263746] focus:border-[#123B50] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="biz-whatsapp"
                  className="block text-[11px] font-bold uppercase text-slate-600"
                >
                  WhatsApp (com DDD)
                </label>
                <input
                  id="biz-whatsapp"
                  type="text"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="(71) 99999-0000"
                  className="mt-1 w-full rounded-md border border-[#123B50]/20 px-3 py-2 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="biz-phone"
                  className="block text-[11px] font-bold uppercase text-slate-600"
                >
                  Telefone Fixo / Celular
                </label>
                <input
                  id="biz-phone"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(71) 3321-0000"
                  className="mt-1 w-full rounded-md border border-[#123B50]/20 px-3 py-2 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="biz-instagram"
                  className="block text-[11px] font-bold uppercase text-slate-600"
                >
                  Instagram
                </label>
                <input
                  id="biz-instagram"
                  type="text"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  placeholder="@suaempresa"
                  className="mt-1 w-full rounded-md border border-[#123B50]/20 px-3 py-2 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="biz-website"
                  className="block text-[11px] font-bold uppercase text-slate-600"
                >
                  Site (Opcional)
                </label>
                <input
                  id="biz-website"
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-md border border-[#123B50]/20 px-3 py-2 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-6">
                <label
                  htmlFor="biz-hours"
                  className="block text-[11px] font-bold uppercase text-slate-600"
                >
                  Horário de Funcionamento
                </label>
                <input
                  id="biz-hours"
                  type="text"
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  placeholder="Ex: Seg a Sáb • 08h às 19h"
                  className="mt-1 w-full rounded-md border border-[#123B50]/20 px-3 py-2 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="biz-order"
                  className="block text-[11px] font-bold uppercase text-slate-600"
                >
                  Ordem
                </label>
                <input
                  id="biz-order"
                  type="number"
                  min={0}
                  max={999}
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#123B50]/20 px-3 py-2 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-end gap-4 pb-1 sm:col-span-4">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#123B50]">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="h-4 w-4 accent-[#D6A843]"
                  />
                  Destaque (Banner)
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#123B50]">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 accent-[#123B50]"
                  />
                  Empresa Ativa
                </label>
              </div>
            </div>
          </fieldset>

          {/* 2. Banner Principal e Logo */}
          <fieldset className="rounded-md border border-[#123B50]/15 bg-[#EAF0F2] p-4 space-y-4">
            <legend className="px-1 text-xs font-black uppercase tracking-wider text-[#123B50]">
              2. Banner da Empresa & Logo (Compressão MB → KB)
            </legend>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              {/* Banner */}
              <div className="space-y-2 md:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[#123B50]">
                    <ImagePlus className="h-4 w-4 text-[#D6A843]" aria-hidden="true" />
                    Banner Principal *
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#123B50] bg-white px-3 py-1 text-xs font-bold text-[#123B50] hover:bg-[#123B50] hover:text-[#D6A843]">
                    {compressingTarget === "banner" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {compressingTarget === "banner"
                      ? "Comprimindo..."
                      : "Enviar Banner"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleBannerSelect}
                      className="sr-only"
                    />
                  </label>
                </div>

                {pendingBanner && (
                  <p className="flex items-center justify-between rounded bg-white px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700">
                    <span className="flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatFileSize(pendingBanner.originalBytes)} →{" "}
                      {formatFileSize(pendingBanner.compressedBytes)} (-
                      {pendingBanner.savingsPercent}%)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        revokeObjectUrl(pendingBanner.previewUrl);
                        setPendingBanner(null);
                      }}
                      className="text-red-700 hover:underline"
                    >
                      Remover
                    </button>
                  </p>
                )}

                <input
                  type="text"
                  value={pendingBanner ? "" : bannerImage}
                  onChange={(e) => {
                    if (pendingBanner) {
                      revokeObjectUrl(pendingBanner.previewUrl);
                      setPendingBanner(null);
                    }
                    setBannerImage(e.target.value);
                  }}
                  placeholder={
                    pendingBanner
                      ? "Banner pronto em KB — será enviado ao salvar"
                      : "Ou cole a URL do banner (https://... ou /images/...)"
                  }
                  className="w-full rounded-md border border-[#123B50]/20 bg-white px-3 py-1.5 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                />

                {(pendingBanner?.previewUrl || bannerImage) && (
                  <div className="relative aspect-[16/6] w-full overflow-hidden rounded-md border border-[#123B50]/15 bg-slate-200">
                    <Image
                      src={pendingBanner?.previewUrl || bannerImage}
                      alt="Pré-visualização do banner"
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                )}
              </div>

              {/* Logo */}
              <div className="space-y-2 md:col-span-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#123B50]">
                    Logo / Foto Perfil
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#123B50] bg-white px-2.5 py-1 text-[11px] font-bold text-[#123B50] hover:bg-[#123B50] hover:text-[#D6A843]">
                    {compressingTarget === "logo" ? (
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-3 w-3" aria-hidden="true" />
                    )}
                    Enviar Logo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoSelect}
                      className="sr-only"
                    />
                  </label>
                </div>

                {pendingLogo && (
                  <p className="rounded bg-white px-2 py-1 text-[10px] font-semibold text-emerald-700">
                    {formatFileSize(pendingLogo.originalBytes)} →{" "}
                    {formatFileSize(pendingLogo.compressedBytes)}
                  </p>
                )}

                <input
                  type="text"
                  value={pendingLogo ? "" : logoImage}
                  onChange={(e) => {
                    if (pendingLogo) {
                      revokeObjectUrl(pendingLogo.previewUrl);
                      setPendingLogo(null);
                    }
                    setLogoImage(e.target.value);
                  }}
                  placeholder="URL opcional da logo"
                  className="w-full rounded-md border border-[#123B50]/20 bg-white px-2.5 py-1.5 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                />

                {(pendingLogo?.previewUrl || logoImage) && (
                  <div className="relative mx-auto h-24 w-24 overflow-hidden rounded-lg border-2 border-white bg-white shadow-xs">
                    <Image
                      src={pendingLogo?.previewUrl || logoImage}
                      alt="Pré-visualização da logo"
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                )}
              </div>
            </div>
          </fieldset>

          {/* 3. Galeria de Fotos da Empresa */}
          <fieldset className="rounded-md border border-[#123B50]/15 bg-[#EAF0F2]/60 p-4 space-y-3">
            <legend className="px-1 text-xs font-black uppercase tracking-wider text-[#123B50]">
              3. Galeria de Fotos ({gallery.length})
            </legend>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[#263746]/80">
                Anexe fotos do espaço físico, equipe ou atendimento (todas comprimidas de MB para KB).
              </p>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#123B50] bg-white px-3 py-1.5 text-xs font-bold text-[#123B50] hover:bg-[#123B50] hover:text-[#D6A843]">
                {compressingTarget === "gallery" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Images className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {compressingTarget === "gallery"
                  ? "Comprimindo fotos..."
                  : "Anexar fotos (múltiplas)"}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleGallerySelect}
                  className="sr-only"
                />
              </label>
            </div>

            {gallery.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {gallery.map((item, idx) => (
                  <div
                    key={item.id}
                    className="relative aspect-[16/10] overflow-hidden rounded-md border border-[#123B50]/15 bg-white"
                  >
                    <Image
                      src={item.previewUrl}
                      alt={`Foto ${idx + 1}`}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveGalleryItem(item.id)}
                      aria-label={`Remover foto ${idx + 1}`}
                      className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-white hover:bg-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    {typeof item.compressedBytes === "number" && (
                      <span className="absolute bottom-1 left-1 rounded bg-[#123B50]/90 px-1.5 py-0.5 text-[10px] font-bold text-[#D6A843]">
                        {typeof item.originalBytes === "number"
                          ? `${formatFileSize(item.originalBytes)} → ${formatFileSize(item.compressedBytes)}`
                          : formatFileSize(item.compressedBytes)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </fieldset>

          {/* 4. Produtos & Serviços */}
          <fieldset className="rounded-md border border-[#123B50]/15 bg-white p-4 space-y-3">
            <legend className="px-1 text-xs font-black uppercase tracking-wider text-[#123B50]">
              4. Produtos & Serviços ({products.length})
            </legend>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[#263746]/80">
                Cadastre os produtos ou serviços com preço, descrição e foto (comprimida em KB).
              </p>
              <button
                type="button"
                onClick={handleAddProduct}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#123B50] px-3 py-1.5 text-xs font-bold text-[#D6A843] transition hover:bg-[#263746]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Adicionar Produto
              </button>
            </div>

            {products.length === 0 ? (
              <div className="rounded-md border border-dashed border-[#123B50]/20 bg-[#EAF0F2]/40 py-6 text-center text-xs text-[#263746]/70">
                Nenhum produto cadastrado ainda. Clique em &ldquo;Adicionar Produto&rdquo; para montar a vitrine desta empresa.
              </div>
            ) : (
              <div className="space-y-3">
                {products.map((prod, index) => {
                  const preview =
                    prod.pendingImage?.previewUrl || prod.uploadedImageUrl;
                  return (
                    <div
                      key={prod.id}
                      className="rounded-md border border-[#123B50]/15 bg-[#EAF0F2]/45 p-3"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#123B50]">
                          <ShoppingBag
                            className="h-3.5 w-3.5 text-[#D6A843]"
                            aria-hidden="true"
                          />
                          Produto #{index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveProduct(prod.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-red-700 hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Remover
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                        <div className="space-y-2 md:col-span-8">
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <input
                              type="text"
                              required
                              minLength={2}
                              value={prod.name}
                              onChange={(e) =>
                                handleUpdateProduct(prod.id, {
                                  name: e.target.value,
                                })
                              }
                              placeholder="Nome do produto ou serviço *"
                              className="sm:col-span-2 rounded-md border border-[#123B50]/20 bg-white px-2.5 py-1.5 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                            />
                            <input
                              type="text"
                              value={prod.price}
                              onChange={(e) =>
                                handleUpdateProduct(prod.id, {
                                  price: e.target.value,
                                })
                              }
                              placeholder="Preço (ex: R$ 89,90)"
                              className="rounded-md border border-[#123B50]/20 bg-white px-2.5 py-1.5 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                            />
                          </div>
                          <textarea
                            rows={2}
                            value={prod.description}
                            onChange={(e) =>
                              handleUpdateProduct(prod.id, {
                                description: e.target.value,
                              })
                            }
                            placeholder="Descrição curta do produto ou oferta..."
                            className="w-full rounded-md border border-[#123B50]/20 bg-white px-2.5 py-1.5 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                          />
                        </div>

                        <div className="space-y-2 md:col-span-4">
                          <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#123B50]/30 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#123B50] hover:bg-[#123B50] hover:text-[#D6A843]">
                            {compressingTarget === `product-${prod.id}` ? (
                              <Loader2
                                className="h-3.5 w-3.5 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            {preview ? "Trocar foto" : "Foto do produto"}
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) =>
                                handleProductPhotoSelect(prod.id, e)
                              }
                              className="sr-only"
                            />
                          </label>

                          {prod.pendingImage && (
                            <p className="text-center text-[10px] font-semibold text-emerald-700">
                              {formatFileSize(prod.pendingImage.originalBytes)} →{" "}
                              {formatFileSize(prod.pendingImage.compressedBytes)}
                            </p>
                          )}

                          {preview && (
                            <div className="relative aspect-[16/10] w-full overflow-hidden rounded border border-[#123B50]/15 bg-white">
                              <Image
                                src={preview}
                                alt={prod.name || `Produto ${index + 1}`}
                                fill
                                unoptimized
                                className="object-cover"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </fieldset>

          {/* 5. Localização & Mapa */}
          <fieldset className="rounded-md border border-[#123B50]/15 bg-[#EAF0F2] p-4 space-y-3">
            <legend className="px-1 text-xs font-black uppercase tracking-wider text-[#123B50]">
              5. Localização & Google Maps
            </legend>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-6">
                <label
                  htmlFor="biz-address"
                  className="block text-[11px] font-bold uppercase text-slate-600"
                >
                  Endereço (Rua, Av, Número) *
                </label>
                <input
                  id="biz-address"
                  type="text"
                  required
                  minLength={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Ex: Av. Tancredo Neves, 1200"
                  className="mt-1 w-full rounded-md border border-[#123B50]/20 bg-white px-3 py-2 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="biz-neighborhood"
                  className="block text-[11px] font-bold uppercase text-slate-600"
                >
                  Bairro
                </label>
                <input
                  id="biz-neighborhood"
                  type="text"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="Ex: Caminho das Árvores"
                  className="mt-1 w-full rounded-md border border-[#123B50]/20 bg-white px-3 py-2 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="biz-zip"
                  className="block text-[11px] font-bold uppercase text-slate-600"
                >
                  CEP
                </label>
                <input
                  id="biz-zip"
                  type="text"
                  value={zipCode}
                  onChange={(e) => setZipCode(e.target.value)}
                  placeholder="41820-020"
                  className="mt-1 w-full rounded-md border border-[#123B50]/20 bg-white px-3 py-2 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor="biz-city"
                  className="block text-[11px] font-bold uppercase text-slate-600"
                >
                  Cidade *
                </label>
                <input
                  id="biz-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Salvador"
                  className="mt-1 w-full rounded-md border border-[#123B50]/20 bg-white px-3 py-2 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="biz-state"
                  className="block text-[11px] font-bold uppercase text-slate-600"
                >
                  Estado
                </label>
                <input
                  id="biz-state"
                  type="text"
                  value={stateUf}
                  onChange={(e) => setStateUf(e.target.value)}
                  placeholder="BA"
                  className="mt-1 w-full rounded-md border border-[#123B50]/20 bg-white px-3 py-2 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="biz-lat"
                  className="block text-[11px] font-bold uppercase text-slate-600"
                >
                  Latitude (Opcional)
                </label>
                <input
                  id="biz-lat"
                  type="text"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="-12.9777"
                  className="mt-1 w-full rounded-md border border-[#123B50]/20 bg-white px-3 py-2 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="biz-lng"
                  className="block text-[11px] font-bold uppercase text-slate-600"
                >
                  Longitude (Opcional)
                </label>
                <input
                  id="biz-lng"
                  type="text"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="-38.5016"
                  className="mt-1 w-full rounded-md border border-[#123B50]/20 bg-white px-3 py-2 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-9">
                <label
                  htmlFor="biz-maps"
                  className="block text-[11px] font-bold uppercase text-slate-600"
                >
                  Link Direto do Google Maps (Opcional — gerado automaticamente se vazio)
                </label>
                <input
                  id="biz-maps"
                  type="url"
                  value={mapsUrl}
                  onChange={(e) => setMapsUrl(e.target.value)}
                  placeholder="https://maps.google.com/..."
                  className="mt-1 w-full rounded-md border border-[#123B50]/20 bg-white px-3 py-2 text-xs text-[#263746] focus:border-[#123B50] focus:outline-none"
                />
              </div>

              <div className="flex items-end sm:col-span-3">
                <a
                  href={mapsPreviewHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-[#123B50] bg-white px-3 py-2 text-xs font-bold text-[#123B50] hover:bg-[#123B50] hover:text-[#D6A843]"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  Testar Mapa
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          </fieldset>

          {/* Ações */}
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
                ? "Enviando imagens em KB..."
                : isEditing
                  ? "Salvar Empresa"
                  : "Cadastrar Empresa"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
