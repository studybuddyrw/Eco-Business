import { useState, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Users, MousePointer, Clock, TrendingUp, TrendingDown, Minus,
  ChevronDown, MapPin,
  Monitor, Smartphone, Tablet, Search, X, Shield, Info
} from 'lucide-react';
import { formatRelativeTime, formatDateTime } from '@/lib/utils';

type TimeRange = '1min' | '15min' | '1hour' | 'today' | '7days' | '30days' | '1year';

interface TimeRangeOption {
  value: TimeRange;
  label: string;
  granularity: '10s' | '1m' | '1h' | '1d' | '1mo';
}

const TIME_RANGES: TimeRangeOption[] = [
  { value: '1min', label: '1 Minute', granularity: '10s' },
  { value: '15min', label: '15 Minutes', granularity: '10s' },
  { value: '1hour', label: '1 Hour', granularity: '1m' },
  { value: 'today', label: 'Today', granularity: '1h' },
  { value: '7days', label: '7 Days', granularity: '1d' },
  { value: '30days', label: '30 Days', granularity: '1d' },
  { value: '1year', label: '1 Year', granularity: '1mo' },
];

// English labels for raw action types. Kept outside the translated strings so
// a translated label and an untranslated target never merge into one string.
const ACTION_LABELS: Record<string, string> = {
  view: 'Viewed profile',
  click: 'Clicked',
  scroll: 'Scrolled',
  contact: 'Contacted',
  product_view: 'Viewed product',
  follow: 'Followed',
  share: 'Shared',
};

interface KPICardProps {
  label: string;
  value: number;
  change: number | null;
  icon: React.ComponentType<{ className?: string }>;
  format?: (val: number) => string;
}

