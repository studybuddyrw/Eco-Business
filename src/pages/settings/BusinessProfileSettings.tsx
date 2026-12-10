import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Save,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { uploadBusinessLogo } from '@/lib/storage';
import { cacheBusinessName } from '@/hooks/useBusinessName';
import { BusinessLogoPicker } from '@/components/business/BusinessLogoPicker';
import { LocationManager } from '@/components/find/map/LocationManager';
import { RWANDA_DISTRICT_GROUPS } from '@/lib/map/rwanda';
import { BUSINESS_TYPE_LABELS, type BusinessType } from '@/types';

interface EditableBusiness {
  id: string;
  name: string;
  type: BusinessType;
  location: string;
  district: string | null;
  sector: string | null;
  latitude: number | null;
  longitude: number | null;
  opening_hours: string | null;
  phone: string;
  email: string | null;
  website: string | null;
  description: string | null;
  logo_url: string | null;
  model: string;
  is_published: boolean;
}

const MODEL_OPTIONS = [
  { value: 'products', label: 'Selling products' },
  { value: 'services', label: 'Offering services' },
  { value: 'both', label: 'Products & services' },
  { value: 'restaurant', label: 'Restaurant / food' },
  { value: 'retail', label: 'Retail shop' },
  { value: 'garage', label: 'Garage' },
  { value: 'salon', label: 'Salon / beauty' },
  { value: 'school', label: 'School / education' },
  { value: 'transport', label: 'Transport / logistics' },
  { value: 'other', label: 'Other' },
];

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

