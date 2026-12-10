import type { ComponentType, ReactNode } from 'react';
import {
  BadgeCheck,
  Bookmark,
  BookmarkCheck,
  Clock,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  MapPinned,
  MessageCircle,
  Navigation,
  Phone,
  Store,
  X,
} from 'lucide-react';

import FadeContent from '@/components/reactbits/FadeContent';
import { buildDirectionsUrl } from '@/lib/map/config';
import { hasPreciseLocation, type MapBusiness } from '@/lib/map/types';
import { cn } from '@/lib/utils';
import { BUSINESS_TYPE_LABELS, type BusinessType } from '@/types';

export interface BusinessDetailPanelProps {
  business: MapBusiness;
  saved: boolean;
  onToggleSave: (id: string) => void;
  onClose: () => void;
  /** Fly the map to this business ("View on map"). */
  onCenterOnMap: () => void;
  className?: string;
}

const BUTTON_CLASS =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white/85 transition hover:bg-white/10 focus:ring-2 focus:ring-emerald-400/40 disabled:cursor-not-allowed disabled:opacity-40';

const SOURCE_LINES: Record<MapBusiness['listing_source'], string> = {
  kora_owner: 'Kora business — manages its own Kora account',
  community: 'Community listing — added by a Kora member',
  partner: 'Partner listing — added by a Kora partner',
};

type Coords = { latitude: number; longitude: number };

/**
 * Typed view over the vendored JS FadeContent: its untyped props infer some
 * callbacks as required, so we state the small contract this panel uses.
 */
interface FadeContentProps {
  children?: ReactNode;
  trigger?: 'mount' | 'scroll';
  effect?: string;
  duration?: number;
  className?: string;
}

const TypedFadeContent = FadeContent as unknown as ComponentType<FadeContentProps>;

/** Narrow the nullable coordinates without pretending they exist. */
function getCoords(business: MapBusiness): Coords | null {
  if (!hasPreciseLocation(business)) return null;
  if (typeof business.latitude !== 'number' || typeof business.longitude !== 'number') return null;
  return { latitude: business.latitude, longitude: business.longitude };
}

function unverifiedLabel(status: MapBusiness['verification_status']): string {
  if (status === 'pending') return 'Verification pending';
  if (status === 'rejected') return 'Not verified';
  return 'Unverified';
}

/** Best-effort hostname for display; falls back to the raw stored value. */
function websiteLabel(website: string): string {
  try {
    return new URL(website).hostname.replace(/^www\./, '') || website;
  } catch {
    return website;
  }
}

function DetailLogo({ src, name }: { src: string | null; name: string }) {
  if (src) {
    return (
      <img
        src={src}
        alt=""
        className="h-11 w-11 shrink-0 rounded-xl border border-white/10 object-cover"
      />
    );
  }
  return (
    <span
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/45"
      role="img"
      aria-label={`${name} logo`}
    >
      <Store className="h-5 w-5" />
    </span>
  );
}

function InfoRow({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 text-sm text-white/70">
      <span className="mt-0.5 shrink-0 text-white/35" aria-hidden="true">
        {icon}
      </span>
      <span className="min-w-0 break-words">{children}</span>
    </li>
  );
}

