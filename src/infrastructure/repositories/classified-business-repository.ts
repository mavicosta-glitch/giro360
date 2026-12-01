import type {
  BusinessProduct,
  ClassifiedBusiness,
  CreateClassifiedBusinessDTO,
  UpdateClassifiedBusinessDTO,
} from "@/domain/entities/classified-business";
import {
  createSupabaseAdminClient,
  createSupabasePublicClient,
  isMissingTableError,
  translateSupabaseError,
} from "@/infrastructure/supabase/client";
import { slugify } from "@/lib/formatters";

interface ClassifiedBusinessRow {
  id: string;
  name: string;
  slug: string;
  segment: string;
  tagline: string | null;
  description: string | null;
  banner_image: string;
  logo_image: string | null;
  gallery_images: string[] | null;
  products: unknown;
  address: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  maps_url: string | null;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  whatsapp: string | null;
  website: string | null;
  instagram: string | null;
  opening_hours: string | null;
  is_featured: boolean;
  is_active: boolean;
  display_order: number;
  views: number;
  created_at: string;
  updated_at: string;
}

function parseProducts(raw: unknown): BusinessProduct[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === "object" && item !== null
    )
    .map((item, idx) => ({
      id:
        typeof item.id === "string" && item.id.trim()
          ? item.id.trim()
          : `prod-${idx + 1}`,
      name: typeof item.name === "string" ? item.name.trim() : "",
      price: typeof item.price === "string" ? item.price.trim() : "",
      description:
        typeof item.description === "string" ? item.description.trim() : "",
      imageUrl:
        typeof item.imageUrl === "string" && item.imageUrl.trim()
          ? item.imageUrl.trim()
          : undefined,
    }))
    .filter((item) => item.name.length > 0);
}

