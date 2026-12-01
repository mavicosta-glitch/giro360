/**
 * Helpers para suportar múltiplas imagens no corpo das matérias
 * usando blocos Markdown padrão `![Legenda](url)` sem exigir migração de banco.
 */

export interface ArticleImageBlock {
  type: "image";
  url: string;
  caption: string;
}

export interface ArticleParagraphBlock {
  type: "paragraph";
  text: string;
}

export type ArticleContentBlock = ArticleParagraphBlock | ArticleImageBlock;

export interface GalleryPhotoItem {
  url: string;
  caption: string;
}

const IMAGE_BLOCK_REGEX = /^!\[([^\]]*)\]\(([^)\s]+)\)$/;

function isSafeImageUrl(url: string): boolean {
  return (
    url.startsWith("/") ||
    url.startsWith("https://") ||
    url.startsWith("http://")
  );
}

/**
 * Sanitiza legenda para não quebrar a sintaxe Markdown `![Legenda](url)`.
 */
export function sanitizeImageCaption(caption: string): string {
  return caption.replace(/[\r\n]+/g, " ").replace(/[[\]]/g, "").trim();
}

/**
 * Serializa uma foto como bloco Markdown editorial.
 */
export function serializeImageBlock(url: string, caption = ""): string {
  const cleanCaption = sanitizeImageCaption(caption);
  return `![${cleanCaption}](${url.trim()})`;
}

/**
 * Converte o conteúdo salvo da matéria em blocos tipados (parágrafos e fotos).
 */
export function parseArticleBlocks(content: string): ArticleContentBlock[] {
  return content
    .split(/\n\n+/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block): ArticleContentBlock => {
      const match = block.match(IMAGE_BLOCK_REGEX);
      if (match && isSafeImageUrl(match[2])) {
        return {
          type: "image",
          caption: match[1].trim(),
          url: match[2].trim(),
        };
      }
      return {
        type: "paragraph",
        text: block,
      };
    });
}

/**
 * Separa o texto principal da matéria das fotos anexadas ao final (galeria),
 * permitindo editar texto e fotos separadamente no painel administrativo.
 */
export function splitBodyAndGallery(content: string): {
  bodyText: string;
  gallery: GalleryPhotoItem[];
} {
  const blocks = parseArticleBlocks(content);
  let splitIndex = blocks.length;

  while (splitIndex > 0 && blocks[splitIndex - 1].type === "image") {
    splitIndex -= 1;
  }

  const bodyBlocks = blocks.slice(0, splitIndex);
  const trailingImages = blocks
    .slice(splitIndex)
    .filter((b): b is ArticleImageBlock => b.type === "image")
    .map((b) => ({ url: b.url, caption: b.caption }));

  const bodyText = bodyBlocks
    .map((block) =>
      block.type === "image"
        ? serializeImageBlock(block.url, block.caption)
        : block.text
    )
    .join("\n\n");

  return { bodyText, gallery: trailingImages };
}

/**
 * Combina texto principal e galeria de fotos no conteúdo final salvo no banco.
 */
export function composeArticleContent(
  bodyText: string,
  gallery: GalleryPhotoItem[]
): string {
  const cleanBody = bodyText.trim();
  const validGallery = gallery.filter((item) => isSafeImageUrl(item.url.trim()));
  if (validGallery.length === 0) return cleanBody;

  const galleryMarkdown = validGallery
    .map((item) => serializeImageBlock(item.url, item.caption))
    .join("\n\n");

  return cleanBody ? `${cleanBody}\n\n${galleryMarkdown}` : galleryMarkdown;
}

/**
 * Extrai todas as URLs de imagens presentes no corpo da matéria (para SEO / JSON-LD).
 */
export function extractArticleImageUrls(content: string): string[] {
  return parseArticleBlocks(content)
    .filter((block): block is ArticleImageBlock => block.type === "image")
    .map((block) => block.url);
}