export function BusinessProfileSettings() {
  const { user, refreshProfile } = useAuth();
  const [business, setBusiness] = useState<EditableBusiness | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [setupMissing, setSetupMissing] = useState(false);

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoRemoved, setLogoRemoved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(null);
    setSetupMissing(false);

    const cachedId = localStorage.getItem('kora.activeBusinessId');
    let query = supabase
      .from('businesses')
      .select(
        'id, name, type, location, district, sector, latitude, longitude, opening_hours, phone, email, website, description, logo_url, model, is_published'
      )
      .limit(1);

    query = cachedId ? query.eq('id', cachedId) : query.eq('owner_id', user.id);

    const { data, error } = await query.maybeSingle();

    if (error) {
      if (isMissingSchema(error.message, error.code)) {
        setSetupMissing(true);
      } else if (error.message.toLowerCase().includes('column')) {
        // The tables exist but the map columns from supabase-schema.sql are
        // missing — the same honest setup message, not a crash.
        setSetupMissing(true);
      } else {
        setLoadError(error.message);
      }
      setLoading(false);
      return;
    }

    if (!data && cachedId) {
      // The cached id may belong to another account or a deleted business.
      localStorage.removeItem('kora.activeBusinessId');
      setLoading(false);
      return load();
    }

    if (data) {
      localStorage.setItem('kora.activeBusinessId', data.id);
    }

    setBusiness((data as EditableBusiness) ?? null);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const update = <K extends keyof EditableBusiness>(key: K, value: EditableBusiness[K]) => {
    setBusiness((prev) => (prev ? { ...prev, [key]: value } : prev));
    setSaved(false);
    setSaveError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!business || !user) return;

    if (!business.name.trim() || !business.location.trim() || !business.phone.trim()) {
      setSaveError('Business name, location and phone number are required.');
      return;
    }

    setSaving(true);
    setSaveError(null);
    setSaved(false);

    try {
      let logoUrl = logoRemoved ? null : business.logo_url;
      if (logoFile) {
        logoUrl = await uploadBusinessLogo(logoFile, user.id);
      }

      const { error } = await supabase
        .from('businesses')
        .update({
          name: business.name.trim(),
          type: business.type,
          location: business.location.trim(),
          district: business.district?.trim() || null,
          sector: business.sector?.trim() || null,
          latitude: business.latitude,
          longitude: business.longitude,
          opening_hours: business.opening_hours?.trim() || null,
          phone: business.phone.trim(),
          email: business.email?.trim() || null,
          website: business.website?.trim() || null,
          description: business.description?.trim() || null,
          logo_url: logoUrl,
          model: business.model,
          is_published: business.is_published,
        })
        .eq('id', business.id);

      if (error) {
        throw new Error(
          isMissingSchema(error.message, error.code)
            ? 'The Kora database tables are not set up yet. Run the setup SQL, then try again.'
            : error.message
        );
      }

      setBusiness((prev) => (prev ? { ...prev, logo_url: logoUrl } : prev));
      setLogoFile(null);
      setLogoRemoved(false);
      setSaved(true);
      cacheBusinessName(business.name);
      await refreshProfile();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not save the business profile.');
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="card p-6 text-sm text-navy-600 dark:text-navy-400">
        Sign in to manage your business profile.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="card flex items-center justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
        <span className="ml-3 text-sm text-navy-500 dark:text-navy-400">Loading your business…</span>
      </div>
    );
  }

  if (setupMissing) {
    return (
      <div className="card p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 flex-none text-amber-500" />
          <div>
            <h3 className="font-semibold text-navy-900 dark:text-white">Database setup required</h3>
            <p className="mt-1 text-sm leading-6 text-navy-600 dark:text-navy-400">
              Business profiles are stored in Supabase. Run <code className="rounded bg-navy-100 px-1.5 py-0.5 dark:bg-navy-700">supabase-schema.sql</code>{' '}
              in the Supabase SQL editor, then reload this page.
            </p>
            <button type="button" onClick={() => void load()} className="btn-outline mt-4">
              Check again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="card p-6">
        <div className="flex items-start gap-3 text-rose-600 dark:text-rose-400" role="alert">
          <AlertCircle className="mt-0.5 h-5 w-5 flex-none" />
          <div>
            <p className="font-semibold">Could not load your business profile.</p>
            <p className="mt-1 text-sm">{loadError}</p>
            <button type="button" onClick={() => void load()} className="btn-outline mt-4">
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!business) {
    return (
      <div className="card p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-600 dark:bg-brand-900/30 dark:text-brand-400">
          <Building2 className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-lg font-semibold text-navy-900 dark:text-white">No business profile yet</h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-navy-500 dark:text-navy-400">
          Create a business profile to manage your details, upload a logo and publish your business on Kora Find.
        </p>
        <Link to="/onboarding" className="btn-primary mt-5">
          Create business profile
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="card p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-navy-900 dark:text-white">Business profile</h3>
            <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">
              These details appear on Kora Find when your business is published.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {business.is_published && (
              <Link
                to="/find"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
              >
                View Kora Find
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            )}
            <span
              className={`badge ${
                business.is_published ? 'badge-success' : 'badge-neutral'
              }`}
            >
              {business.is_published ? 'Published' : 'Private'}
            </span>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="business-name">
                Business name
              </label>
              <input
                id="business-name"
                className="input"
                value={business.name}
                onChange={(event) => update('name', event.target.value)}
                required
              />
            </div>

            <div>
              <label className="label" htmlFor="business-type">
                Business type
              </label>
              <select
                id="business-type"
                className="input"
                value={business.type}
                onChange={(event) => update('type', event.target.value as BusinessType)}
              >
                {(Object.entries(BUSINESS_TYPE_LABELS) as [BusinessType, string][]).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label" htmlFor="business-model">
                Business model
              </label>
              <select
                id="business-model"
                className="input"
                value={business.model}
                onChange={(event) => update('model', event.target.value)}
              >
                {MODEL_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label" htmlFor="business-location">
                Location
              </label>
              <input
                id="business-location"
                className="input"
                value={business.location}
                onChange={(event) => update('location', event.target.value)}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="business-district">
                  District
                </label>
                <select
                  id="business-district"
                  className="input"
                  value={business.district ?? ''}
                  onChange={(event) => update('district', event.target.value || null)}
                >
                  <option value="">Not set</option>
                  {RWANDA_DISTRICT_GROUPS.map((group) => (
                    <optgroup key={group.province} label={group.province}>
                      {group.districts.map((district) => (
                        <option key={district} value={district}>
                          {district}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="business-sector">
                  Sector
                </label>
                <input
                  id="business-sector"
                  className="input"
                  value={business.sector ?? ''}
                  onChange={(event) => update('sector', event.target.value || null)}
                  placeholder="e.g. Nyarugenge"
                />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="business-hours">
                Opening hours <span className="text-text-muted">(optional)</span>
              </label>
              <input
                id="business-hours"
                className="input"
                value={business.opening_hours ?? ''}
                onChange={(event) => update('opening_hours', event.target.value || null)}
                placeholder="e.g. Mon–Sat 08:00–19:00"
              />
              <p className="mt-1.5 text-xs text-text-muted">
                Hours appear on Kora Find only after Kora verifies your listing.
              </p>
            </div>

            <div className="rounded-2xl border border-border-subtle bg-surface-soft p-4">
              <LocationManager
                latitude={business.latitude}
                longitude={business.longitude}
                onSave={(value) =>
                  setBusiness((current) => (current ? { ...current, ...value } : current))
                }
                onClear={() =>
                  setBusiness((current) =>
                    current ? { ...current, latitude: null, longitude: null } : current
                  )
                }
              />
            </div>

            <div>
              <label className="label" htmlFor="business-phone">
                Phone number
              </label>
              <input
                id="business-phone"
                className="input"
                type="tel"
                value={business.phone}
                onChange={(event) => update('phone', event.target.value)}
                required
              />
            </div>

            <div>
              <label className="label" htmlFor="business-email">
                Email
              </label>
              <input
                id="business-email"
                className="input"
                type="email"
                value={business.email ?? ''}
                onChange={(event) => update('email', event.target.value)}
              />
            </div>

            <div>
              <label className="label" htmlFor="business-website">
                Website
              </label>
              <input
                id="business-website"
                className="input"
                type="url"
                placeholder="https://"
                value={business.website ?? ''}
                onChange={(event) => update('website', event.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="label" htmlFor="business-description">
                Description
              </label>
              <textarea
                id="business-description"
                className="input min-h-[110px] resize-y"
                placeholder="What do you sell, and who do you serve?"
                maxLength={600}
                value={business.description ?? ''}
                onChange={(event) => update('description', event.target.value)}
              />
              <p className="mt-1 text-xs text-navy-400">{(business.description ?? '').length}/600 characters</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <span className="label">Business logo</span>
              <BusinessLogoPicker
                file={logoFile}
                existingUrl={logoRemoved ? null : business.logo_url}
                onChange={(file) => {
                  setLogoFile(file);
                  setLogoRemoved(false);
                  setSaved(false);
                }}
                onRemoveExisting={() => setLogoRemoved(true)}
                disabled={saving}
                compact
              />
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-navy-200 bg-navy-50/60 p-4 dark:border-navy-700 dark:bg-navy-800/60">
              <input
                type="checkbox"
                checked={business.is_published}
                onChange={(event) => update('is_published', event.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-navy-300 text-brand-600 focus:ring-brand-500"
              />
              <span className="text-sm">
                <span className="block font-medium text-navy-900 dark:text-white">Publish on Kora Find</span>
                <span className="mt-0.5 block text-xs leading-5 text-navy-500 dark:text-navy-400">
                  Your name, type, location and contact details become visible in the public directory.
                </span>
              </span>
            </label>
          </div>
        </div>
      </div>

      {saveError && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
          <span>{saveError}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-navy-400">
          {saved ? 'All changes saved.' : 'Changes only affect your own business.'}
        </p>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <CheckCircle2 className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          {saving ? 'Saving…' : saved ? 'Saved' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}

export default BusinessProfileSettings;
