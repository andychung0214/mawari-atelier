export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export function validateUploadFile(file) {
  if (!file || !ALLOWED_TYPES.has(file.type)) {
    return { ok: false, error: '請選擇 PNG、JPG 或 WebP 圖片。' };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { ok: false, error: '圖片內容是空的，請選擇其他檔案。' };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: '圖片不可超過 8 MiB。' };
  }
  return { ok: true, error: null };
}

export async function decodeImageFile(file) {
  const validation = validateUploadFile(file);
  if (!validation.ok) throw new TypeError(validation.error);

  if (typeof globalThis.createImageBitmap === 'function') {
    const bitmap = await globalThis.createImageBitmap(file);
    const dimensions = { width: bitmap.width, height: bitmap.height };
    bitmap.close?.();
    if (!dimensions.width || !dimensions.height) throw new TypeError('無法解析圖片尺寸。');
    return dimensions;
  }

  if (typeof globalThis.Image !== 'function') {
    throw new TypeError('此瀏覽器不支援圖片解碼。');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    return await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
      image.onerror = () => reject(new TypeError('圖片已損壞或無法解碼。'));
      image.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function createObjectUrlManager(urlApi = globalThis.URL) {
  let current = null;
  return {
    replace(file) {
      if (current) urlApi.revokeObjectURL(current);
      current = urlApi.createObjectURL(file);
      return current;
    },
    clear() {
      if (current) urlApi.revokeObjectURL(current);
      current = null;
    },
    get current() {
      return current;
    }
  };
}
