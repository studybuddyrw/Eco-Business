import { Suspense, lazy, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Zap, Database, Globe, Users, Settings, TrendingUp, Shield, Smartphone } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';

const MicroSlats = lazy(() => import('@/components/backgrounds/MicroSlats').then(module => ({ default: module.MicroSlats })));

interface EcosystemProduct {
  name: string;
  status: string;
  icon: React.ComponentType<{ className?: string }>;
  to?: string;
}

const ecosystemProducts: EcosystemProduct[] = [
  { name: 'Kora Find', status: 'Live', icon: Globe },
  { name: 'Kora Management', status: 'Live', icon: Database },
  { name: 'Kora Voice', status: 'Live', icon: Smartphone, to: '/voice' },
  { name: 'Kora Rise', status: 'Coming Soon', icon: TrendingUp },
  { name: 'Website Studio', status: 'Coming Soon', icon: Settings },
  { name: 'Kora Find Pro', status: 'Live', icon: Users },
  { name: 'Voice Commerce', status: 'Coming Soon', icon: Zap },
  { name: 'Supplier Marketplace', status: 'Coming Soon', icon: Shield },
];

interface StatCardProps {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  trend?: string;
}

const StatCard = ({ label, value, icon: Icon, trend }: StatCardProps) => (
  <div className="card p-4 sm:p-6">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-navy-500 dark:text-navy-400 font-medium">{label}</p>
        <p className="text-2xl sm:text-3xl font-bold text-navy-900 dark:text-white mt-1">{value}</p>
        {trend && <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">{trend}</p>}
      </div>
      <div className="p-3 bg-brand-100 dark:bg-brand-900/30 rounded-xl text-brand-600 dark:text-brand-400">
        <Icon className="w-6 h-6" />
      </div>
    </div>
  </div>
);

const ProductCard = ({ name, status, icon: Icon, to }: EcosystemProduct) => {
  const body = (
    <>
      <div className="p-2 bg-brand-100 dark:bg-brand-900/30 rounded-lg text-brand-600 dark:text-brand-400">
        <Icon className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-navy-900 dark:text-white truncate">{name}</p>
        <span className={`text-xs px-2 py-0.5 rounded-full ${
          status === 'Live' 
            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
            : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
        }`}>
          {status}
        </span>
      </div>
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        className="card p-4 flex items-center gap-3 hover:shadow-elevated transition-shadow duration-300"
      >
        {body}
      </Link>
    );
  }

  return <div className="card p-4 flex items-center gap-3">{body}</div>;
};

const PreviewChart = () => {
  const data = useMemo(() => [
    { name: 'Jan', views: 1200, visitors: 800 },
    { name: 'Feb', views: 1900, visitors: 1200 },
    { name: 'Mar', views: 3000, visitors: 1800 },
    { name: 'Apr', views: 2500, visitors: 1500 },
    { name: 'May', views: 3200, visitors: 2100 },
    { name: 'Jun', views: 4100, visitors: 2800 },
  ], []);

  return (
    <div className="card p-4 sm:p-6 h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-navy-700 dark:text-navy-300">Profile Engagement Preview</h3>
        <span className="badge badge-info text-xs">Preview</span>
      </div>
      <div className="h-48 sm:h-56" style={{ width: '100%' }}>
        <svg viewBox="0 0 400 200" className="w-full h-full" preserveAspectRatio="none">
          <defs>
            <linearGradient id="viewsGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8455f7" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#8455f7" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="visitorsGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M20,180 L20,20 L380,20 L380,180 Z"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="1"
            strokeDasharray="4,4"
          />
          <path
            d="M20,140 Q80,100 140,90 T260,70 T380,50"
            fill="url(#viewsGradient)"
            stroke="#8455f7"
            strokeWidth="2"
          />
          <path
            d="M20,160 Q80,130 140,120 T260,100 T380,80"
            fill="url(#visitorsGradient)"
            stroke="#06b6d4"
            strokeWidth="2"
          />
          {data.map((point, i) => (
            <g key={point.name}>
              <circle cx={40 + i * 72} cy={140 - (point.views / 4100) * 120} r={4} fill="#8455f7" />
              <circle cx={40 + i * 72} cy={160 - (point.visitors / 2800) * 140} r={4} fill="#06b6d4" />
              <text x={40 + i * 72} y={190} textAnchor="middle" fontSize="10" fill="#64748b">{point.name}</text>
            </g>
          ))}
        </svg>
      </div>
      <div className="flex items-center gap-4 mt-4 text-xs text-navy-500 dark:text-navy-400">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-brand-500" /> Views</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-cyan-500" /> Visitors</span>
      </div>
    </div>
  );
};

