import { Hero } from '@/components/dashboard/Hero';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CheckCircle, Shield, Users, Globe, Zap, Database, Smartphone, Settings, TrendingUp, Layers } from 'lucide-react';
import { cn } from '@/lib/utils';

const features = [
  {
    icon: Globe,
    title: 'Discover Customers',
    description: 'Get found by customers searching for your products and services on Kora Find.',
  },
  {
    icon: Database,
    title: 'Manage Operations',
    description: 'Track sales, inventory, expenses, and customers in one simple dashboard.',
  },
  {
    icon: Smartphone,
    title: 'Voice-Powered',
    description: 'Record transactions in English, French, or Kinyarwanda using just your voice.',
  },
  {
    icon: TrendingUp,
    title: 'Grow Your Business',
    description: 'Build a digital presence, access supplier networks, and unlock growth tools.',
  },
  {
    icon: Shield,
    title: 'Secure & Private',
    description: 'Your business data is isolated per account with row-level security policies in Supabase.',
  },
  {
    icon: Layers,
    title: 'Simple or Professional',
    description: 'Choose plain-language Simple mode, or Professional mode when you need the full operations toolkit.',
  },
];

const stats = [
  { value: '3', label: 'Languages Supported' },
  { value: '2', label: 'Workspace Modes' },
  { value: '1', label: 'Unified Business System' },
  { value: '24/7', label: 'Private Data Access' },
];

export const HomePage = () => {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark">
      <Hero />
      
      <section id="features" className="py-16 sm:py-24 bg-white dark:bg-navy-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-navy-900 dark:text-white mb-4">
              Everything you need to run and grow your business
            </h2>
            <p className="text-lg text-navy-600 dark:text-navy-400">
              Kora Business combines discovery, management, and growth tools in one platform designed for Rwanda.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <div
                key={feature.title}
                className="card p-6 hover:shadow-elevated transition-shadow duration-300"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="p-3 bg-brand-100 dark:bg-brand-900/30 rounded-xl w-fit text-brand-600 dark:text-brand-400 mb-4">
                  <feature.icon className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-semibold text-navy-900 dark:text-white mb-2">{feature.title}</h3>
                <p className="text-navy-600 dark:text-navy-400">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="stats" className="py-16 sm:py-24 bg-navy-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={stat.label} className="text-center" style={{ animationDelay: `${index * 100}ms` }}>
                <div className="text-4xl sm:text-5xl font-bold text-white mb-2">{stat.value}</div>
                <div className="text-navy-300">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="ecosystem" className="py-16 sm:py-24 bg-background-light dark:bg-background-dark">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-navy-900 dark:text-white mb-4">
              The Kora Business Ecosystem
            </h2>
            <p className="text-lg text-navy-600 dark:text-navy-400">
              Interconnected products that work together to help your business thrive.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { name: 'Kora Find', description: 'Business discovery platform', status: 'Live', icon: Globe },
              { name: 'Kora Management', description: 'Complete business operations', status: 'Live', icon: Database },
              { name: 'Kora Voice', description: 'Voice-powered business entry', status: 'Live', icon: Smartphone },
              { name: 'Kora Rise', description: 'Digital growth platform', status: 'Coming Soon', icon: TrendingUp },
              { name: 'Website Studio', description: 'Build your business website', status: 'Coming Soon', icon: Settings },
              { name: 'Kora Find Pro', description: 'Business social network', status: 'Live', icon: Users },
              { name: 'Voice Commerce', description: 'Voice ordering for customers', status: 'Coming Soon', icon: Zap },
              { name: 'Supplier Marketplace', description: 'Discover and compare suppliers', status: 'Coming Soon', icon: Shield },
            ].map((product, index) => (
              <div
                key={product.name}
                className="card-elevated p-6"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="p-3 bg-brand-100 dark:bg-brand-900/30 rounded-xl w-fit text-brand-600 dark:text-brand-400 mb-4">
                  <product.icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-navy-900 dark:text-white mb-1">{product.name}</h3>
                <p className="text-sm text-navy-500 dark:text-navy-400 mb-3">{product.description}</p>
                <span className={cn(
                  'text-xs px-2 py-1 rounded-full',
                  product.status === 'Live'
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                    : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                )}>
                  {product.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="cta" className="py-16 sm:py-24 bg-brand-600">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Ready to grow your business?
          </h2>
          <p className="text-lg text-brand-100 mb-8 max-w-2xl mx-auto">
            Join businesses in Rwanda using Kora Business to discover customers, manage operations, and grow.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register" className="btn bg-white text-brand-600 hover:bg-brand-50 px-8 py-3 text-lg">
              Get Started Free
              <ArrowRight className="w-5 h-5" />
            </Link>
            <Link to="/find" className="btn border-2 border-white text-white hover:bg-white/10 px-8 py-3 text-lg">
              Explore Kora Find
            </Link>
          </div>
        </div>
      </section>

      <footer className="bg-navy-950 text-navy-300 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div>
              <h3 className="font-semibold text-white mb-4">Products</h3>
              <ul className="space-y-2 text-sm">
                <li><Link to="/find" className="hover:text-brand-400">Kora Find</Link></li>
                <li><Link to="/dashboard" className="hover:text-brand-400">Kora Management</Link></li>
                <li><Link to="/voice" className="hover:text-brand-400">Kora Voice</Link></li>
                <li className="flex items-center gap-2 text-navy-500">
                  Kora Rise
                  <span className="text-[10px] font-medium uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
                    Coming soon
                  </span>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-white mb-4">Company</h3>
              <ul className="space-y-2 text-sm">
                <li><Link to="/faq" className="hover:text-brand-400">About</Link></li>
                <li><Link to="/help" className="hover:text-brand-400">Contact</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-white mb-4">Legal</h3>
              <ul className="space-y-2 text-sm">
                <li><Link to="/privacy" className="hover:text-brand-400">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-brand-400">Terms of Service</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-white mb-4">Support</h3>
              <ul className="space-y-2 text-sm">
                <li><Link to="/help" className="hover:text-brand-400">Help Center</Link></li>
                <li><Link to="/faq" className="hover:text-brand-400">FAQ</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-navy-800 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-navy-500">© 2024 Kora Business. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;