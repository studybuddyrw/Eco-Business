import { useEffect, useRef, useState, type DragEvent } from 'react'
import { ImagePlus, Loader2, Trash2, Upload } from 'lucide-react'
import { validateLogoFile } from '@/lib/storage'
import { cn } from '@/lib/utils'

interface BusinessLogoPickerProps {
  file: File | null
  existingUrl?: string | null
  onChange: (file: File | null) => void
  onRemoveExisting?: () => void
  disabled?: boolean
  compact?: boolean
}

export function BusinessLogoPicker({
  file,
  existingUrl,
  onChange,
  onRemoveExisting,
  disabled = false,
  compact = false,
}: BusinessLogoPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    if (!file) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const accept = (incoming: File | null) => {
    setError(null)
    if (!incoming) {
      onChange(null)
      return
    }
    const validation = validateLogoFile(incoming)
    if (validation) {
      setError(validation)
      return
    }
    onChange(incoming)
  }

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    if (disabled) return
    const dropped = event.dataTransfer.files?.[0] ?? null
    accept(dropped)
  }

  const shown = preview || existingUrl

  return (
    <div>
      <div
        onDragOver={(event) => {
          event.preventDefault()
          if (!disabled) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          'relative flex items-center gap-4 rounded-2xl border-2 border-dashed p-4 transition-colors',
          compact ? 'flex-row' : 'flex-col text-center sm:flex-row sm:text-left',
          dragging
            ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20'
            : 'border-navy-200 bg-white dark:border-navy-700 dark:bg-navy-800/60',
          disabled && 'opacity-60'
        )}
      >
        <div
          className={cn(
            'relative flex flex-none items-center justify-center overflow-hidden rounded-xl bg-navy-100 text-navy-400 dark:bg-navy-700',
            compact ? 'h-16 w-16' : 'h-20 w-20'
          )}
        >
          {shown ? (
            <img src={shown} alt="Business logo preview" className="h-full w-full object-cover" />
          ) : (
            <ImagePlus className={compact ? 'h-6 w-6' : 'h-8 w-8'} />
          )}
        </div>

        <div className={cn('min-w-0 flex-1', !compact && 'text-center sm:text-left')}>
          <p className="text-sm font-medium text-navy-900 dark:text-white">
            {shown ? 'Replace this logo' : 'Add your business logo'}
          </p>
          <p className="mt-1 text-xs text-navy-500 dark:text-navy-400">
            Drag and drop, or browse. PNG, JPG or WebP · max 2 MB.
          </p>
          <div className={cn('mt-3 flex flex-wrap items-center gap-2', !compact && 'justify-center sm:justify-start')}>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
              className="btn-outline px-3 py-1.5 text-xs"
            >
              <Upload className="h-3.5 w-3.5" />
              Browse files
            </button>
            {(file || existingUrl) && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  onChange(null)
                  setError(null)
                  onRemoveExisting?.()
                  if (inputRef.current) inputRef.current.value = ''
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-900/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            )}
          </div>
          {file && (
            <p className="mt-2 truncate text-[11px] text-navy-400">
              {file.name} · {(file.size / 1024).toFixed(0)} KB
            </p>
          )}
          {error && (
            <p className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
              {error}
            </p>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          disabled={disabled}
          onChange={(event) => accept(event.target.files?.[0] ?? null)}
        />
      </div>
    </div>
  )
}

export default BusinessLogoPicker
