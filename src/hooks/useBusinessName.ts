import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';

const CACHE_KEY = 'kora.businessName';

/**
 * The signed-in owner's real business name.
 *
 * Read from the local cache first (so the sidebar never flashes an empty
 * label), then refreshed from the `businesses` table. Returns an empty
 * string while unknown — callers must show a neutral label instead of a
 * fabricated one.
 */
export function useBusinessName(): string {
  const { user } = useAuth();
  const [name, setName] = useState(() => localStorage.getItem(CACHE_KEY) ?? '');

  useEffect(() => {
    if (!user) return;
    let active = true;

    supabase
      .from('businesses')
      .select('id, name')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active || error || !data?.name) return;
        localStorage.setItem(CACHE_KEY, data.name);
        setName(data.name);
      });

    return () => {
      active = false;
    };
  }, [user]);

  return name;
}

/** Caches the name right after onboarding or a profile edit. */
export function cacheBusinessName(name: string) {
  const trimmed = name.trim();
  if (trimmed) localStorage.setItem(CACHE_KEY, trimmed);
}

export default useBusinessName;
