import { createClient, User } from '@supabase/supabase-js';
import type { CmsState, GrseiMedia, NewsletterCampaign } from '../types';

const SYSTEM_CMS_CATEGORY = '__GRSEI_SYSTEM_CMS__';
const SYSTEM_NEWSLETTERS_CATEGORY = '__GRSEI_SYSTEM_NEWSLETTERS__';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://sppegdlvstfbhovhparh.supabase.co';

export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_CNny01IpoucG7K_U2tGKpg_iLV75s4h';

export const AUTHORIZED_ADMIN_EMAIL = (
  import.meta.env.VITE_ADMIN_EMAIL || 'sebastien@grseirefugeesports.org'
).toLowerCase();

export const STORAGE_BUCKET = 'grsei-media';
export const MEDIA_TABLE = 'grsei_media';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export function isAuthorizedAdmin(user: User | null | undefined): boolean {
  if (!user || !user.email) return false;
  return user.email.toLowerCase() === AUTHORIZED_ADMIN_EMAIL;
}

export function isSafeHttpUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function extractYouTubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/watch\?.*v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match && match[1]) return match[1];
  }
  return null;
}

export function getYouTubeEmbedUrl(url: string | null | undefined): string | null {
  const id = extractYouTubeId(url);
  if (!id) return null;
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
}

export function getYouTubeThumbnailUrl(url: string | null | undefined): string | null {
  const id = extractYouTubeId(url);
  if (!id) return null;
  return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
}

export function getMediaPublicUrl(filePath: string | null | undefined): string | null {
  if (!filePath) return null;
  if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
    return isSafeHttpUrl(filePath) ? filePath : null;
  }
  const cleanPath = filePath.replace(/^\/+/, '');
  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(cleanPath);
  return data?.publicUrl || null;
}

export function normalizeMediaType(item: Pick<GrseiMedia, 'media_type' | 'youtube_url' | 'file_path'>): 'photo' | 'video' | 'youtube' {
  const raw = (item.media_type || '').toLowerCase().trim();
  if (raw === 'youtube' || (item.youtube_url && extractYouTubeId(item.youtube_url))) {
    return 'youtube';
  }
  if (
    raw === 'video' ||
    raw === 'mp4' ||
    raw.startsWith('video/') ||
    (item.file_path && /\.(mp4|webm|mov|m4v|ogv)(\?|$)/i.test(item.file_path))
  ) {
    return 'video';
  }
  return 'photo';
}

export async function fetchPublishedMedia(): Promise<{ data: GrseiMedia[]; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from(MEDIA_TABLE)
      .select('id, title, description, media_type, file_path, youtube_url, category, published, created_at')
      .eq('published', true)
      .neq('category', SYSTEM_CMS_CATEGORY)
      .neq('category', SYSTEM_NEWSLETTERS_CATEGORY)
      .order('created_at', { ascending: false });

    if (error) {
      return { data: [], error: error.message };
    }
    const filtered = ((data as GrseiMedia[]) || []).filter(
      (item) =>
        item.category !== SYSTEM_CMS_CATEGORY &&
        item.category !== SYSTEM_NEWSLETTERS_CATEGORY
    );
    return { data: filtered, error: null };
  } catch (err) {
    return {
      data: [],
      error: err instanceof Error ? err.message : 'Unable to connect to media archive.',
    };
  }
}

export async function fetchAllAdminMedia(): Promise<{ data: GrseiMedia[]; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from(MEDIA_TABLE)
      .select('id, title, description, media_type, file_path, youtube_url, category, published, created_at')
      .neq('category', SYSTEM_CMS_CATEGORY)
      .neq('category', SYSTEM_NEWSLETTERS_CATEGORY)
      .order('created_at', { ascending: false });

    if (error) {
      return { data: [], error: error.message };
    }
    const filtered = ((data as GrseiMedia[]) || []).filter(
      (item) =>
        item.category !== SYSTEM_CMS_CATEGORY &&
        item.category !== SYSTEM_NEWSLETTERS_CATEGORY
    );
    return { data: filtered, error: null };
  } catch (err) {
    return {
      data: [],
      error: err instanceof Error ? err.message : 'Failed to load media records.',
    };
  }
}

