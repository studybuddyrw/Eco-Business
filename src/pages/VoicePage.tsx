import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eraser,
  Loader2,
  Mic,
  Pencil,
  RotateCcw,
  Save,
  Square,
  Store,
} from 'lucide-react';
import { AiBlob, type AiBlobState } from '@/components/voice/AiBlob';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import {
  EMPTY_PARSED_PRODUCT,
  parseProductVoice,
  type ParsedProductVoice,
  type VoiceField,
} from '@/lib/voice/parseProductVoice';
import { cn } from '@/lib/utils';

const LANGUAGES = [
  { value: 'en-US', label: 'English (en-US)' },
  { value: 'fr-FR', label: 'French (fr-FR)' },
  { value: 'rw-RW', label: 'Kinyarwanda (rw-RW)' },
];

const REQUIRED_FIELDS: { key: keyof ParsedProductVoice; label: string; placeholder: string; numeric?: boolean }[] = [
  { key: 'name', label: 'Product name', placeholder: 'Water' },
  { key: 'quantity', label: 'Quantity', placeholder: '20', numeric: true },
  { key: 'unit', label: 'Unit', placeholder: 'Bottles' },
  { key: 'sellingPrice', label: 'Selling price (RWF)', placeholder: '500', numeric: true },
];

const OPTIONAL_FIELDS: { key: keyof ParsedProductVoice; label: string; placeholder: string; numeric?: boolean }[] = [
  { key: 'barcode', label: 'Barcode', placeholder: '123456789' },
  { key: 'supplier', label: 'Supplier', placeholder: 'Kigali Construction' },
  { key: 'costPrice', label: 'Cost price', placeholder: '300', numeric: true },
  { key: 'category', label: 'Category', placeholder: 'Drinks' },
  { key: 'brand', label: 'Brand', placeholder: 'CleanCo' },
  { key: 'description', label: 'Description', placeholder: 'What the customer should know' },
];

type BusinessState = 'loading' | 'ready' | 'none' | 'setup-missing';

function isMissingSchema(message: string, code?: string) {
  const lower = message.toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    lower.includes('does not exist') ||
    lower.includes('schema cache') ||
    lower.includes('could not find the table')
  );
}