const PreviewRingChart = () => {
  return (
    <div className="card p-4 sm:p-6 h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-navy-700 dark:text-navy-300">Conversion Funnel Preview</h3>
        <span className="badge badge-info text-xs">Preview</span>
      </div>
      <div className="flex items-center justify-center h-48 sm:h-56 relative">
        <svg viewBox="0 0 200 200" className="w-48 h-48 sm:w-56 sm:h-56">
          <circle cx="100" cy="100" r="80" fill="none" stroke="#e2e8f0" strokeWidth="16" />
          <circle 
            cx="100" cy="100" r="80" 
            fill="none" 
            stroke="#8455f7" 
            strokeWidth="16" 
            strokeDasharray="502.65"
            strokeDashoffset="100"
            strokeLinecap="round"
            transform="rotate(-90 100 100)"
            style={{ filter: 'drop-shadow(0 0 8px rgba(132, 85, 247, 0.5))' }}
          />
          <circle 
            cx="100" cy="100" r="60" 
            fill="none" 
            stroke="#06b6d4" 
            strokeWidth="12" 
            strokeDasharray="376.99"
            strokeDashoffset="150"
            strokeLinecap="round"
            transform="rotate(-90 100 100)"
          />
          <circle 
            cx="100" cy="100" r="40" 
            fill="none" 
            stroke="#10b981" 
            strokeWidth="10" 
            strokeDasharray="251.33"
            strokeDashoffset="50"
            strokeLinecap="round"
            transform="rotate(-90 100 100)"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <p className="text-2xl sm:text-3xl font-bold text-navy-900 dark:text-white">72%</p>
            <p className="text-xs text-navy-500 dark:text-navy-400">Conversion</p>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center gap-6 mt-4 text-xs text-navy-500 dark:text-navy-400">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-brand-500" /> Discovery</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-cyan-500" /> Engagement</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Conversion</span>
      </div>
    </div>
  );
};

