import assert from "node:assert/strict";
import test from "node:test";
import {
  estimateReadingTime,
  formatPtBrDate,
  slugify,
} from "../src/lib/formatters.ts";
import {
  adminAuthSchema,
  createArticleSchema,
  createBannerSchema,
  createCategorySchema,
  createClassifiedBusinessSchema,
  newsletterSchema,
} from "../src/domain/validation/schemas.ts";
import {
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsLink,
  buildInstagramLink,
  buildWhatsAppLink,
} from "../src/domain/entities/classified-business.ts";
import { getContrastTextColor } from "../src/lib/palette.ts";
import {
  buildCompressedFileName,
  calculateScaledDimensions,
  computeSavingsPercent,
  formatFileSize,
} from "../src/lib/image-compressor.ts";
import {
  composeArticleContent,
  extractArticleImageUrls,
  parseArticleBlocks,
  splitBodyAndGallery,
} from "../src/lib/article-media.ts";

test("slugify removes accents, punctuation and normalizes whitespace", () => {
  assert.equal(
    slugify("Polícia Militar reforça operação na BR-324 em Salvador!"),
    "policia-militar-reforca-operacao-na-br-324-em-salvador"
  );
  assert.equal(slugify("  Meio Ambiente & Saúde  "), "meio-ambiente-saude");
});

test("estimateReadingTime calculates minimum 1 minute and scales by word count", () => {
  assert.equal(estimateReadingTime("Texto curto."), 1);
  const longText = Array.from({ length: 450 }, () => "palavra").join(" ");
  assert.equal(estimateReadingTime(longText), 3);
});

test("formatPtBrDate formats ISO dates in Portuguese", () => {
  const formatted = formatPtBrDate("2026-11-10T15:00:00.000Z");
  assert.match(formatted, /10 de novembro de 2026/);
});

test("createCategorySchema validates hex color and name constraints", () => {
  const valid = createCategorySchema.safeParse({
    name: "Tecnologia",
    color: "#123B50",
    displayOrder: 5,
    showInMenu: true,
  });
  assert.equal(valid.success, true);

  const invalidColor = createCategorySchema.safeParse({
    name: "Tecnologia",
    color: "azul",
  });
  assert.equal(invalidColor.success, false);
});

test("createArticleSchema validates mandatory SEO and content fields", () => {
  const valid = createArticleSchema.safeParse({
    title: "Bahia registra aumento no turismo sustentável neste trimestre",
    subtitle: "Fluxo de visitantes cresceu 12% segundo levantamento estadual.",
    content:
      "Reportagem completa detalhando os resultados do setor turístico na Bahia ao longo dos últimos três meses.",
    coverImage: "/images/news/bahia-ferry.jpg",
    coverAlt: "Ferry-boat na Baía de Todos-os-Santos em Salvador",
    categoryId: "cat-1",
    authorName: "Redação Foco Bahia",
    status: "published",
    isHero: true,
    isBreaking: false,
    isFeatured: false,
    tags: ["Bahia", "Turismo"],
  });
  assert.equal(valid.success, true);

  const missingAlt = createArticleSchema.safeParse({
    title: "Título válido com mais de oito caracteres",
    subtitle: "Subtítulo válido para matéria jornalística",
    content: "Conteúdo suficientemente longo para passar na validação mínima.",
    coverImage: "/images/news/bahia-ferry.jpg",
    coverAlt: "",
    categoryId: "cat-1",
    authorName: "Redação",
  });
  assert.equal(missingAlt.success, false);
});

test("createBannerSchema validates banner variant, theme and href", () => {
  const valid = createBannerSchema.safeParse({
    advertiser: "Prefeitura de Salvador",
    headline: "E muito mais!",
    subheadline: "Obras de mobilidade na capital baiana.",
    href: "https://www.salvador.ba.gov.br",
    variant: "leaderboard",
    theme: "salvador-blue",
    isActive: true,
    displayOrder: 1,
  });
  assert.equal(valid.success, true);

  const invalidHref = createBannerSchema.safeParse({
    advertiser: "Anunciante",
    headline: "Campanha",
    href: "javascript:alert(1)",
    variant: "rectangle",
    theme: "salvador-blue",
  });
  assert.equal(invalidHref.success, false);
});

test("newsletterSchema normalizes and validates subscriber email", () => {
  const valid = newsletterSchema.safeParse({
    email: "  Leitor@FocoBahia.com.br ",
  });
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal(valid.data.email, "leitor@focobahia.com.br");
  }

  const invalid = newsletterSchema.safeParse({ email: "email-invalido" });
  assert.equal(invalid.success, false);
});

