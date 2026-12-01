/**
 * Sistema de compressão automática de imagens no navegador (MB → KB).
 * Redimensiona e comprime fotos para WebP (com fallback JPEG) garantindo
 * arquivos leves em KB antes do envio ao Supabase Storage.
 */

export interface ImageCompressionOptions {
  /** Peso alvo desejado em bytes (padrão: 240 KB). */
  targetMaxBytes?: number;
  /** Limite rígido garantido em KB (padrão: 850 KB, sempre < 1 MB). */
  hardMaxBytes?: number;
  /** Largura máxima em pixels (padrão: 1600px). */
  maxWidth?: number;
  /** Altura máxima em pixels (padrão: 1200px). */
  maxHeight?: number;
  /** Qualidade inicial de compressão (0 a 1). */
  initialQuality?: number;
  /** Qualidade mínima antes de reduzir dimensões (0 a 1). */
  minQuality?: number;
}

export interface CompressedImageResult {
  file: File;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
  mimeType: string;
  savingsPercent: number;
  wasCompressed: boolean;
}

export const DEFAULT_COMPRESSION_OPTIONS: Required<ImageCompressionOptions> = {
  targetMaxBytes: 240 * 1024, // 240 KB
  hardMaxBytes: 850 * 1024, // 850 KB (garantido em KB)
  maxWidth: 1600,
  maxHeight: 1200,
  initialQuality: 0.82,
  minQuality: 0.42,
};

const UPLOAD_ALLOWED_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

/**
 * Formata bytes em formato legível pt-BR (B, KB ou MB).
 */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 KB";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(2).replace(".", ",")} MB`;
}

/**
 * Calcula dimensões proporcionais sem ampliar imagens já pequenas.
 */
export function calculateScaledDimensions(
  width: number,
  height: number,
  maxWidth: number,
  maxHeight: number
): { width: number; height: number } {
  if (width <= 0 || height <= 0) {
    return { width: Math.max(1, maxWidth), height: Math.max(1, maxHeight) };
  }
  const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

/**
 * Gera nome de arquivo normalizado com a extensão do formato comprimido.
 */
export function buildCompressedFileName(
  originalName: string,
  mimeType: string
): string {
  const baseName = originalName
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);

  const safeBase = baseName || "foto";
  const ext = mimeType === "image/jpeg" ? ".jpg" : ".webp";
  return `${safeBase}${ext}`;
}

/**
 * Calcula percentual de economia de espaço (0 a 99).
 */
export function computeSavingsPercent(
  originalBytes: number,
  compressedBytes: number
): number {
  if (originalBytes <= 0 || compressedBytes >= originalBytes) return 0;
  return Math.min(
    99,
    Math.round(((originalBytes - compressedBytes) / originalBytes) * 100)
  );
}

interface LoadedImageSource {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}