export function VoicePage() {
  const { user } = useAuth();

  const [lang, setLang] = useState('en-US');
  const [transcript, setTranscript] = useState('');
  const [fields, setFields] = useState<ParsedProductVoice>(EMPTY_PARSED_PRODUCT);
  const [manualMode, setManualMode] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'thinking' | 'speaking'>('idle');

  const [business, setBusiness] = useState<{ id: string; name: string } | null>(null);
  const [businessState, setBusinessState] = useState<BusinessState>('loading');
  const [recent, setRecent] = useState<
    { id: string; name: string; selling_price: number; unit: string | null; current_stock: number }[]
  >([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const transcriptRef = useRef('');
  const phaseTimers = useRef<number[]>([]);

  const applyTranscript = useCallback((next: string) => {
    transcriptRef.current = next;
    setTranscript(next);
    setFields(parseProductVoice(next));
  }, []);

  const handleFinal = useCallback(
    (text: string) => {
      const next = transcriptRef.current ? `${transcriptRef.current} ${text}`.trim() : text;
      transcriptRef.current = next;
      setTranscript(next);
      setFields(parseProductVoice(next));

      // Orb: thinking while the transcript is read, speaking while confirming.
      phaseTimers.current.forEach((timer) => window.clearTimeout(timer));
      phaseTimers.current = [];
      setPhase('thinking');
      phaseTimers.current.push(window.setTimeout(() => setPhase('speaking'), 650));
      phaseTimers.current.push(window.setTimeout(() => setPhase('idle'), 1400));
    },
    []
  );

  const { supported, status, failure, interim, start, stop, reset, isListening } =
    useSpeechRecognition({ lang, onFinal: handleFinal });

  useEffect(() => {
    return () => {
      phaseTimers.current.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  // ---------------------------------------------------------------- business
  const loadBusiness = useCallback(async () => {
    if (!user) return;
    setBusinessState('loading');
    const cachedId = localStorage.getItem('kora.activeBusinessId');
    let query = supabase.from('businesses').select('id, name').limit(1);
    query = cachedId ? query.eq('id', cachedId) : query.eq('owner_id', user.id);

    const { data, error } = await query.maybeSingle();
    if (error) {
      if (isMissingSchema(error.message, error.code)) setBusinessState('setup-missing');
      else setBusinessState('none');
      return;
    }
    if (!data && cachedId) {
      localStorage.removeItem('kora.activeBusinessId');
      return loadBusiness();
    }
    if (!data) {
      setBusinessState('none');
      return;
    }
    localStorage.setItem('kora.activeBusinessId', data.id);
    setBusiness(data as { id: string; name: string });
    setBusinessState('ready');
  }, [user]);

  const loadRecent = useCallback(async (businessId: string) => {
    const { data, error } = await supabase
      .from('products')
      .select('id, name, selling_price, unit, current_stock')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false })
      .limit(6);
    if (!error && data) setRecent(data);
  }, []);

  useEffect(() => {
    void loadBusiness();
  }, [loadBusiness]);

  useEffect(() => {
    if (business) void loadRecent(business.id);
  }, [business, loadRecent]);

  // ----------------------------------------------------------------- fields
  const missing = useMemo<VoiceField[]>(() => {
    const list: VoiceField[] = [];
    if (!fields.name.trim()) list.push('name');
    if (!Number(fields.quantity)) list.push('quantity');
    if (!fields.unit.trim()) list.push('unit');
    if (!Number(fields.sellingPrice)) list.push('sellingPrice');
    return list;
  }, [fields]);

  // Human-readable names for the missing fields (never show raw field keys).
  const missingLabels = useMemo(
    () => missing.map((key) => REQUIRED_FIELDS.find((f) => f.key === key)?.label ?? key),
    [missing]
  );

  const setField = (key: keyof ParsedProductVoice, value: string) => {
    setFields((prev) => ({ ...prev, [key]: value }));
    setSaveError(null);
    setSavedMessage(null);
  };

  const clearAll = () => {
    applyTranscript('');
    reset();
    setSaveError(null);
    setSavedMessage(null);
  };

  const retry = () => {
    applyTranscript('');
    reset();
    if (supported) start();
  };

  const orbState: AiBlobState = isListening
    ? 'listening'
    : phase === 'thinking'
      ? 'thinking'
      : phase === 'speaking'
        ? 'speaking'
        : 'idle';

  // ------------------------------------------------------------------- save
  const handleSave = async () => {
    setSaveError(null);
    setSavedMessage(null);

    if (!business) {
      setSaveError('Set up your business first — Kora Voice saves the product to your own business.');
      return;
    }
    if (missing.length) {
      setSaveError(`Still needed: ${missingLabels.join(', ')}. Say it again or type it in.`);
      return;
    }

    setSaving(true);
    const payload: Record<string, unknown> = {
      business_id: business.id,
      name: fields.name.trim(),
      selling_price: Number(fields.sellingPrice),
      cost_price: fields.costPrice ? Number(fields.costPrice) : null,
      category: fields.category.trim() || null,
      brand: fields.brand.trim() || null,
      supplier_name: fields.supplier.trim() || null,
      unit: fields.unit.trim() || 'pcs',
      barcode: fields.barcode.trim() || null,
      description: fields.description.trim() || null,
      current_stock: Number(fields.quantity) || 0,
      stock_managed: true,
      is_service: false,
    };

    let { error } = await supabase.from('products').insert(payload);

    // An older database may not have the brand / supplier_name columns yet:
    // save the rest instead of failing the whole entry.
    if (error && error.code === 'PGRST203') {
      delete payload.brand;
      delete payload.supplier_name;
      ({ error } = await supabase.from('products').insert(payload));
    }

    setSaving(false);

    if (error) {
      if (isMissingSchema(error.message, error.code)) {
        setBusinessState('setup-missing');
        setSaveError('The product table has not been created yet. Run supabase-schema.sql once, then reload.');
      } else {
        setSaveError(error.message);
      }
      return;
    }

    setSavedMessage(`“${fields.name.trim()}” saved to ${business.name}.`);
    setPhase('speaking');
    phaseTimers.current.push(window.setTimeout(() => setPhase('idle'), 1200));
    applyTranscript('');
    if (business) void loadRecent(business.id);
  };

  const statusText = isListening
    ? 'Listening… speak now'
    : phase === 'thinking'
      ? 'Reading your entry…'
      : phase === 'speaking'
        ? 'Ready to save'
        : transcript
          ? 'Check the details below'
          : 'Tap the microphone and say your product';

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark">
      <header className="border-b border-navy-200 dark:border-navy-700 bg-white/80 dark:bg-navy-900/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-navy-200 text-navy-500 transition hover:bg-navy-50 dark:border-navy-700 dark:text-navy-300 dark:hover:bg-navy-800"
              aria-label="Back to dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-bold text-navy-900 dark:text-white">Kora Voice</h1>
              <p className="text-xs text-navy-500 dark:text-navy-400">Smart Entry — say it, check it, save it</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="voice-language" className="sr-only">
              Speech language
            </label>
            <select
              id="voice-language"
              value={lang}
              onChange={(event) => setLang(event.target.value)}
              className="input w-auto text-sm"
            >
              {LANGUAGES.map((language) => (
                <option key={language.value} value={language.value}>
                  {language.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 py-8">
        {businessState === 'setup-missing' && (
          <div className="mb-6 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
            <span>
              The product tables are not in this Supabase project yet. Run <code className="font-medium">supabase-schema.sql</code> once in the SQL editor, then reload this page.
            </span>
          </div>
        )}

        {businessState === 'none' && (
          <div className="mb-6 flex items-start gap-2 rounded-xl border border-navy-200 bg-white px-4 py-3 text-sm text-navy-600 dark:border-navy-700 dark:bg-navy-900 dark:text-navy-300" role="status">
            <Store className="mt-0.5 h-4 w-4 flex-none" />
            <span>
              Kora Voice saves to your business.{' '}
              <Link to="/onboarding" className="font-semibold text-brand-600 underline-offset-2 hover:underline dark:text-brand-400">
                Set up your business
              </Link>{' '}
              first.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
          {/* ---------------------------------------------------- orb + mic */}
          <section className="card flex flex-col items-center gap-5 p-6 text-center">
            <AiBlob state={orbState} size={210} />

            <div>
              <p className="text-sm font-semibold text-navy-900 dark:text-white" role="status" aria-live="polite">
                {statusText}
              </p>
              <p className="mt-1 text-xs text-navy-500 dark:text-navy-400">
                {LANGUAGES.find((language) => language.value === lang)?.label}
              </p>
            </div>

            {supported ? (
              <div className="flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={() => (isListening ? stop() : start())}
                  disabled={businessState === 'setup-missing'}
                  className={cn(
                    'inline-flex h-20 w-20 items-center justify-center rounded-full text-white shadow-elevated transition disabled:cursor-not-allowed disabled:opacity-60',
                    isListening
                      ? 'bg-rose-500 hover:bg-rose-600'
                      : 'bg-brand-500 hover:bg-brand-600'
                  )}
                  aria-label={isListening ? 'Stop recording' : 'Start recording'}
                >
                  {isListening ? <Square className="h-7 w-7" /> : <Mic className="h-8 w-8" />}
                </button>
                <div className="flex flex-wrap justify-center gap-2">
                  <button type="button" onClick={isListening ? stop : start} className="btn-outline text-sm">
                    {isListening ? 'Stop' : 'Start recording'}
                  </button>
                  <button type="button" onClick={retry} className="btn-outline text-sm">
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                    Retry
                  </button>
                  <button type="button" onClick={clearAll} className="btn-outline text-sm">
                    <Eraser className="mr-1.5 h-3.5 w-3.5" />
                    Clear
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                <p className="font-semibold">Speech recognition is not available in this browser</p>
                <p className="mt-1">
                  Kora Voice does not fake it. Chrome and Edge support it; Firefox and Safari only partly. Type your
                  entry in the box on the right — everything else works the same.
                </p>
              </div>
            )}

            {failure && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-left text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200" role="alert">
                <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
                <span>{failure.message}</span>
              </div>
            )}

            <p className="text-xs leading-5 text-navy-400 dark:text-navy-500">
              Support differs per browser and language. If a language is not supported, recognition says so and you can
              type the entry instead.
            </p>
          </section>

          {/* ------------------------------------------- transcript + fields */}
          <section className="space-y-6">
            <div className="card p-6">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-navy-900 dark:text-white">What I heard</h2>
                <button
                  type="button"
                  onClick={() => setManualMode((value) => !value)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {manualMode ? 'Hide editor' : 'Edit manually'}
                </button>
              </div>

              <div className="min-h-[76px] rounded-xl border border-navy-200 bg-navy-50/60 px-4 py-3 text-sm text-navy-700 dark:border-navy-700 dark:bg-navy-800/60 dark:text-navy-200">
                {transcript ? (
                  <p>{transcript}</p>
                ) : (
                  <p className="text-navy-400 dark:text-navy-500">
                    Nothing yet. Try “Add 20 bottles of water at 500 francs each.”
                  </p>
                )}
                {interim && <p className="mt-1 text-navy-400 dark:text-navy-500">{interim}…</p>}
              </div>

              {manualMode && (
                <div className="mt-3">
                  <label htmlFor="voice-transcript" className="label">
                    Edit the text — the fields below re-read it
                  </label>
                  <textarea
                    id="voice-transcript"
                    value={transcript}
                    onChange={(event) => applyTranscript(event.target.value)}
                    rows={3}
                    className="input h-auto py-2.5"
                    placeholder="Add 15 bags of cement at 12,000 francs each, supplier Kigali Construction."
                  />
                </div>
              )}
            </div>

            <div className="card p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-navy-900 dark:text-white">Product details</h2>
                {fields.notes[0] && (
                  <span className="text-xs text-navy-500 dark:text-navy-400">{fields.notes[0]}</span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {REQUIRED_FIELDS.map((field) => (
                  <div key={field.key}>
                    <label htmlFor={`voice-${field.key}`} className="label">
                      {field.label} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id={`voice-${field.key}`}
                      type={field.numeric ? 'number' : 'text'}
                      inputMode={field.numeric ? 'decimal' : undefined}
                      value={String(fields[field.key] ?? '')}
                      onChange={(event) => setField(field.key, event.target.value)}
                      placeholder={field.placeholder}
                      className="input"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {OPTIONAL_FIELDS.map((field) => (
                  <div key={field.key} className={field.key === 'description' ? 'sm:col-span-2' : ''}>
                    <label htmlFor={`voice-${field.key}`} className="label">
                      {field.label}
                    </label>
                    <input
                      id={`voice-${field.key}`}
                      type={field.numeric ? 'number' : 'text'}
                      inputMode={field.numeric ? 'decimal' : undefined}
                      value={String(fields[field.key] ?? '')}
                      onChange={(event) => setField(field.key, event.target.value)}
                      placeholder={field.placeholder}
                      className="input"
                    />
                  </div>
                ))}
              </div>

              {saveError && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200" role="alert">
                  <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
                  <span>{saveError}</span>
                </div>
              )}

              {savedMessage && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200" role="status">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none" />
                  <span>{savedMessage}</span>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || businessState !== 'ready'}
                  className="inline-flex items-center gap-2 rounded-xl bg-navy-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-brand-500 dark:hover:bg-brand-600"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {saving ? 'Saving…' : 'Confirm and save'}
                </button>
                <span className="text-xs text-navy-400 dark:text-navy-500">
                  {missing.length
                    ? `Required still missing: ${missingLabels.join(', ')}`
                    : 'All required details are present.'}
                </span>
              </div>
            </div>

            <div className="card p-6">
              <h2 className="mb-4 text-base font-semibold text-navy-900 dark:text-white">Recently added</h2>
              {businessState !== 'ready' ? (
                <p className="text-sm text-navy-500 dark:text-navy-400">Set up your business to see its products.</p>
              ) : recent.length === 0 ? (
                <p className="text-sm text-navy-500 dark:text-navy-400">
                  No products yet. Your first voice entry will appear here.
                </p>
              ) : (
                <ul className="divide-y divide-navy-100 dark:divide-navy-800">
                  {recent.map((product) => (
                    <li key={product.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-navy-900 dark:text-white">{product.name}</p>
                        <p className="text-xs text-navy-500 dark:text-navy-400">
                          {product.current_stock} {product.unit ?? 'pcs'} in stock
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-brand-600 dark:text-brand-400">
                        {Number(product.selling_price).toLocaleString()} RWF
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default VoicePage;