export async function fetchCmsFromSupabase(): Promise<CmsState | null> {
  try {
    const { data, error } = await supabase
      .from(MEDIA_TABLE)
      .select('id, description, created_at')
      .eq('category', SYSTEM_CMS_CATEGORY)
      .eq('published', true)
      .order('created_at', { ascending: false })
      .limit(1);

    if (error || !data || data.length === 0) return null;
    const raw = data[0]?.description;
    if (!raw || typeof raw !== 'string') return null;

    const parsed = JSON.parse(raw) as CmsState;
    if (parsed && parsed.homepage && Array.isArray(parsed.programmes)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveCmsToSupabase(
  nextState: CmsState
): Promise<{ ok: boolean; error?: string }> {
  try {
    const serialized = JSON.stringify(nextState);
    const { data: existingRows, error: selectErr } = await supabase
      .from(MEDIA_TABLE)
      .select('id')
      .eq('category', SYSTEM_CMS_CATEGORY)
      .order('created_at', { ascending: false })
      .limit(1);

    if (selectErr) {
      return { ok: false, error: selectErr.message };
    }

    if (existingRows && existingRows.length > 0 && existingRows[0]?.id) {
      const { error: updateErr } = await supabase
        .from(MEDIA_TABLE)
        .update({
          title: SYSTEM_CMS_CATEGORY,
          description: serialized,
          published: true,
        })
        .eq('id', existingRows[0].id);

      if (updateErr) {
        return { ok: false, error: updateErr.message };
      }
      return { ok: true };
    }

    const candidateTypes = ['image', 'photo', 'youtube'] as const;
    let lastErrorMsg = 'Unable to save CMS configuration to Supabase.';

    for (const candidateType of candidateTypes) {
      const { error: insertErr } = await supabase.from(MEDIA_TABLE).insert([
        {
          title: SYSTEM_CMS_CATEGORY,
          description: serialized,
          media_type: candidateType,
          file_path: null,
          youtube_url:
            candidateType === 'youtube'
              ? 'https://www.youtube.com/watch?v=grsei-system'
              : null,
          category: SYSTEM_CMS_CATEGORY,
          published: true,
        },
      ]);

      if (!insertErr) {
        return { ok: true };
      }

      lastErrorMsg = insertErr.message;
      if (!insertErr.message.includes('grsei_media_media_type_check')) {
        break;
      }
    }

    return { ok: false, error: lastErrorMsg };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to save CMS configuration to Supabase.',
    };
  }
}

export async function fetchNewsletterCampaignsFromSupabase(): Promise<NewsletterCampaign[]> {
  try {
    const { data, error } = await supabase
      .from(MEDIA_TABLE)
      .select('id, description, created_at')
      .eq('category', SYSTEM_NEWSLETTERS_CATEGORY)
      .order('created_at', { ascending: false })
      .limit(1);

    if (error || !data || data.length === 0) return [];
    const raw = data[0]?.description;
    if (!raw || typeof raw !== 'string') return [];

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as NewsletterCampaign[]) : [];
  } catch {
    return [];
  }
}

export async function saveNewsletterCampaignsToSupabase(
  campaigns: NewsletterCampaign[]
): Promise<{ ok: boolean; error?: string }> {
  try {
    const serialized = JSON.stringify(campaigns);
    const { data: existingRows, error: selectErr } = await supabase
      .from(MEDIA_TABLE)
      .select('id')
      .eq('category', SYSTEM_NEWSLETTERS_CATEGORY)
      .order('created_at', { ascending: false })
      .limit(1);

    if (selectErr) {
      return { ok: false, error: selectErr.message };
    }

    if (existingRows && existingRows.length > 0 && existingRows[0]?.id) {
      const { error: updateErr } = await supabase
        .from(MEDIA_TABLE)
        .update({
          title: SYSTEM_NEWSLETTERS_CATEGORY,
          description: serialized,
          published: false,
        })
        .eq('id', existingRows[0].id);

      if (updateErr) {
        return { ok: false, error: updateErr.message };
      }
      return { ok: true };
    }

    const candidateTypes = ['image', 'photo', 'youtube'] as const;
    let lastErrorMsg = 'Unable to save newsletter archive to Supabase.';

    for (const candidateType of candidateTypes) {
      const { error: insertErr } = await supabase.from(MEDIA_TABLE).insert([
        {
          title: SYSTEM_NEWSLETTERS_CATEGORY,
          description: serialized,
          media_type: candidateType,
          file_path: null,
          youtube_url:
            candidateType === 'youtube'
              ? 'https://www.youtube.com/watch?v=grsei-newsletters'
              : null,
          category: SYSTEM_NEWSLETTERS_CATEGORY,
          published: false,
        },
      ]);

      if (!insertErr) {
        return { ok: true };
      }

      lastErrorMsg = insertErr.message;
      if (!insertErr.message.includes('grsei_media_media_type_check')) {
        break;
      }
    }

    return { ok: false, error: lastErrorMsg };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to save newsletter archive to Supabase.',
    };
  }
}

function inferUploadContentType(file: File): string | undefined {
  if (file.type) return file.type;
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.mp4') || lower.endsWith('.m4v')) return 'video/mp4';
  if (lower.endsWith('.webm')) return 'video/webm';
  if (lower.endsWith('.mov')) return 'video/quicktime';
  if (lower.endsWith('.ogv')) return 'video/ogg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  return undefined;
}

export async function uploadFileToStorage(file: File, categoryFolder: string): Promise<{ filePath: string | null; error: string | null }> {
  const safeFolder = categoryFolder
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'general';
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const objectPath = `${safeFolder}/${Date.now()}-${safeName}`;

  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(objectPath, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: inferUploadContentType(file),
  });

  if (error) {
    return { filePath: null, error: error.message };
  }
  return { filePath: objectPath, error: null };
}