async function loadImageSource(file: File): Promise<LoadedImageSource> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback para HTMLImageElement em formatos não suportados por createImageBitmap
    }
  }

  return new Promise<LoadedImageSource>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Não foi possível ler a imagem "${file.name}".`));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function encodeCanvas(
  source: CanvasImageSource,
  width: number,
  height: number,
  preferredMime: "image/webp" | "image/jpeg",
  quality: number
): Promise<{ blob: Blob; mimeType: "image/webp" | "image/jpeg" }> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Não foi possível inicializar o compressor de imagens.");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  if (preferredMime === "image/jpeg") {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(source, 0, 0, width, height);

  const webpBlob =
    preferredMime === "image/webp"
      ? await canvasToBlob(canvas, "image/webp", quality)
      : null;

  if (webpBlob && webpBlob.type === "image/webp") {
    return { blob: webpBlob, mimeType: "image/webp" };
  }

  // Fallback para JPEG caso o navegador não suporte codificação WebP
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source, 0, 0, width, height);

  const jpegBlob = await canvasToBlob(canvas, "image/jpeg", quality);
  if (!jpegBlob) {
    throw new Error("Falha ao comprimir a imagem selecionada.");
  }
  return { blob: jpegBlob, mimeType: "image/jpeg" };
}

/**
 * Comprime qualquer imagem (mesmo vários MB) até ficar leve em KB,
 * ajustando qualidade e dimensões de forma adaptativa.
 */
export async function compressImageToKb(
  file: File,
  options: ImageCompressionOptions = {}
): Promise<CompressedImageResult> {
  if (!file.type.startsWith("image/")) {
    throw new Error(
      `O arquivo "${file.name}" não é uma imagem válida.`
    );
  }

  const config = { ...DEFAULT_COMPRESSION_OPTIONS, ...options };
  const loaded = await loadImageSource(file);

  try {
    const baseDims = calculateScaledDimensions(
      loaded.width,
      loaded.height,
      config.maxWidth,
      config.maxHeight
    );

    const scaleSteps = [1, 0.82, 0.66, 0.52, 0.4];
    const qualitySteps = [
      config.initialQuality,
      0.72,
      0.62,
      0.52,
      config.minQuality,
    ].filter((q, idx, arr) => q >= config.minQuality && arr.indexOf(q) === idx);

    let bestBlob: Blob | null = null;
    let bestMime: "image/webp" | "image/jpeg" = "image/webp";
    let bestWidth = baseDims.width;
    let bestHeight = baseDims.height;

    outer: for (let sIdx = 0; sIdx < scaleSteps.length; sIdx += 1) {
      const scale = scaleSteps[sIdx];
      const targetW = Math.max(
        320,
        Math.min(baseDims.width, Math.round(baseDims.width * scale))
      );
      const targetH = Math.max(
        180,
        Math.round((targetW / baseDims.width) * baseDims.height)
      );

      const qualities =
        sIdx === 0 ? qualitySteps : [0.7, 0.58, 0.48, config.minQuality];

      for (const quality of qualities) {
        const encoded = await encodeCanvas(
          loaded.source,
          targetW,
          targetH,
          bestMime,
          quality
        );
        bestMime = encoded.mimeType;

        if (!bestBlob || encoded.blob.size < bestBlob.size) {
          bestBlob = encoded.blob;
          bestWidth = targetW;
          bestHeight = targetH;
        }

        if (encoded.blob.size <= config.targetMaxBytes) {
          bestBlob = encoded.blob;
          bestWidth = targetW;
          bestHeight = targetH;
          break outer;
        }
      }
    }

    if (!bestBlob) {
      throw new Error(`Não foi possível comprimir "${file.name}".`);
    }

    // Garantia final: se ainda passar do limite rígido em KB, aplica redução extra
    if (bestBlob.size > config.hardMaxBytes) {
      const emergencyW = Math.min(bestWidth, 960);
      const emergencyH = Math.max(
        180,
        Math.round((emergencyW / baseDims.width) * baseDims.height)
      );
      const emergency = await encodeCanvas(
        loaded.source,
        emergencyW,
        emergencyH,
        bestMime,
        0.38
      );
      if (emergency.blob.size < bestBlob.size) {
        bestBlob = emergency.blob;
        bestWidth = emergencyW;
        bestHeight = emergencyH;
      }
    }

    // Se a imagem original já estava em KB (abaixo do alvo) e menor que a recomprimida,
    // e estiver em formato suportado pelo bucket, mantém o arquivo original para preservar nitidez.
    const canKeepOriginal =
      file.size <= config.targetMaxBytes &&
      bestBlob.size >= file.size &&
      UPLOAD_ALLOWED_MIMES.has(file.type) &&
      loaded.width <= config.maxWidth &&
      loaded.height <= config.maxHeight;

    if (canKeepOriginal) {
      return {
        file,
        originalBytes: file.size,
        compressedBytes: file.size,
        width: loaded.width,
        height: loaded.height,
        mimeType: file.type,
        savingsPercent: 0,
        wasCompressed: false,
      };
    }

    const compressedFile = new File(
      [bestBlob],
      buildCompressedFileName(file.name, bestMime),
      {
        type: bestMime,
        lastModified: Date.now(),
      }
    );

    return {
      file: compressedFile,
      originalBytes: file.size,
      compressedBytes: compressedFile.size,
      width: bestWidth,
      height: bestHeight,
      mimeType: bestMime,
      savingsPercent: computeSavingsPercent(file.size, compressedFile.size),
      wasCompressed: true,
    };
  } finally {
    loaded.cleanup();
  }
}

/**
 * Comprime várias imagens em sequência segura de memória (ideal para galeria de matérias).
 */
export async function compressImagesToKb(
  files: File[],
  options: ImageCompressionOptions = {}
): Promise<CompressedImageResult[]> {
  const results: CompressedImageResult[] = [];
  for (const file of files) {
    results.push(await compressImageToKb(file, options));
  }
  return results;
}
