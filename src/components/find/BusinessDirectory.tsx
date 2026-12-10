import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Search,
  SlidersHorizontal,
  Store,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { BUSINESS_TYPE_LABELS, type BusinessType } from '@/types';
import { cn } from '@/lib/utils';

interface DirectoryBusiness {
  id: string;
  name: string;
  type: BusinessType;
  location: string;
  phone: string | null;
  email: string | null;
  website: string | null;
  description: string | null;
  logo_url: string | null;
  created_at: string | null;
}

const TYPE_OPTIONS = Object.entries(BUSINESS_TYPE_LABELS) as [BusinessType, string][];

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

export function BusinessDirectory({ pro = false }: { pro?: boolean }) {
  const { user, displayName } = useAuth();
  const navigate = useNavigate();

  const [businesses, setBusinesses] = useState<DirectoryBusiness[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [setupMissing, setSetupMissing] = useState(false);

  const [search, setSearch] = useState('');
  const [type, setType] = useState<'all' | BusinessType>('all');
  const [location, setLocation] = useState('all');
  const [followingOnly, setFollowingOnly] = useState(false);

  const [following, setFollowing] = useState<Set<string>>(new Set());
  const [followBusy, setFollowBusy] = useState<string | null>(null);
  const [followError, setFollowError] = useState<string | null>(null);

  const loadBusinesses = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setSetupMissing(false);

    try {
      const { data, error } = await supabase
        .from('businesses')
        .select('id, name, type, location, phone, email, website, description, logo_url, created_at')
        .eq('is_published', true)
        .order('created_at', { ascending: false })
        .limit(120);

      if (error) {
        if (isMissingSchema(error.message, error.code)) {
          setSetupMissing(true);
          setBusinesses([]);
          return;
        }
        setLoadError(error.message);
        return;
      }

      setBusinesses((data as DirectoryBusiness[]) ?? []);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'The directory could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBusinesses();
  }, [loadBusinesses]);

  useEffect(() => {
    if (!user || !pro) return;
    let active = true;

    supabase
      .from('business_follows')
      .select('business_id')
      .eq('user_id', user.id)
      .then(({ data, error }) => {
        if (!active || error || !data) return;
        setFollowing(new Set(data.map((row) => row.business_id as string)));
      });

    return () => {
      active = false;
    };
  }, [pro, user]);

  const locations = useMemo(() => {
    const unique = new Set(
      businesses
        .map((business) => business.location?.trim())
        .filter((value): value is string => Boolean(value))
    );
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [businesses]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return businesses.filter((business) => {
      if (type !== 'all' && business.type !== type) return false;
      if (location !== 'all' && business.location !== location) return false;
      if (followingOnly && !following.has(business.id)) return false;
      if (!query) return true;
      return [business.name, business.description, business.location, BUSINESS_TYPE_LABELS[business.type]]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }, [businesses, following, followingOnly, location, search, type]);

  const toggleFollow = async (businessId: string) => {
    if (!user) {
      navigate('/login', { state: { from: pro ? '/find-pro' : '/find' } });
      return;
    }

    setFollowError(null);
    setFollowBusy(businessId);
    const isFollowing = following.has(businessId);

    try {
      if (isFollowing) {
        const { error } = await supabase
          .from('business_follows')
          .delete()
          .eq('user_id', user.id)
          .eq('business_id', businessId);
        if (error) throw error;
        setFollowing((prev) => {
          const next = new Set(prev);
          next.delete(businessId);
          return next;
        });
      } else {
        const { error } = await supabase
          .from('business_follows')
          .insert({ user_id: user.id, business_id: businessId });
        if (error) throw error;
        setFollowing((prev) => new Set(prev).add(businessId));
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not update your network.';
      setFollowError(
        isMissingSchema(message) ? 'The Kora Find Pro network table is not installed yet.' : message
      );
    } finally {
      setFollowBusy(null);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setType('all');
    setLocation('all');
    setFollowingOnly(false);
  };

  const activeFilters = Boolean(search || type !== 'all' || location !== 'all' || followingOnly);

  return (
    <div className="mx-auto w-full max-w-7xl">
      <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-300/80">
            {pro ? 'The business network' : 'Discover Rwanda'}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            {pro ? 'Kora Find Pro' : 'Kora Find'}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/60">
            {pro
              ? 'Follow the businesses you work with. Your network is private to your account, and every profile here is published by a real Kora business.'
              : 'Search published Kora businesses by name, service, category or location. No invented listings — only businesses that have chosen to be discoverable.'}
          </p>
        </div>

        {pro && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70">
              {user ? `Signed in as ${displayName}` : 'Sign in to build your network'}
            </span>
            {user ? (
              <Link
                to="/dashboard"
                className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-navy-950 transition hover:bg-emerald-50"
              >
                Open dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                state={{ from: '/find-pro' }}
                className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-navy-950 transition hover:bg-emerald-50"
              >
                Sign in
              </Link>
            )}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-xl sm:p-5">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_220px_190px_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search businesses, services or places…"
              className="w-full rounded-xl border border-white/10 bg-navy-950/60 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-white/35 focus:border-emerald-400/60 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
              aria-label="Search the business directory"
            />
          </div>

          <div className="relative">
            <SlidersHorizontal className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <select
              value={type}
              onChange={(event) => setType(event.target.value as 'all' | BusinessType)}
              className="w-full appearance-none rounded-xl border border-white/10 bg-navy-950/60 py-2.5 pl-10 pr-8 text-sm text-white focus:border-emerald-400/60 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
              aria-label="Filter by category"
            >
              <option value="all">All categories</option>
              {TYPE_OPTIONS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <select
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-navy-950/60 px-3.5 py-2.5 text-sm text-white focus:border-emerald-400/60 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
            aria-label="Filter by location"
          >
            <option value="all">All locations</option>
            {locations.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            {pro && user && (
              <button
                type="button"
                onClick={() => setFollowingOnly((value) => !value)}
                className={cn(
                  'inline-flex flex-1 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition',
                  followingOnly
                    ? 'border-emerald-400/50 bg-emerald-400/15 text-emerald-200'
                    : 'border-white/10 bg-white/5 text-white/70 hover:bg-white/10'
                )}
                aria-pressed={followingOnly}
              >
                <Users className="h-4 w-4" />
                My network
              </button>
            )}
            {activeFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-xl border border-white/10 px-3 py-2.5 text-sm text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {followError && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-300/30 bg-amber-400/10 px-3 py-2.5 text-sm text-amber-100" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
          <span>{followError}</span>
        </div>
      )}

      <div className="mt-5 flex items-center justify-between text-xs text-white/45">
        <span>
          {loading
            ? 'Loading the directory…'
            : `${filtered.length} ${filtered.length === 1 ? 'business' : 'businesses'} found`}
        </span>
        {!loading && !setupMissing && businesses.length === 0 && (
          <span>New businesses appear here after they publish a profile.</span>
        )}
      </div>

      <div className="mt-4">
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="h-56 animate-pulse rounded-2xl border border-white/5 bg-white/[0.04]" />
            ))}
          </div>
        ) : setupMissing ? (
          <div className="rounded-2xl border border-amber-300/25 bg-amber-400/10 p-6 sm:p-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400/15 text-amber-200">
              <AlertCircle className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-white">The directory needs its database tables</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-amber-100/80">
              The app is connected to Supabase, but the business directory tables have not been applied to this
              project yet. Run <code className="rounded bg-black/30 px-1.5 py-0.5">supabase-schema.sql</code> in the
              Supabase SQL editor once, then reload this page. Nothing is simulated: the list stays empty until real
              businesses publish their profiles.
            </p>
            <button
              type="button"
              onClick={loadBusinesses}
              className="mt-5 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-navy-950 transition hover:bg-amber-50"
            >
              Check again
            </button>
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border border-rose-300/25 bg-rose-500/10 p-6 text-sm text-rose-100" role="alert">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 flex-none" />
              <div>
                <p className="font-semibold">The directory could not be loaded.</p>
                <p className="mt-1 text-rose-100/75">{loadError}</p>
                <button
                  type="button"
                  onClick={loadBusinesses}
                  className="mt-4 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-navy-950"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 text-white/50">
              <Store className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-white">
              {followingOnly ? 'Your network is still quiet' : activeFilters ? 'No businesses match those filters' : 'No businesses have published a profile yet'}
            </h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-white/50">
              {followingOnly
                ? 'Follow a business from the full directory and it will appear here.'
                : activeFilters
                  ? 'Try a broader search, or clear the filters to see every published business.'
                  : 'When a Kora business publishes its profile it appears here automatically. If you own a business, you can publish it from your dashboard settings.'}
            </p>
            {activeFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-navy-950"
              >
                Clear filters
              </button>
            ) : (
              <Link
                to={user ? '/settings' : '/register'}
                className="mt-5 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-navy-950 transition hover:bg-emerald-50"
              >
                {user ? 'Publish your business' : 'Create a business profile'}
              </Link>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((business) => {
              const isFollowing = following.has(business.id);
              const busy = followBusy === business.id;
              return (
                <article
                  key={business.id}
                  className="flex flex-col rounded-2xl border border-white/10 bg-navy-950/55 p-5 backdrop-blur-xl transition hover:border-emerald-300/30 hover:bg-navy-950/75"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 flex-none items-center justify-center overflow-hidden rounded-xl bg-white/10 text-white/60">
                      {business.logo_url ? (
                        <img src={business.logo_url} alt="" className="h-full w-full object-cover" loading="lazy" />
                      ) : (
                        <Store className="h-6 w-6" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-base font-semibold text-white">{business.name}</h3>
                      <p className="mt-0.5 text-xs text-emerald-200/70">
                        {BUSINESS_TYPE_LABELS[business.type] ?? business.type}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-3 min-h-[3.75rem] text-sm leading-5 text-white/55">
                    {business.description?.trim() || 'This business has not added a description yet.'}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/50">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" />
                      {business.location}
                    </span>
                    {business.phone && (
                      <a href={`tel:${business.phone}`} className="inline-flex items-center gap-1.5 hover:text-white">
                        <Phone className="h-3.5 w-3.5" />
                        {business.phone}
                      </a>
                    )}
                    {business.email && (
                      <a href={`mailto:${business.email}`} className="inline-flex items-center gap-1.5 hover:text-white">
                        <Mail className="h-3.5 w-3.5" />
                        Email
                      </a>
                    )}
                    {business.website && (
                      <a
                        href={business.website}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 hover:text-white"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        Website
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  {pro && (
                    <div className="mt-5 border-t border-white/10 pt-4">
                      <button
                        type="button"
                        onClick={() => void toggleFollow(business.id)}
                        disabled={busy}
                        className={cn(
                          'inline-flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition disabled:opacity-60',
                          isFollowing
                            ? 'border border-emerald-400/40 bg-emerald-400/10 text-emerald-200 hover:bg-emerald-400/15'
                            : 'bg-white text-navy-950 hover:bg-emerald-50'
                        )}
                      >
                        {busy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : isFollowing ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <UserPlus className="h-4 w-4" />
                        )}
                        {isFollowing ? 'Following' : user ? 'Follow business' : 'Sign in to follow'}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default BusinessDirectory;