const KPICard = ({ label, value, change, icon: Icon, format }: KPICardProps) => {
  const { t } = useTranslation();
  const formattedValue = format ? format(value) : value.toLocaleString();
  const isPositive = change !== null && change > 0;
  const isNegative = change !== null && change < 0;

  return (
    <div className="card p-4 sm:p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-navy-500 dark:text-navy-400 font-medium">{label}</p>
          <p className="text-2xl sm:text-3xl font-bold text-navy-900 dark:text-white mt-1">{formattedValue}</p>
          <div className="flex items-center gap-1 mt-2">
            {change !== null ? (
              <>
                {isPositive && <TrendingUp className="w-4 h-4 text-emerald-500" />}
                {isNegative && <TrendingDown className="w-4 h-4 text-rose-500" />}
                {change === 0 && <Minus className="w-4 h-4 text-navy-400" />}
                <span className={`text-sm font-medium ${isPositive ? 'text-emerald-600' : isNegative ? 'text-rose-600' : 'text-navy-400'}`}>
                  {change > 0 ? '+' : ''}{change.toFixed(1)}%
                </span>
                <span className="text-xs text-navy-400">{t('profileInsights.kpi.vsPreviousPeriod')}</span>
              </>
            ) : (
              <span className="text-xs text-navy-400">—</span>
            )}
          </div>
        </div>
        <div className="p-3 bg-brand-100 dark:bg-brand-900/30 rounded-xl text-brand-600 dark:text-brand-400">
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
};

interface VisitorRowProps {
  visitor: {
    sessionId: string;
    viewerUserId?: string;
    visitorName?: string;
    visitorAvatar?: string;
    isAnonymous: boolean;
    firstVisit: string;
    lastVisit: string;
    deviceType: 'mobile' | 'desktop' | 'tablet';
    browserFamily: string;
    country?: string;
    city?: string;
    actions: Array<{
      type: string;
      target?: string;
      path: string;
      timestamp: string;
      dwellMs?: number;
    }>;
    totalTimeSpent: number;
    referrerType: string;
  };
  onClick: () => void;
}

const VisitorRow = ({ visitor, onClick }: VisitorRowProps) => {
  const deviceIcons = {
    mobile: Smartphone,
    desktop: Monitor,
    tablet: Tablet,
  };
  const DeviceIcon = deviceIcons[visitor.deviceType];

  const referrerLabels: Record<string, string> = {
    direct: 'Direct',
    search: 'Kora Find search',
    external: 'External link',
    social: 'Social media',
    qr: 'QR code',
    unknown: 'Unknown',
  };

  return (
    <tr className="border-t border-navy-100 dark:border-navy-700 hover:bg-navy-50 dark:hover:bg-navy-800/50 cursor-pointer" onClick={onClick}>
      <td className="px-4 py-3">
        <div className="flex flex-col">
          <span className="text-sm font-medium text-navy-900 dark:text-white">
            {formatRelativeTime(visitor.lastVisit)}
          </span>
          <span className="text-xs text-navy-400">{formatDateTime(visitor.lastVisit)}</span>
        </div>
      </td>
      <td className="px-4 py-3">
        {visitor.isAnonymous ? (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-navy-200 dark:bg-navy-700 flex items-center justify-center">
              <Users className="w-4 h-4 text-navy-400" />
            </div>
            <span className="text-sm text-navy-500 dark:text-navy-400">{visitor.visitorName || 'Anonymous Visitor'}</span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {visitor.visitorAvatar ? (
              <img src={visitor.visitorAvatar} alt="" className="w-8 h-8 rounded-full" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center">
                <span className="text-sm font-medium text-brand-600 dark:text-brand-400">
                  {visitor.visitorName?.charAt(0).toUpperCase() || 'U'}
                </span>
              </div>
            )}
            <span className="text-sm font-medium text-navy-900 dark:text-white">{visitor.visitorName}</span>
          </div>
        )}
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2 text-sm text-navy-600 dark:text-navy-400">
          <DeviceIcon className="w-4 h-4" />
          <span>{visitor.deviceType} · {visitor.browserFamily}</span>
        </div>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2 text-sm text-navy-600 dark:text-navy-400">
          <MapPin className="w-4 h-4" />
          <span>{visitor.city || visitor.country || 'Unknown'}</span>
        </div>
      </td>
      <td className="px-4 py-3">
        <div className="flex flex-wrap gap-1">
          {visitor.actions.slice(0, 3).map((action, index) => (
            <span key={index} className="badge badge-neutral text-xs">
              {ACTION_LABELS[action.type] || action.type}
              {action.target && `: ${action.target}`}
            </span>
          ))}
          {visitor.actions.length > 3 && (
            <span className="badge badge-neutral text-xs">+{visitor.actions.length - 3} more</span>
          )}
        </div>
      </td>
      <td className="px-4 py-3 text-sm text-navy-600 dark:text-navy-400">
        {(visitor.totalTimeSpent / 1000).toFixed(1)}s
      </td>
      <td className="px-4 py-3 text-sm text-navy-600 dark:text-navy-400">
        {referrerLabels[visitor.referrerType] || visitor.referrerType}
      </td>
    </tr>
  );
};
 
export const ProfileInsightsDashboard = () => {
  const { t, i18n } = useTranslation();
  const [timeRange, setTimeRange] = useState<TimeRange>('7days');
  const [filterAction, setFilterAction] = useState<string>('all');
  const [filterVisitorType, setFilterVisitorType] = useState<'all' | 'signed' | 'anonymous'>('all');
  const [selectedVisitor, setSelectedVisitor] = useState<VisitorRowProps['visitor'] | null>(null);
  const [showJourney, setShowJourney] = useState(false);

  // Until the profile is wired to real analytics, every figure below is
  // sample data. The label is translated when the key exists in the locale.
  const sampleLabel = i18n.exists('hero.sampleData') ? t('hero.sampleData') : 'Sample data';
  const timeRangeLabel = i18n.exists('profileInsights.timeRangesLabel')
    ? t('profileInsights.timeRangesLabel')
    : 'Time range';

  const now = new Date();
  const rangeStart = new Date(now);
  switch (timeRange) {
    case '1min': rangeStart.setMinutes(now.getMinutes() - 1); break;
    case '15min': rangeStart.setMinutes(now.getMinutes() - 15); break;
    case '1hour': rangeStart.setHours(now.getHours() - 1); break;
    case 'today': rangeStart.setHours(0, 0, 0, 0); break;
    case '7days': rangeStart.setDate(now.getDate() - 7); break;
    case '30days': rangeStart.setDate(now.getDate() - 30); break;
    case '1year': rangeStart.setFullYear(now.getFullYear() - 1); break;
  }

  const mockData = useMemo(() => ({
    profileViews: 12450,
    uniqueVisitors: 8230,
    actions: 3120,
    avgTimeOnProfile: 154000,
    viewsChange: 12.3,
    visitorsChange: 8.1,
    actionsChange: 15.2,
    timeSeries: [
      { timestamp: '2024-01-15', views: 1200, uniqueVisitors: 800 },
      { timestamp: '2024-01-16', views: 1900, uniqueVisitors: 1200 },
      { timestamp: '2024-01-17', views: 3000, uniqueVisitors: 1800 },
      { timestamp: '2024-01-18', views: 2500, uniqueVisitors: 1500 },
      { timestamp: '2024-01-19', views: 3200, uniqueVisitors: 2100 },
      { timestamp: '2024-01-20', views: 4100, uniqueVisitors: 2800 },
      { timestamp: '2024-01-21', views: 3800, uniqueVisitors: 2500 },
    ],
    visitorActivities: [
      {
        sessionId: 'sess_1',
        viewerUserId: 'user_123',
        visitorName: 'Jean Baptiste',
        visitorAvatar: undefined,
        isAnonymous: false,
        firstVisit: '2024-01-20T10:30:00Z',
        lastVisit: '2024-01-20T10:35:00Z',
        deviceType: 'mobile' as const,
        browserFamily: 'Chrome',
        country: 'Rwanda',
        city: 'Kigali',
        actions: [
          { type: 'view', path: '/profile/business-123', timestamp: '2024-01-20T10:30:00Z', dwellMs: 45000 },
          { type: 'product_view', target: 'Brake pads', path: '/product/brake-pads', timestamp: '2024-01-20T10:31:00Z', dwellMs: 30000 },
          { type: 'click', target: 'WhatsApp', path: '/profile/business-123', timestamp: '2024-01-20T10:32:00Z' },
          { type: 'click', target: 'Website', path: '/profile/business-123', timestamp: '2024-01-20T10:33:00Z' },
        ],
        totalTimeSpent: 180000,
        referrerType: 'search',
      },
      {
        sessionId: 'sess_2',
        isAnonymous: true,
        firstVisit: '2024-01-20T09:15:00Z',
        lastVisit: '2024-01-20T09:18:00Z',
        deviceType: 'desktop' as const,
        browserFamily: 'Firefox',
        country: 'Rwanda',
        city: 'Kigali',
        actions: [
          { type: 'view', path: '/profile/business-123', timestamp: '2024-01-20T09:15:00Z', dwellMs: 20000 },
          { type: 'scroll', path: '/profile/business-123', timestamp: '2024-01-20T09:16:00Z' },
          { type: 'click', target: 'Phone', path: '/profile/business-123', timestamp: '2024-01-20T09:17:00Z' },
        ],
        totalTimeSpent: 180000,
        referrerType: 'direct',
      },
      {
        sessionId: 'sess_3',
        viewerUserId: 'user_456',
        visitorName: 'Marie Uwimana',
        visitorAvatar: undefined,
        isAnonymous: false,
        firstVisit: '2024-01-20T08:00:00Z',
        lastVisit: '2024-01-20T08:12:00Z',
        deviceType: 'tablet' as const,
        browserFamily: 'Safari',
        country: 'Rwanda',
        city: 'Huye',
        actions: [
          { type: 'view', path: '/profile/business-123', timestamp: '2024-01-20T08:00:00Z', dwellMs: 60000 },
          { type: 'product_view', target: 'Engine oil', path: '/product/engine-oil', timestamp: '2024-01-20T08:02:00Z', dwellMs: 45000 },
          { type: 'product_view', target: 'Air filter', path: '/product/air-filter', timestamp: '2024-01-20T08:05:00Z', dwellMs: 30000 },
          { type: 'follow', path: '/profile/business-123', timestamp: '2024-01-20T08:10:00Z' },
          { type: 'share', path: '/profile/business-123', timestamp: '2024-01-20T08:11:00Z' },
        ],
        totalTimeSpent: 720000,
        referrerType: 'external',
      },
    ],
    topViewed: {
      products: [
        { id: '1', name: 'Brake pads', views: 340 },
        { id: '2', name: 'Engine oil', views: 280 },
        { id: '3', name: 'Air filter', views: 190 },
        { id: '4', name: 'Tires', views: 150 },
        { id: '5', name: 'Battery', views: 120 },
      ],
      sections: [
        { name: 'About', views: 1200 },
        { name: 'Products', views: 3400 },
        { name: 'Contact', views: 890 },
        { name: 'Reviews', views: 560 },
      ],
      links: [
        { url: 'whatsapp://business-123', clicks: 245 },
        { url: 'https://website.com', clicks: 180 },
        { url: 'tel:+250788123456', clicks: 150 },
        { url: 'mailto:contact@business.rw', clicks: 90 },
      ],
    },
  }), []);

  const filteredVisitors = useMemo(() => {
    return mockData.visitorActivities.filter(v => {
      if (filterVisitorType === 'signed' && v.isAnonymous) return false;
      if (filterVisitorType === 'anonymous' && !v.isAnonymous) return false;
      if (filterAction !== 'all') {
        return v.actions.some(a => a.type === filterAction);
      }
      return true;
    });
  }, [filterAction, filterVisitorType, mockData]);

  // The sample dataset fits on a single page — the pager is only rendered
  // when there is more than one page to move between.
  const PAGE_SIZE = 10;
  const totalPages = Math.ceil(filteredVisitors.length / PAGE_SIZE);

  const handleVisitorClick = useCallback((visitor: VisitorRowProps['visitor']) => {
    setSelectedVisitor(visitor);
    setShowJourney(true);
  }, []);

  // Called as a function (not <JourneyModal />) so React keeps a stable tree
  // identity — a component defined here would remount on every parent render.
  const renderJourneyModal = () => {
    if (!selectedVisitor || !showJourney) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
        <div className="bg-white dark:bg-navy-800 rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
          <div className="p-4 border-b border-navy-200 dark:border-navy-700 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-navy-900 dark:text-white">Visitor Journey</h3>
            <button onClick={() => setShowJourney(false)} className="p-2 text-navy-400 hover:text-navy-600 dark:hover:text-navy-300">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-4 overflow-y-auto max-h-[60vh]">
            <div className="mb-4">
              <div className="flex items-center gap-2 mb-2">
                {selectedVisitor.visitorAvatar ? (
                  <img src={selectedVisitor.visitorAvatar} alt="" className="w-10 h-10 rounded-full" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center">
                    <span className="text-lg font-medium text-brand-600 dark:text-brand-400">
                      {selectedVisitor.visitorName?.charAt(0).toUpperCase() || 'U'}
                    </span>
                  </div>
                )}
                <div>
                  <p className="font-medium text-navy-900 dark:text-white">
                    {selectedVisitor.isAnonymous ? t('profileInsights.activityTable.anonymous') : selectedVisitor.visitorName}
                  </p>
                  <p className="text-sm text-navy-500 dark:text-navy-400">
                    {selectedVisitor.deviceType} · {selectedVisitor.browserFamily} · {selectedVisitor.city || selectedVisitor.country || 'Unknown'}
                  </p>
                </div>
              </div>
            </div>
            <div className="space-y-3">
              {selectedVisitor.actions.map((action, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-navy-50 dark:bg-navy-700/50 rounded-xl">
                  <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center flex-shrink-0">
                    <MousePointer className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-navy-900 dark:text-white">
                      <span>{ACTION_LABELS[action.type] || action.type}</span>
                      {action.target && <span className="text-navy-500">: {action.target}</span>}
                    </p>
                    <p className="text-xs text-navy-500 dark:text-navy-400">
                      {formatDateTime(action.timestamp)} · {action.dwellMs ? `${(action.dwellMs / 1000).toFixed(1)}s` : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-900 dark:text-white">{t('profileInsights.title')}</h1>
          <p className="text-navy-500 dark:text-navy-400 mt-1">{t('profileInsights.subtitle')}</p>
        </div>
        <div className="relative">
          <select
            value={timeRange}
            onChange={e => setTimeRange(e.target.value as TimeRange)}
            className="input pr-10 appearance-none bg-white dark:bg-navy-800"
            aria-label={timeRangeLabel}
          >
            {TIME_RANGES.map(range => (
              <option key={range.value} value={range.value}>{t(`profileInsights.timeRanges.${range.value}`)}</option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-navy-400 pointer-events-none w-5 h-5" />
        </div>
      </div>

      <div
        className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-700/60 dark:bg-amber-900/20 dark:text-amber-300"
        role="note"
      >
        <Info className="w-4 h-4 mt-0.5 flex-shrink-0" aria-hidden="true" />
        <p>
          <span className="font-semibold">{sampleLabel}</span>
          {' — these figures are illustrative until your profile is connected.'}
        </p>
      </div>

      <div className="text-sm text-navy-500 dark:text-navy-400">
        {t(`profileInsights.timeRanges.${timeRange}`)} ({sampleLabel}){' · '}
        {formatDateTime(rangeStart)} – {formatDateTime(now)}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <KPICard
          label={t('profileInsights.kpi.profileViews')}
          value={mockData.profileViews}
          change={mockData.viewsChange}
          icon={Users}
        />
        <KPICard
          label={t('profileInsights.kpi.uniqueVisitors')}
          value={mockData.uniqueVisitors}
          change={mockData.visitorsChange}
          icon={Users}
        />
        <KPICard
          label={t('profileInsights.kpi.actions')}
          value={mockData.actions}
          change={mockData.actionsChange}
          icon={MousePointer}
        />
        <KPICard
          label={t('profileInsights.kpi.avgTimeOnProfile')}
          value={mockData.avgTimeOnProfile}
          change={null}
          icon={Clock}
          format={(val) => `${Math.floor(val / 60000)}m ${Math.floor((val % 60000) / 1000)}s`}
        />
      </div>

      <div className="card-elevated overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-navy-200 dark:border-navy-700">
          <h2 className="text-lg font-semibold text-navy-900 dark:text-white">{t('profileInsights.chart.views')}</h2>
        </div>
        <div className="p-4 sm:p-6 h-80">
          <div className="w-full h-full" style={{ width: '100%', height: '100%' }}>
            <svg viewBox="0 0 800 300" className="w-full h-full" preserveAspectRatio="none">
              <defs>
                <linearGradient id="areaViews" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8455f7" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#8455f7" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="areaVisitors" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
                </linearGradient>
              </defs>
              <g>
                {mockData.timeSeries.map((point, i) => {
                  const x = 60 + i * 110;
                  const viewsY = 260 - (point.views / 4100) * 200;
                  const visitorsY = 260 - (point.uniqueVisitors / 2800) * 200;
                  return (
                    <g key={point.timestamp}>
                      {i > 0 && (
                        <>
                          <line x1={60 + (i - 1) * 110} y1={260 - (mockData.timeSeries[i - 1].views / 4100) * 200} x2={x} y2={viewsY} stroke="#8455f7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          <line x1={60 + (i - 1) * 110} y1={260 - (mockData.timeSeries[i - 1].uniqueVisitors / 2800) * 200} x2={x} y2={visitorsY} stroke="#06b6d4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </>
                      )}
                      <circle cx={x} cy={viewsY} r={5} fill="#8455f7" />
                      <circle cx={x} cy={visitorsY} r={5} fill="#06b6d4" />
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>
          <div className="flex items-center justify-center gap-6 mt-4 text-sm text-navy-500 dark:text-navy-400">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-brand-500" /> {t('profileInsights.chart.views')}</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-cyan-500" /> {t('profileInsights.chart.uniqueVisitors')}</span>
          </div>
        </div>
      </div>

      <div className="card-elevated">
        <div className="p-4 sm:p-6 border-b border-navy-200 dark:border-navy-700 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h2 className="text-lg font-semibold text-navy-900 dark:text-white">{t('profileInsights.activityTable.title')}</h2>
          <div className="flex flex-wrap gap-2">
            <select
              value={filterAction}
              onChange={e => setFilterAction(e.target.value)}
              className="input py-2 px-3 text-sm min-w-[150px]"
              aria-label={t('profileInsights.activityTable.filterActions')}
            >
              <option value="all">{t('profileInsights.activityTable.filterActions')}</option>
              <option value="view">{ACTION_LABELS.view}</option>
              <option value="product_view">{ACTION_LABELS.product_view}</option>
              <option value="click">{ACTION_LABELS.click}</option>
              <option value="follow">{ACTION_LABELS.follow}</option>
              <option value="share">{ACTION_LABELS.share}</option>
            </select>
            <select
              value={filterVisitorType}
              onChange={e => setFilterVisitorType(e.target.value as 'all' | 'signed' | 'anonymous')}
              className="input py-2 px-3 text-sm min-w-[150px]"
              aria-label={t('profileInsights.activityTable.filterVisitorType')}
            >
              <option value="all">{t('profileInsights.activityTable.filterVisitorType')}</option>
              <option value="signed">{t('profileInsights.activityTable.signedIn')}</option>
              <option value="anonymous">{t('profileInsights.activityTable.anonymous')}</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full" role="table">
            <thead>
              <tr className="border-b border-navy-200 dark:border-navy-700 bg-navy-50 dark:bg-navy-800/50">
                <th className="px-4 py-3 text-left text-xs font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wider">{t('profileInsights.activityTable.time')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wider">{t('profileInsights.activityTable.visitor')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wider">{t('profileInsights.activityTable.device')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wider">{t('profileInsights.activityTable.location')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wider">{t('profileInsights.activityTable.actions')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wider">{t('profileInsights.activityTable.timeSpent')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wider">{t('profileInsights.activityTable.referrer')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredVisitors.length > 0 ? (
                filteredVisitors.map(visitor => (
                  <VisitorRow key={visitor.sessionId} visitor={visitor} onClick={() => handleVisitorClick(visitor)} />
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <Search className="w-12 h-12 text-navy-300 dark:text-navy-600" />
                      <p className="text-navy-500 dark:text-navy-400">{t('profileInsights.activityTable.noVisits')}</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-navy-200 dark:border-navy-700 flex items-center justify-between">
          <p className="text-sm text-navy-500 dark:text-navy-400">
            Showing {filteredVisitors.length} of {mockData.visitorActivities.length} visitors
          </p>
          {totalPages > 1 && (
            <div className="flex gap-2">
              <button className="btn-ghost text-sm" disabled>Previous</button>
              <button className="btn-ghost text-sm" disabled>Next</button>
            </div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-4 gap-4">
        <div className="lg:col-span-3 card-elevated p-4 sm:p-6">
          <h3 className="text-lg font-semibold text-navy-900 dark:text-white mb-4">{t('profileInsights.topViewed.title')}</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <h4 className="text-sm font-medium text-navy-700 dark:text-navy-300 mb-2">{t('profileInsights.topViewed.products')}</h4>
              <div className="space-y-2">
                {mockData.topViewed.products.map(product => (
                  <div key={product.id} className="flex items-center justify-between p-2 bg-navy-50 dark:bg-navy-700/50 rounded-lg">
                    <span className="text-sm font-medium text-navy-900 dark:text-white">{product.name}</span>
                    <span className="text-sm text-navy-500 dark:text-navy-400">{product.views} views</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-sm font-medium text-navy-700 dark:text-navy-300 mb-2">{t('profileInsights.topViewed.sections')}</h4>
              <div className="space-y-2">
                {mockData.topViewed.sections.map((section, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-navy-50 dark:bg-navy-700/50 rounded-lg">
                    <span className="text-sm font-medium text-navy-900 dark:text-white">{section.name}</span>
                    <span className="text-sm text-navy-500 dark:text-navy-400">{section.views} views</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-sm font-medium text-navy-700 dark:text-navy-300 mb-2">{t('profileInsights.topViewed.links')}</h4>
              <div className="space-y-2">
                {mockData.topViewed.links.map((link, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-navy-50 dark:bg-navy-700/50 rounded-lg">
                    <span className="text-sm font-medium text-navy-900 dark:text-white truncate max-w-[150px]">{link.url}</span>
                    <span className="text-sm text-navy-500 dark:text-navy-400">{link.clicks} clicks</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="card-elevated p-4 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="w-5 h-5 text-brand-500" />
            <h3 className="text-lg font-semibold text-navy-900 dark:text-white">Privacy</h3>
          </div>
          <p className="text-sm text-navy-600 dark:text-navy-400 mb-4">{t('profileInsights.privacyNotice')}</p>
          <button
            className="btn-outline w-full justify-start"
            disabled
            title="Not available yet"
          >
            {t('profileInsights.stopTracking')}
          </button>
          <p className="text-xs text-navy-400 dark:text-navy-500 mt-2">Not available yet</p>
        </div>
      </div>

      {renderJourneyModal()}
    </div>
  );
};

export default ProfileInsightsDashboard;