export function BusinessDetailPanel(props: BusinessDetailPanelProps): JSX.Element {
  const { business, saved, onToggleSave, onClose, onCenterOnMap, className } = props;

  const coords = getCoords(business);
  const precise = coords !== null;
  const categoryLabel = BUSINESS_TYPE_LABELS[business.type as BusinessType] ?? business.type;

  const address = [business.location, business.sector, business.district]
    .map((part) => (part ?? '').trim())
    .filter((part) => part.length > 0)
    .join(', ');

  const contactHref = business.phone
    ? `tel:${business.phone}`
    : business.email
      ? `mailto:${business.email}`
      : null;
  const contactIcon = business.phone ? Phone : MessageCircle;

  return (
    <TypedFadeContent trigger="mount" effect="fade" duration={0.35}>
      <div
        className={cn(
          'relative max-h-full overflow-y-auto rounded-2xl border border-white/10 bg-[#0a0f14]/95 p-5 shadow-2xl backdrop-blur-xl',
          className
        )}
      >
        {/* Header */}
        <div className="flex items-start gap-3 pr-9">
          <DetailLogo src={business.logo_url} name={business.name} />
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold leading-tight text-white">{business.name}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {business.verification_status === 'verified' ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  Verified
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-white/45">
                  {unverifiedLabel(business.verification_status)}
                </span>
              )}
              <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-white/60">
                {categoryLabel}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          aria-label="Close details"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-lg p-1.5 text-white/45 transition hover:bg-white/10 hover:text-white focus:ring-2 focus:ring-emerald-400/40"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Listing source */}
        <p className="mt-3 text-xs text-white/40">{SOURCE_LINES[business.listing_source]}</p>

        {/* Description */}
        {business.description && (
          <p className="mt-3 text-sm leading-6 text-white/60">{business.description}</p>
        )}

        {/* Info rows */}
        <ul className="mt-4 space-y-2.5">
          {address && <InfoRow icon={<MapPin className="h-4 w-4" />}>{address}</InfoRow>}

          {business.phone && (
            <InfoRow icon={<Phone className="h-4 w-4" />}>
              <a
                href={`tel:${business.phone}`}
                className="text-white/80 underline-offset-2 transition hover:text-emerald-300 hover:underline"
              >
                {business.phone}
              </a>
            </InfoRow>
          )}

          {business.website && (
            <InfoRow icon={<Globe className="h-4 w-4" />}>
              <a
                href={business.website}
                target="_blank"
                rel="noreferrer"
                className="text-white/80 underline-offset-2 transition hover:text-emerald-300 hover:underline"
              >
                {websiteLabel(business.website)}
              </a>
            </InfoRow>
          )}

          {business.opening_hours && business.verification_status === 'verified' && (
            <InfoRow icon={<Clock className="h-4 w-4" />}>{business.opening_hours}</InfoRow>
          )}

          {business.email && (
            <InfoRow icon={<Mail className="h-4 w-4" />}>
              <a
                href={`mailto:${business.email}`}
                className="text-white/80 underline-offset-2 transition hover:text-emerald-300 hover:underline"
              >
                {business.email}
              </a>
            </InfoRow>
          )}
        </ul>

        {/* Location line */}
        <p className="mt-4 text-xs text-white/40">
          {coords
            ? `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`
            : 'Location not confirmed yet'}
        </p>

        {/* Actions */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onCenterOnMap}
            disabled={!precise}
            title={precise ? undefined : 'No exact location yet'}
            className={cn(
              BUTTON_CLASS,
              'border-transparent bg-emerald-500/90 font-semibold text-[#04210f] hover:bg-emerald-400'
            )}
          >
            <MapPinned className="h-4 w-4" />
            View on map
          </button>

          <button
            type="button"
            disabled={!precise}
            title={precise ? undefined : 'No exact location yet'}
            onClick={() => {
              if (!coords) return;
              window.open(
                buildDirectionsUrl(coords.latitude, coords.longitude),
                '_blank',
                'noopener,noreferrer'
              );
            }}
            className={BUTTON_CLASS}
          >
            <Navigation className="h-4 w-4" />
            Directions
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(business.id)}
            aria-pressed={saved}
            className={cn(BUTTON_CLASS, saved && 'border-emerald-400/40 text-emerald-300')}
          >
            {saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
            {saved ? 'Saved' : 'Save'}
          </button>

          {business.website ? (
            <a
              href={business.website}
              target="_blank"
              rel="noreferrer"
              className={BUTTON_CLASS}
            >
              <ExternalLink className="h-4 w-4" />
              Website
            </a>
          ) : (
            <button type="button" disabled title="No website listed" className={BUTTON_CLASS}>
              <ExternalLink className="h-4 w-4" />
              Website
            </button>
          )}

          {contactHref ? (
            <a href={contactHref} className={BUTTON_CLASS}>
              {contactIcon === Phone ? (
                <Phone className="h-4 w-4" />
              ) : (
                <MessageCircle className="h-4 w-4" />
              )}
              Contact
            </a>
          ) : (
            <button type="button" disabled title="No contact details listed" className={BUTTON_CLASS}>
              <MessageCircle className="h-4 w-4" />
              Contact
            </button>
          )}
        </div>

        {/* Footer note */}
        <p className="mt-4 text-xs leading-5 text-white/35">
          Listing details come from the business owner. Kora verifies businesses separately.
        </p>
      </div>
    </TypedFadeContent>
  );
}

export default BusinessDetailPanel;
