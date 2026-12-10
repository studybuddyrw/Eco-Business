import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, Globe, LogOut, Settings, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

export function AccountMenu() {
  const { user, displayName, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  if (!user) return null;

  const initials =
    [profile?.first_name, profile?.last_name]
      .filter(Boolean)
      .map((part) => part!.charAt(0).toUpperCase())
      .join('') ||
    user.email?.charAt(0).toUpperCase() ||
    'K';

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
    setOpen(false);
    navigate('/login', { replace: true });
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-xl px-1.5 py-1.5 text-sm transition hover:bg-navy-100 dark:hover:bg-navy-800"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
          {profile?.avatar_url ? (
            <img src={profile.avatar_url} alt="" className="h-full w-full rounded-full object-cover" />
          ) : (
            initials
          )}
        </span>
        <span className="hidden max-w-[140px] truncate font-medium text-navy-800 dark:text-navy-100 md:block">
          {displayName}
        </span>
        <ChevronDown className="hidden h-4 w-4 text-navy-400 md:block" />
      </button>

      {open && (
        <div
          className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-navy-200 bg-white shadow-elevated dark:border-navy-700 dark:bg-navy-800"
          role="menu"
        >
          <div className="border-b border-navy-100 px-4 py-3 dark:border-navy-700">
            <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">{displayName}</p>
            <p className="mt-0.5 truncate text-xs text-navy-500 dark:text-navy-400">{user.email}</p>
          </div>
          <div className="p-1.5">
            <Link
              to="/dashboard"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-navy-700 transition hover:bg-navy-100 dark:text-navy-200 dark:hover:bg-navy-700"
              role="menuitem"
            >
              <User className="h-4 w-4" />
              Dashboard
            </Link>
            <Link
              to="/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-navy-700 transition hover:bg-navy-100 dark:text-navy-200 dark:hover:bg-navy-700"
              role="menuitem"
            >
              <Settings className="h-4 w-4" />
              Settings
            </Link>
            <Link
              to="/find-pro"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-navy-700 transition hover:bg-navy-100 dark:text-navy-200 dark:hover:bg-navy-700"
              role="menuitem"
            >
              <Globe className="h-4 w-4" />
              Kora Find Pro
            </Link>
          </div>
          <div className="border-t border-navy-100 p-1.5 dark:border-navy-700">
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              className={cn(
                'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-60 dark:text-rose-400 dark:hover:bg-rose-900/20'
              )}
              role="menuitem"
            >
              <LogOut className="h-4 w-4" />
              {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default AccountMenu;
