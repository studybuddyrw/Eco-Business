import { supabase } from '@/lib/supabase'

export const MAX_LOGO_BYTES = 2 * 1024 * 1024
export const LOGO_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const
export const BUSINESS_LOGO_BUCKET = 'business-logos'

export function validateLogoFile(file: File): string | null {
  if (!LOGO_MIME_TYPES.includes(file.type as (typeof LOGO_MIME_TYPES)[number])) {
    return 'Use a PNG, JPG or WebP image.'
  }
  if (file.size > MAX_LOGO_BYTES) {
    return 'The logo must be smaller than 2 MB.'
  }
  return null
}

function safeExtension(file: File) {
  if (file.type === 'image/png') return 'png'
  if (file.type === 'image/webp') return 'webp'
  return 'jpg'
}

function describeStorageError(message: string) {
  const lower = message.toLowerCase()
  if (lower.includes('bucket not found')) {
    return 'Logo storage is not set up yet. Run the Kora Supabase setup SQL, then try again.'
  }
  if (lower.includes('row-level security') || lower.includes('unauthorized')) {
    return 'You do not have permission to upload this logo. Make sure you are signed in.'
  }
  return message
}

/**
 * Uploads a business logo to the public `business-logos` bucket.
 * Files are namespaced by user id so one account cannot overwrite another
 * account's files, and storage policies enforce the same rule server-side.
 */
export async function uploadBusinessLogo(file: File, userId: string): Promise<string> {
  const validation = validateLogoFile(file)
  if (validation) throw new Error(validation)

  const path = `${userId}/${crypto.randomUUID()}.${safeExtension(file)}`
  const { error } = await supabase.storage.from(BUSINESS_LOGO_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  })

  if (error) throw new Error(describeStorageError(error.message))

  const { data } = supabase.storage.from(BUSINESS_LOGO_BUCKET).getPublicUrl(path)
  if (!data.publicUrl) throw new Error('The logo uploaded but no public URL was returned.')
  return data.publicUrl
}

export async function uploadAvatar(file: File, userId: string): Promise<string> {
  return uploadBusinessLogo(file, userId)
}