test("adminAuthSchema requires valid email and minimum 6-char password", () => {
  const valid = adminAuthSchema.safeParse({
    email: "editor@focobahia.com.br",
    password: "secretpassword",
    fullName: "Editor Chefe",
  });
  assert.equal(valid.success, true);

  const shortPassword = adminAuthSchema.safeParse({
    email: "editor@focobahia.com.br",
    password: "123",
  });
  assert.equal(shortPassword.success, false);
});

test("getContrastTextColor returns readable ink for dark and gold backgrounds", () => {
  assert.equal(getContrastTextColor("#123B50"), "#FFFFFF");
  assert.equal(getContrastTextColor("#263746"), "#FFFFFF");
  assert.equal(getContrastTextColor("#D6A843"), "#123B50");
  assert.equal(getContrastTextColor("#EAF0F2"), "#123B50");
  assert.equal(getContrastTextColor("invalid"), "#FFFFFF");
});

test("image compressor helpers format MB/KB sizes, scale proportionally and compute savings", () => {
  assert.equal(formatFileSize(512), "512 B");
  assert.equal(formatFileSize(150 * 1024), "150 KB");
  assert.equal(formatFileSize(4.5 * 1024 * 1024), "4,50 MB");

  assert.deepEqual(calculateScaledDimensions(4000, 3000, 1600, 1200), {
    width: 1600,
    height: 1200,
  });
  assert.deepEqual(calculateScaledDimensions(800, 600, 1600, 1200), {
    width: 800,
    height: 600,
  });

  assert.equal(
    buildCompressedFileName("Foto Evento Salvador 2026.PNG", "image/webp"),
    "Foto-Evento-Salvador-2026.webp"
  );
  assert.equal(
    buildCompressedFileName("imagem.heic", "image/jpeg"),
    "imagem.jpg"
  );

  assert.equal(computeSavingsPercent(5 * 1024 * 1024, 150 * 1024), 97);
  assert.equal(computeSavingsPercent(100 * 1024, 120 * 1024), 0);
});

test("article media helpers compose, split and parse multi-photo news content", () => {
  const composed = composeArticleContent("Primeiro parágrafo.\n\nSegundo parágrafo.", [
    { url: "https://cdn.focobahia.com.br/gallery/foto-1.webp", caption: "Vista aérea [Salvador]" },
    { url: "https://cdn.focobahia.com.br/gallery/foto-2.webp", caption: "" },
  ]);

  const blocks = parseArticleBlocks(composed);
  assert.equal(blocks.length, 4);
  assert.equal(blocks[0].type, "paragraph");
  assert.equal(blocks[2].type, "image");
  assert.equal(blocks[2].caption, "Vista aérea Salvador");

  const { bodyText, gallery } = splitBodyAndGallery(composed);
  assert.equal(bodyText, "Primeiro parágrafo.\n\nSegundo parágrafo.");
  assert.equal(gallery.length, 2);
  assert.deepEqual(extractArticleImageUrls(composed), [
    "https://cdn.focobahia.com.br/gallery/foto-1.webp",
    "https://cdn.focobahia.com.br/gallery/foto-2.webp",
  ]);
  assert.equal(estimateReadingTime(composed), 1);
});

test("classified business helpers build Maps, WhatsApp and Instagram links", () => {
  const loc = {
    address: "Rua das Laranjeiras, 145",
    neighborhood: "Pelourinho",
    city: "Salvador",
    state: "BA",
    zipCode: "40026-230",
    mapsUrl: "",
    latitude: null,
    longitude: null,
  };
  assert.match(buildGoogleMapsLink(loc), /google\.com\/maps\/search/);
  assert.match(buildGoogleMapsEmbedUrl(loc), /maps\.google\.com\/maps\?q=/);
  assert.equal(
    buildWhatsAppLink("(71) 99999-0001"),
    "https://wa.me/5571999990001"
  );
  assert.equal(
    buildInstagramLink("@focobahia"),
    "https://instagram.com/focobahia"
  );

  const validBiz = createClassifiedBusinessSchema.safeParse({
    name: "Empório Dendê",
    segment: "Gastronomia",
    description: "Culinária baiana autoral e cestas regionais em Salvador.",
    bannerImage: "/images/news/cultura-salvador.jpg",
    galleryImages: ["/images/news/bahia-ferry.jpg"],
    products: [
      {
        id: "p-1",
        name: "Moqueca Baiana",
        price: "R$ 138,00",
        description: "Serve duas pessoas.",
        imageUrl: "/images/news/cultura-salvador.jpg",
      },
    ],
    location: loc,
    whatsapp: "71999990001",
  });
  assert.equal(validBiz.success, true);
});

