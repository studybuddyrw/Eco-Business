import { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useApp } from '@/context/AppContext';
import { supabase } from '@/lib/supabase';
import type { BusinessType, Language, PlanType, ThemeMode, WorkspaceMode } from '@/types';

/**
 * Rehydrates the workspace from Supabase after a sign-in or a page reload.
 *
 * Local storage alone is not enough: signing in on a new device must still
 * find the business the account owns, its plan and the saved preferences.
 */
export function WorkspaceBootstrap() {
  const { user, profile } = useAuth();
  const { setBusinessType, setPlan, setLanguage, setTheme, setWorkspaceMode } = useApp();

  useEffect(() => {
    if (!user) return;
    let active = true;

    supabase
      .from('businesses')
      .select('id, type, plan, name')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active || error || !data) return;
        localStorage.setItem('kora.activeBusinessId', data.id);
        if (data.name) localStorage.setItem('kora.businessName', data.name);
        setBusinessType(data.type as BusinessType);
        setPlan(data.plan as PlanType);
      });

    return () => {
      active = false;
    };
  }, [setBusinessType, setPlan, user]);

  useEffect(() => {
    if (!profile) return;
    if (profile.workspace_mode) {
      setWorkspaceMode(profile.workspace_mode as WorkspaceMode);
      localStorage.setItem('workspaceMode', profile.workspace_mode);
    }
    if (profile.language) {
      setLanguage(profile.language as Language);
      localStorage.setItem('language', profile.language);
    }
    if (profile.theme) {
      setTheme(profile.theme as ThemeMode);
      localStorage.setItem('theme', profile.theme);
    }
  }, [profile, setLanguage, setTheme, setWorkspaceMode]);

  return null;
}

export default WorkspaceBootstrap;
