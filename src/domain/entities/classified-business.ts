/**
 * Entidades de domínio para Classificados & Guia Comercial Foco Bahia.
 */

export interface BusinessProduct {
  id: string;
  name: string;
  price: string;
  description: string;
  imageUrl?: string;
}

export interface BusinessLocation {
  address: string;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
  mapsUrl: string;
  latitude?: number | null;
  longitude?: number | null;
}

export interface ClassifiedBusiness {
  id: string;
  name: string;
  slug: string;
  segment: string;
  tagline: string;
  description: string;
  bannerImage: string;
  logoImage: string;
  galleryImages: string[];
  products: BusinessProduct[];
  location: BusinessLocation;
  phone: string;
  whatsapp: string;
  website: string;
  instagram: string;
  openingHours: string;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: number;
  views: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateClassifiedBusinessDTO {
  name: string;
  slug?: string;
  segment: string;
  tagline?: string;
  description: string;
  bannerImage: string;
  logoImage?: string;
  galleryImages?: string[];
  products?: BusinessProduct[];
  location: BusinessLocation;
  phone?: string;
  whatsapp?: string;
  website?: string;
  instagram?: string;
  openingHours?: string;
  isFeatured?: boolean;
  isActive?: boolean;
  displayOrder?: number;
}

export interface UpdateClassifiedBusinessDTO
  extends Partial<CreateClassifiedBusinessDTO> {
  id: string;
}

export const CLASSIFIED_SEGMENTS = [
  "Gastronomia",
  "Saúde & Bem-Estar",
  "Imóveis",
  "Veículos & Autopeças",
  "Comércio & Varejo",
  "Serviços Profissionais",
  "Construção & Reformas",
  "Moda & Beleza",
  "Tecnologia",
  "Turismo & Hotelaria",
  "Educação",
  "Agronegócio",
] as const;

/**
 * Monta URL de busca/rotas do Google Maps usando link explícito, coordenadas ou endereço.
 */
export function buildGoogleMapsLink(location: BusinessLocation): string {
  const manual = location.mapsUrl?.trim();
  if (
    manual &&
    (manual.startsWith("https://") || manual.startsWith("http://"))
  ) {
    return manual;
  }

  if (
    typeof location.latitude === "number" &&
    typeof location.longitude === "number" &&
    Number.isFinite(location.latitude) &&
    Number.isFinite(location.longitude)
  ) {
    return `https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`;
  }

  const parts = [
    location.address,
    location.neighborhood,
    location.city,
    location.state,
    location.zipCode,
    "Brasil",
  ]
    .map((part) => part?.trim())
    .filter(Boolean);

  if (parts.length <= 1) {
    return "https://www.google.com/maps/search/?api=1&query=Salvador+BA+Brasil";
  }

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts.join(", "))}`;
}

/**
 * Monta URL incorporável (iframe) do Google Maps para exibir a localização da empresa.
 */
export function buildGoogleMapsEmbedUrl(location: BusinessLocation): string {
  if (
    typeof location.latitude === "number" &&
    typeof location.longitude === "number" &&
    Number.isFinite(location.latitude) &&
    Number.isFinite(location.longitude)
  ) {
    return `https://maps.google.com/maps?q=${location.latitude},${location.longitude}&z=15&output=embed`;
  }

  const parts = [
    location.address,
    location.neighborhood,
    location.city || "Salvador",
    location.state || "BA",
    location.zipCode,
    "Brasil",
  ]
    .map((part) => part?.trim())
    .filter(Boolean);

  return `https://maps.google.com/maps?q=${encodeURIComponent(parts.join(", "))}&z=15&output=embed`;
}

/**
 * Normaliza número de WhatsApp para link wa.me (suporta números BR com ou sem DDI 55).
 */
export function buildWhatsAppLink(rawWhatsapp: string, message?: string): string {
  const trimmed = rawWhatsapp.trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }

  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";
  const fullNumber =
    digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;

  const query = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${fullNumber}${query}`;
}

/**
 * Normaliza arroba ou link do Instagram para URL completa.
 */
export function buildInstagramLink(rawInstagram: string): string {
  const trimmed = rawInstagram.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  const handle = trimmed.replace(/^@+/, "").replace(/^instagram\.com\//i, "");
  return handle ? `https://instagram.com/${handle}` : "";
}