function mapRowToBusiness(row: ClassifiedBusinessRow): ClassifiedBusiness {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    segment: row.segment,
    tagline: row.tagline ?? "",
    description: row.description ?? "",
    bannerImage: row.banner_image,
    logoImage: row.logo_image ?? "",
    galleryImages: Array.isArray(row.gallery_images)
      ? row.gallery_images.filter((img): img is string => typeof img === "string" && img.trim().length > 0)
      : [],
    products: parseProducts(row.products),
    location: {
      address: row.address ?? "",
      neighborhood: row.neighborhood ?? "",
      city: row.city ?? "Salvador",
      state: row.state ?? "BA",
      zipCode: row.zip_code ?? "",
      mapsUrl: row.maps_url ?? "",
      latitude: typeof row.latitude === "number" ? row.latitude : null,
      longitude: typeof row.longitude === "number" ? row.longitude : null,
    },
    phone: row.phone ?? "",
    whatsapp: row.whatsapp ?? "",
    website: row.website ?? "",
    instagram: row.instagram ?? "",
    openingHours: row.opening_hours ?? "",
    isFeatured: Boolean(row.is_featured),
    isActive: Boolean(row.is_active),
    displayOrder: Number(row.display_order ?? 0),
    views: Number(row.views ?? 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface ClassifiedFilterOptions {
  activeOnly?: boolean;
  featuredOnly?: boolean;
  segment?: string;
  city?: string;
  search?: string;
}

export class ClassifiedBusinessRepository {
  async isTableReady(accessToken?: string): Promise<boolean> {
    const client = accessToken
      ? createSupabaseAdminClient(accessToken)
      : createSupabasePublicClient();
    const { error } = await client
      .from("classified_businesses")
      .select("id")
      .limit(1);
    return !isMissingTableError(error);
  }

  async findAll(
    options?: ClassifiedFilterOptions,
    accessToken?: string
  ): Promise<ClassifiedBusiness[]> {
    const client = accessToken
      ? createSupabaseAdminClient(accessToken)
      : createSupabasePublicClient();

    let query = client
      .from("classified_businesses")
      .select("*")
      .order("is_featured", { ascending: false })
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (options?.activeOnly) {
      query = query.eq("is_active", true);
    }
    if (options?.featuredOnly) {
      query = query.eq("is_featured", true);
    }
    if (options?.segment && options.segment !== "all") {
      query = query.eq("segment", options.segment);
    }
    if (options?.city && options.city !== "all") {
      query = query.eq("city", options.city);
    }

    const { data, error } = await query;
    if (error) {
      if (isMissingTableError(error)) return [];
      throw new Error(
        translateSupabaseError(error, "Erro ao carregar empresas dos classificados.")
      );
    }

    let items = ((data ?? []) as unknown as ClassifiedBusinessRow[]).map(
      mapRowToBusiness
    );

    const search = options?.search?.trim().toLowerCase();
    if (search) {
      items = items.filter(
        (biz) =>
          biz.name.toLowerCase().includes(search) ||
          biz.segment.toLowerCase().includes(search) ||
          biz.tagline.toLowerCase().includes(search) ||
          biz.description.toLowerCase().includes(search) ||
          biz.location.city.toLowerCase().includes(search) ||
          biz.location.neighborhood.toLowerCase().includes(search) ||
          biz.products.some(
            (prod) =>
              prod.name.toLowerCase().includes(search) ||
              prod.description.toLowerCase().includes(search)
          )
      );
    }

    return items;
  }

  async findBySlug(
    slug: string,
    accessToken?: string
  ): Promise<ClassifiedBusiness | null> {
    const client = accessToken
      ? createSupabaseAdminClient(accessToken)
      : createSupabasePublicClient();

    const { data, error } = await client
      .from("classified_businesses")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error)) return null;
      throw new Error(
        translateSupabaseError(error, "Erro ao buscar empresa.")
      );
    }

    return data
      ? mapRowToBusiness(data as unknown as ClassifiedBusinessRow)
      : null;
  }

  async findById(
    id: string,
    accessToken?: string
  ): Promise<ClassifiedBusiness | null> {
    const client = accessToken
      ? createSupabaseAdminClient(accessToken)
      : createSupabasePublicClient();

    const { data, error } = await client
      .from("classified_businesses")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error)) return null;
      throw new Error(
        translateSupabaseError(error, "Erro ao buscar empresa.")
      );
    }

    return data
      ? mapRowToBusiness(data as unknown as ClassifiedBusinessRow)
      : null;
  }

  private async ensureUniqueSlug(
    baseInput: string,
    accessToken?: string,
    ignoreId?: string
  ): Promise<string> {
    const client = createSupabaseAdminClient(accessToken);
    const baseSlug = slugify(baseInput) || `empresa-${Date.now()}`;
    let candidate = baseSlug;
    let counter = 2;

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const { data } = await client
        .from("classified_businesses")
        .select("id")
        .eq("slug", candidate)
        .maybeSingle();

      if (!data || (ignoreId && data.id === ignoreId)) {
        return candidate;
      }
      candidate = `${baseSlug}-${counter}`;
      counter += 1;
    }

    return `${baseSlug}-${Date.now()}`;
  }

  async create(
    dto: CreateClassifiedBusinessDTO,
    accessToken?: string
  ): Promise<ClassifiedBusiness> {
    const client = createSupabaseAdminClient(accessToken);
    const uniqueSlug = await this.ensureUniqueSlug(
      dto.slug?.trim() || dto.name,
      accessToken
    );

    const { data, error } = await client
      .from("classified_businesses")
      .insert({
        name: dto.name.trim(),
        slug: uniqueSlug,
        segment: dto.segment.trim(),
        tagline: (dto.tagline ?? "").trim(),
        description: dto.description.trim(),
        banner_image: dto.bannerImage.trim(),
        logo_image: (dto.logoImage ?? "").trim(),
        gallery_images: (dto.galleryImages ?? []).map((u) => u.trim()).filter(Boolean),
        products: (dto.products ?? []).map((prod, idx) => ({
          id: prod.id?.trim() || `prod-${Date.now()}-${idx + 1}`,
          name: prod.name.trim(),
          price: (prod.price ?? "").trim(),
          description: (prod.description ?? "").trim(),
          imageUrl: (prod.imageUrl ?? "").trim(),
        })),
        address: dto.location.address.trim(),
        neighborhood: (dto.location.neighborhood ?? "").trim(),
        city: dto.location.city.trim(),
        state: (dto.location.state || "BA").trim(),
        zip_code: (dto.location.zipCode ?? "").trim(),
        maps_url: (dto.location.mapsUrl ?? "").trim(),
        latitude: dto.location.latitude ?? null,
        longitude: dto.location.longitude ?? null,
        phone: (dto.phone ?? "").trim(),
        whatsapp: (dto.whatsapp ?? "").trim(),
        website: (dto.website ?? "").trim(),
        instagram: (dto.instagram ?? "").trim(),
        opening_hours: (dto.openingHours ?? "").trim(),
        is_featured: dto.isFeatured ?? false,
        is_active: dto.isActive ?? true,
        display_order: dto.displayOrder ?? 0,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(
        translateSupabaseError(
          error,
          "Erro ao cadastrar empresa nos classificados."
        )
      );
    }

    return mapRowToBusiness(data as unknown as ClassifiedBusinessRow);
  }

  async update(
    dto: UpdateClassifiedBusinessDTO,
    accessToken?: string
  ): Promise<ClassifiedBusiness> {
    const client = createSupabaseAdminClient(accessToken);
    const { data: existing, error: fetchError } = await client
      .from("classified_businesses")
      .select("*")
      .eq("id", dto.id)
      .maybeSingle();

    if (fetchError || !existing) {
      throw new Error("Empresa não encontrada.");
    }

    const row = existing as unknown as ClassifiedBusinessRow;
    const nextSlug =
      dto.slug !== undefined && dto.slug.trim() !== row.slug
        ? await this.ensureUniqueSlug(dto.slug.trim() || dto.name || row.name, accessToken, row.id)
        : row.slug;

    const { data, error } = await client
      .from("classified_businesses")
      .update({
        name: dto.name !== undefined ? dto.name.trim() : row.name,
        slug: nextSlug,
        segment: dto.segment !== undefined ? dto.segment.trim() : row.segment,
        tagline: dto.tagline !== undefined ? dto.tagline.trim() : row.tagline,
        description:
          dto.description !== undefined
            ? dto.description.trim()
            : row.description,
        banner_image:
          dto.bannerImage !== undefined
            ? dto.bannerImage.trim()
            : row.banner_image,
        logo_image:
          dto.logoImage !== undefined ? dto.logoImage.trim() : row.logo_image,
        gallery_images:
          dto.galleryImages !== undefined
            ? dto.galleryImages.map((u) => u.trim()).filter(Boolean)
            : row.gallery_images,
        products:
          dto.products !== undefined
            ? dto.products.map((prod, idx) => ({
                id: prod.id?.trim() || `prod-${Date.now()}-${idx + 1}`,
                name: prod.name.trim(),
                price: (prod.price ?? "").trim(),
                description: (prod.description ?? "").trim(),
                imageUrl: (prod.imageUrl ?? "").trim(),
              }))
            : row.products,
        address:
          dto.location?.address !== undefined
            ? dto.location.address.trim()
            : row.address,
        neighborhood:
          dto.location?.neighborhood !== undefined
            ? dto.location.neighborhood.trim()
            : row.neighborhood,
        city:
          dto.location?.city !== undefined
            ? dto.location.city.trim()
            : row.city,
        state:
          dto.location?.state !== undefined
            ? dto.location.state.trim()
            : row.state,
        zip_code:
          dto.location?.zipCode !== undefined
            ? dto.location.zipCode.trim()
            : row.zip_code,
        maps_url:
          dto.location?.mapsUrl !== undefined
            ? dto.location.mapsUrl.trim()
            : row.maps_url,
        latitude:
          dto.location?.latitude !== undefined
            ? dto.location.latitude
            : row.latitude,
        longitude:
          dto.location?.longitude !== undefined
            ? dto.location.longitude
            : row.longitude,
        phone: dto.phone !== undefined ? dto.phone.trim() : row.phone,
        whatsapp:
          dto.whatsapp !== undefined ? dto.whatsapp.trim() : row.whatsapp,
        website: dto.website !== undefined ? dto.website.trim() : row.website,
        instagram:
          dto.instagram !== undefined ? dto.instagram.trim() : row.instagram,
        opening_hours:
          dto.openingHours !== undefined
            ? dto.openingHours.trim()
            : row.opening_hours,
        is_featured: dto.isFeatured ?? row.is_featured,
        is_active: dto.isActive ?? row.is_active,
        display_order: dto.displayOrder ?? row.display_order,
      })
      .eq("id", dto.id)
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(
        translateSupabaseError(error, "Erro ao atualizar empresa.")
      );
    }

    return mapRowToBusiness(data as unknown as ClassifiedBusinessRow);
  }

  async delete(id: string, accessToken?: string): Promise<void> {
    const client = createSupabaseAdminClient(accessToken);
    const { error } = await client
      .from("classified_businesses")
      .delete()
      .eq("id", id);

    if (error) {
      throw new Error(
        translateSupabaseError(error, "Erro ao excluir empresa.")
      );
    }
  }

  async incrementViewsBySlug(slug: string): Promise<void> {
    try {
      const client = createSupabasePublicClient();
      await client.rpc("increment_classified_views", { target_slug: slug });
    } catch {
      // Não bloqueia renderização se o RPC ainda não existir
    }
  }
}

export const classifiedBusinessRepository = new ClassifiedBusinessRepository();
