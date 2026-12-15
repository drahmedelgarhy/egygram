import { supabase } from '../lib/supabase';

export type StorageBucket = 'avatars' | 'posts' | 'stories' | 'reels' | 'ad-creatives';

const BUCKET_RULES: Record<
  StorageBucket,
  { maxBytes: number; allowedPrefixes: string[]; label: string }
> = {
  avatars: {
    maxBytes: 5 * 1024 * 1024,
    allowedPrefixes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    label: '5 ميجابايت (صورة)',
  },
  posts: {
    maxBytes: 10 * 1024 * 1024,
    allowedPrefixes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    label: '10 ميجابايت (صورة)',
  },
  stories: {
    maxBytes: 15 * 1024 * 1024,
    allowedPrefixes: ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'],
    label: '15 ميجابايت (صورة أو فيديو)',
  },
  reels: {
    maxBytes: 50 * 1024 * 1024,
    allowedPrefixes: ['video/mp4', 'video/webm', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp'],
    label: '50 ميجابايت (فيديو أو غلاف)',
  },
  'ad-creatives': {
    maxBytes: 10 * 1024 * 1024,
    allowedPrefixes: ['image/jpeg', 'image/png', 'image/webp', 'video/mp4'],
    label: '10 ميجابايت (صورة أو فيديو)',
  },
};

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

export async function compressImageIfNeeded(
  file: File,
  maxDim = 1440,
  quality = 0.84
): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.size < 120 * 1024) {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(objectUrl);
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', quality)
    );

    if (!blob || blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'upload';
    return new File([blob], `${baseName}.webp`, { type: 'image/webp' });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadToCloudStorage(
  bucket: StorageBucket,
  file: File,
  userId: string
): Promise<{ url?: string; error?: string }> {
  if (!supabase) {
    return { error: 'التخزين السحابي غير مهيأ حالياً.' };
  }

  const rule = BUCKET_RULES[bucket];
  if (!rule.allowedPrefixes.includes(file.type)) {
    return { error: `صيغة الملف غير مدعومة. الحد المسموح: ${rule.label}.` };
  }

  const preparedFile = await compressImageIfNeeded(
    file,
    bucket === 'avatars' ? 640 : 1440,
    0.84
  );

  if (preparedFile.size > rule.maxBytes) {
    return { error: `حجم الملف يتجاوز الحد الأقصى (${rule.label}).` };
  }

  const ext = MIME_TO_EXT[preparedFile.type];
  if (!ext) {
    return { error: `صيغة الملف غير مدعومة. الحد المسموح: ${rule.label}.` };
  }
  const uniqueId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const filePath = `${userId}/${Date.now()}-${uniqueId}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(filePath, preparedFile, {
      contentType: preparedFile.type,
      upsert: false,
    });

  if (uploadError) {
    return { error: uploadError.message };
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return { url: data.publicUrl };
}