export const Hero = () => {
  const { t } = useTranslation();
  const { resolvedTheme } = useApp();
  const { session } = useAuth();

  const isDark = resolvedTheme === 'dark';

  const heroBgColor = isDark ? '#0f172a' : '#1e293b';
  const heroAccentColor = '#8455f7';

  return (
    <section className="relative min-h-[100svh] w-full overflow-hidden flex items-center">
      <div 
        className="absolute inset-0"
        style={{ backgroundColor: heroBgColor }}
        aria-hidden="true"
      />
      <Suspense fallback={
        <div className="absolute inset-0" style={{ backgroundColor: heroBgColor }} aria-hidden="true" />
      }>
        <MicroSlats
          preset="swell"
          color={heroAccentColor}
          glintColor="#ffffff"
          backgroundColor="transparent"
          slatWidth={10}
          slatHeight={25}
          gap={3}
          roundness={0.75}
          interactive
          cursorStrength={1}
          cursorSize={40}
          swirl={0}
          trail={1.4}
          lean={0}
          intro
          introDuration={1.5}
          className="absolute inset-0"
          style={{ width: '100%', height: '100%' }}
        />
      </Suspense>
      <div 
        className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-900/50 to-transparent dark:from-navy-950/95 dark:via-navy-900/60"
        aria-hidden="true"
      />
      <div className="relative z-10 w-full px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-start">
            <div className="animate-slide-up">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/10 text-brand-400 dark:text-brand-300 text-xs font-medium mb-6">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse" />
                {t('hero.ecosystemPreview')}
              </span>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6 text-balance">
                {t('hero.headline')}
              </h1>
              <p className="text-lg sm:text-xl text-navy-200 dark:text-navy-300 mb-8 max-w-xl leading-relaxed">
                {t('hero.subtitle')}
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link to="/register" className="btn-primary group w-full sm:w-auto">
                  {t('hero.primaryCTA')}
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
                <Link to="/find" className="btn-outline border-navy-600 text-navy-200 hover:bg-navy-800/50 dark:border-navy-400 dark:text-navy-300 w-full sm:w-auto">
                  {t('hero.secondaryCTA')}
                </Link>
              </div>
              <p className="mt-5 text-sm text-navy-300 dark:text-navy-400">
                {session ? (
                  <Link to="/dashboard" className="font-medium text-white underline-offset-4 hover:underline">
                    Open your workspace →
                  </Link>
                ) : (
                  <>
                    Already have an account?{' '}
                    <Link to="/login" className="font-medium text-white underline-offset-4 hover:underline">
                      Sign in
                    </Link>
                  </>
                )}
              </p>
            </div>

            <div className="hidden lg:block animate-stagger-1">
              <div className="space-y-4">
                <div className="card-elevated p-4 sm:p-6 animate-stagger-2">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-medium text-navy-700 dark:text-navy-300">{t('hero.ecosystemPreview')}</h3>
                  </div>
                  <div className="space-y-2">
                    {ecosystemProducts.map((product) => (
                      <ProductCard
                        key={product.name}
                        name={product.name}
                        status={product.status}
                        icon={product.icon}
                      />
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 animate-stagger-3">
                  <PreviewChart />
                  <PreviewRingChart />
                </div>

                <div className="card p-4 sm:p-6 animate-stagger-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-medium text-navy-700 dark:text-navy-300">Key Metrics Preview</h3>
                    <span className="badge badge-info text-xs">{t('hero.sampleData')}</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <StatCard
                      label="Profile Views"
                      value="12.4K"
                      icon={TrendingUp}
                      trend="+12% vs last month"
                    />
                    <StatCard
                      label="Unique Visitors"
                      value="8.2K"
                      icon={Users}
                      trend="+8% vs last month"
                    />
                    <StatCard
                      label="Actions Taken"
                      value="3.1K"
                      icon={Zap}
                      trend="+15% vs last month"
                    />
                    <StatCard
                      label="Avg. Time"
                      value="2m 34s"
                      icon={Smartphone}
                      trend="+5% vs last month"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:hidden animate-stagger-2 space-y-4">
              <div className="card-elevated p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-medium text-navy-700 dark:text-navy-300">{t('hero.ecosystemPreview')}</h3>
                </div>
                <div className="space-y-2">
                  {ecosystemProducts.map((product) => (
                    <ProductCard
                      key={product.name}
                      name={product.name}
                      status={product.status}
                      icon={product.icon}
                    />
                  ))}
                </div>
              </div>
              
              <div className="overflow-x-auto scrollbar-hide pb-4 -mx-4 px-4 snap-x flex gap-4">
                <PreviewChart />
                <PreviewRingChart />
              </div>

              <div className="card p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-medium text-navy-700 dark:text-navy-300">Key Metrics Preview</h3>
                  <span className="badge badge-info text-xs">{t('hero.sampleData')}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <StatCard
                    label="Profile Views"
                    value="12.4K"
                    icon={TrendingUp}
                    trend="+12%"
                  />
                  <StatCard
                    label="Unique Visitors"
                    value="8.2K"
                    icon={Users}
                    trend="+8%"
                  />
                  <StatCard
                    label="Actions Taken"
                    value="3.1K"
                    icon={Zap}
                    trend="+15%"
                  />
                  <StatCard
                    label="Avg. Time"
                    value="2m 34s"
                    icon={Smartphone}
                    trend="+5%"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;