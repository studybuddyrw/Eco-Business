import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { uploadBusinessLogo } from '@/lib/storage';
import { cacheBusinessName } from '@/hooks/useBusinessName';
import { BusinessLogoPicker } from '@/components/business/BusinessLogoPicker';
import { ArrowRight, ArrowLeft, Check, Globe, Building2, MapPin, Phone, Mail, Store, Utensils, Wrench, Scissors, GraduationCap, Plane, Home, Briefcase, User, Package, MoreHorizontal, Monitor, Smartphone, Truck, Loader2, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BUSINESS_TYPE_LABELS, BusinessType } from '@/types';

const steps = [
  { id: 'welcome', label: 'Welcome', icon: '1' },
  { id: 'language', label: 'Language', icon: '2' },
  { id: 'business', label: 'Business Info', icon: '3' },
  { id: 'model', label: 'Business Model', icon: '4' },
  { id: 'workspace', label: 'Workspace', icon: '5' },
  { id: 'complete', label: 'Complete', icon: '6' },
];

/**
 * Turns technical auth failures into something a person can act on.
 * ("Expected 3 parts in JWT; got 1" means the session expired.)
 */
const friendlyError = (message: string): string => {
  if (/JWT|401|not authenticated|invalid token|expired/i.test(message)) {
    return 'Your session has expired — your answers are still here.';
  }
  return message;
};

const languages = [
  { code: 'en', name: 'English', native: 'English', flag: '🇺🇸' },
  { code: 'fr', name: 'Français', native: 'Français', flag: '🇫🇷' },
  { code: 'rw', name: 'Kinyarwanda', native: 'Ikinyarwanda', flag: '🇷🇼' },
];

const businessTypes: { value: BusinessType; label: string; icon: React.ComponentType<{ className?: string }>; desc: string }[] = [
  { value: 'retail', label: 'Retail Shop', icon: Store, desc: 'General retail, clothing, electronics, etc.' },
  { value: 'supermarket', label: 'Supermarket', icon: Package, desc: 'Grocery, food & household items' },
  { value: 'restaurant', label: 'Restaurant', icon: Utensils, desc: 'Food service, café, bakery' },
  { value: 'garage', label: 'Garage', icon: Wrench, desc: 'Auto repair, maintenance, parts' },
  { value: 'salon', label: 'Salon/Beauty', icon: Scissors, desc: 'Hair, beauty, spa services' },
  { value: 'school', label: 'School/Education', icon: GraduationCap, desc: 'Schools, training centers, tutors' },
  { value: 'transport', label: 'Transport/Logistics', icon: Truck, desc: 'Delivery, transport, logistics' },
  { value: 'tourism', label: 'Tourism/Hospitality', icon: Plane, desc: 'Hotels, tours, travel services' },
  { value: 'realEstate', label: 'Real Estate', icon: Home, desc: 'Property sales, rentals, management' },
  { value: 'freelancer', label: 'Freelancer', icon: User, desc: 'Independent professionals' },
  { value: 'serviceProvider', label: 'Service Provider', icon: Briefcase, desc: 'B2B services, consulting, agencies' },
  { value: 'sme', label: 'SME', icon: Building2, desc: 'Small & medium enterprises' },
  { value: 'other', label: 'Other', icon: MoreHorizontal, desc: 'Any other business type' },
];

const businessModels = [
  { value: 'products', label: 'Selling Products', desc: 'Physical goods with inventory tracking', icon: Package },
  { value: 'services', label: 'Offering Services', desc: 'Service-based business without inventory', icon: Briefcase },
  { value: 'both', label: 'Products & Services', desc: 'Both physical goods and services', icon: Package },
  { value: 'restaurant', label: 'Restaurant/Food', desc: 'Food service with menu management', icon: Utensils },
  { value: 'retail', label: 'Retail Shop', desc: 'General retail with stock management', icon: Store },
  { value: 'garage', label: 'Garage', desc: 'Auto repair with parts inventory', icon: Wrench },
  { value: 'salon', label: 'Salon/Beauty', desc: 'Beauty services with appointments', icon: Scissors },
  { value: 'school', label: 'School/Education', desc: 'Education services', icon: GraduationCap },
  { value: 'transport', label: 'Transport/Logistics', desc: 'Delivery and transport services', icon: Truck },
  { value: 'other', label: 'Other', desc: 'Custom business model', icon: MoreHorizontal },
];

export const OnboardingPage = () => {
  const { t } = useTranslation();
  const { setLanguage, setBusinessType, setWorkspaceMode } = useApp();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // True when setup is blocked only because the database tables are missing:
  // the user can still walk into their workspace (it shows honest empty
  // states) instead of being stuck on the last step.
  const [canEnterWorkspace, setCanEnterWorkspace] = useState(false);
  const [formData, setFormData] = useState({
    language: 'en',
    businessName: '',
    businessType: 'retail' as BusinessType,
    location: '',
    phone: '',
    email: '',
    logo: null as File | null,
    businessModel: 'products',
    workspaceMode: 'simple' as 'simple' | 'professional',
  });

  const canProceed = () => {
    switch (currentStep) {
      case 0: return true;
      case 1: return !!formData.language;
      case 2: return !!formData.businessName && !!formData.businessType && !!formData.location && !!formData.phone;
      case 3: return !!formData.businessModel;
      case 4: return true;
      // Final "Complete Setup" step: everything was already validated on the
      // earlier steps — without this case the button stayed disabled forever.
      case 5: return true;
      default: return false;
    }
  };

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  /** Lands the user directly in the workflow they chose. */
  const enterWorkspace = () => {
    setLanguage(formData.language as 'en' | 'fr' | 'rw');
    setBusinessType(formData.businessType);
    setWorkspaceMode(formData.workspaceMode);
    navigate(formData.workspaceMode === 'simple' ? '/starter' : '/dashboard', { replace: true });
  };

  const handleComplete = async () => {
    setSubmitError(null);
    setCanEnterWorkspace(false);

    if (!user) {
      navigate('/login', { state: { from: '/onboarding' } });
      return;
    }

    setSubmitting(true);
    try {
      let logoUrl: string | null = null;
      if (formData.logo) {
        logoUrl = await uploadBusinessLogo(formData.logo, user.id);
      }

      const { data: business, error } = await supabase
        .from('businesses')
        .insert({
          name: formData.businessName.trim(),
          type: formData.businessType,
          location: formData.location.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim() || null,
          logo_url: logoUrl,
          model: formData.businessModel,
          plan: 'free',
          owner_id: user.id,
          is_published: true,
        })
        .select('id, name')
        .single();

      if (error) {
        const missingSchema =
          error.code === '42P01' ||
          error.code === 'PGRST205' ||
          error.message.toLowerCase().includes('does not exist') ||
          error.message.toLowerCase().includes('schema cache');
        if (missingSchema) {
          // The tables are not in this Supabase project yet. Say so honestly
          // and still let the user into their workspace.
          setSubmitError(
            'The Kora database tables are not set up yet. Run supabase-schema.sql once in the Supabase SQL editor — you can enter your workspace now.'
          );
          setCanEnterWorkspace(true);
          return;
        }
        throw new Error(friendlyError(error.message));
      }

      if (business?.id) {
        localStorage.setItem('kora.activeBusinessId', business.id);
        cacheBusinessName(business.name);

        // Best-effort records; the business itself is already safely created.
        await supabase.from('business_members').upsert(
          {
            business_id: business.id,
            user_id: user.id,
            role: 'owner',
            accepted_at: new Date().toISOString(),
          },
          { onConflict: 'business_id,user_id' }
        );
        await supabase.from('subscriptions').insert({
          business_id: business.id,
          plan: 'free',
          status: 'active',
        });
      }

      enterWorkspace();
    } catch (err) {
      setSubmitError(
        friendlyError(
          err instanceof Error ? err.message : 'We could not create your business. Please try again.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  // NOTE: this must be called as a plain function ({renderStepContent()}),
  // never rendered as <StepContent />. Defining a component inside the page
  // gives React a new component type on every render, which remounts the step
  // and kills focus in the inputs on every keystroke (the caret disappeared
  // and the page jumped as soon as you typed the first letter).
  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="text-center max-w-xl mx-auto">
            <div className="w-24 h-24 mx-auto mb-8 bg-brand-100 dark:bg-brand-900/30 rounded-2xl flex items-center justify-center">
              <Globe className="w-12 h-12 text-brand-600 dark:text-brand-400" />
            </div>
            <h2 className="text-3xl font-bold text-navy-900 dark:text-white mb-4">{t('onboarding.welcome')}</h2>
            <p className="text-lg text-navy-600 dark:text-navy-400 mb-8">
              {t('onboarding.welcomeBody')}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
              {[
                { icon: Check, text: 'Simple or Professional mode' },
                { icon: Check, text: 'Published on Kora Find' },
                { icon: Check, text: 'Multi-language support' },
                { icon: Check, text: 'Secure & private' },
                { icon: Check, text: 'Free to start' },
                { icon: Check, text: 'Designed for Rwanda' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3 p-4 bg-navy-50 dark:bg-navy-700/50 rounded-xl">
                  <item.icon className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                  <span className="text-navy-700 dark:text-navy-300">{item.text}</span>
                </div>
              ))}
            </div>
          </div>
        );

      case 1:
        return (
          <div className="max-w-xl mx-auto">
            <h2 className="text-2xl font-bold text-navy-900 dark:text-white mb-2">{t('onboarding.selectLanguage')}</h2>
            <p className="text-navy-600 dark:text-navy-400 mb-6">{t('onboarding.languageHint')}</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {languages.map(lang => (
                <button
                  key={lang.code}
                  onClick={() => setFormData(prev => ({ ...prev, language: lang.code }))}
                  className={cn(
                    'p-6 rounded-xl border-2 flex flex-col items-center gap-3 transition-all',
                    formData.language === lang.code
                      ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30'
                      : 'border-navy-200 dark:border-navy-700 hover:border-brand-300 dark:hover:border-brand-600'
                  )}
                >
                  <span className="text-4xl">{lang.flag}</span>
                  <div className="text-center">
                    <p className="font-medium text-navy-900 dark:text-white">{lang.name}</p>
                    <p className="text-sm text-navy-500 dark:text-navy-400">{lang.native}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        );

      case 2:
        return (
          <div className="max-w-xl mx-auto space-y-6">
            <h2 className="text-2xl font-bold text-navy-900 dark:text-white mb-2">{t('onboarding.enterBusinessName')}</h2>
            <p className="text-navy-600 dark:text-navy-400">{t('onboarding.businessHint')}</p>
            
            <div>
              <label className="label" htmlFor="onboarding-business-name">{t('onboarding.enterBusinessName')}</label>
              <input
                id="onboarding-business-name"
                type="text"
                value={formData.businessName}
                onChange={e => setFormData(prev => ({ ...prev, businessName: e.target.value }))}
                className="input"
                placeholder="e.g., Jean's Auto Repair"
                autoComplete="organization"
              />
            </div>

            <div>
              <label className="label" id="onboarding-business-type-label">{t('onboarding.selectBusinessType')}</label>
              <div role="group" aria-labelledby="onboarding-business-type-label" className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-96 overflow-y-auto">
                {businessTypes.map(type => (
                  <button
                    key={type.value}
                    onClick={() => setFormData(prev => ({ ...prev, businessType: type.value }))}
                    className={cn(
                      'p-4 rounded-xl border-2 flex flex-col items-center gap-2 text-center transition-all',
                      formData.businessType === type.value
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30'
                        : 'border-navy-200 dark:border-navy-700 hover:border-brand-300 dark:hover:border-brand-600'
                    )}
                  >
                    <type.icon className={cn('w-8 h-8', formData.businessType === type.value ? 'text-brand-500' : 'text-navy-400')} />
                    <p className="font-medium text-sm text-navy-900 dark:text-white">{type.label}</p>
                    <p className="text-xs text-navy-500 dark:text-navy-400">{type.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label" htmlFor="onboarding-location">{t('onboarding.enterLocation')}</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 w-5 h-5" />
                <input
                  id="onboarding-location"
                  type="text"
                  value={formData.location}
                  onChange={e => setFormData(prev => ({ ...prev, location: e.target.value }))}
                  className="input pl-10"
                  placeholder="e.g., Kigali, Rwanda"
                  autoComplete="address-level2"
                />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="onboarding-phone">{t('onboarding.enterPhone')}</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 w-5 h-5" />
                <input
                  id="onboarding-phone"
                  type="tel"
                  value={formData.phone}
                  onChange={e => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  className="input pl-10"
                  placeholder="+250 788 123 456"
                  autoComplete="tel"
                />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="onboarding-email">{t('onboarding.enterEmail')}</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 w-5 h-5" />
                <input
                  id="onboarding-email"
                  type="email"
                  value={formData.email}
                  onChange={e => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  className="input pl-10"
                  placeholder="business@email.com"
                  autoComplete="email"
                />
              </div>
            </div>

            <div>
              <label className="label">{t('onboarding.uploadLogo')}</label>
              <BusinessLogoPicker
                file={formData.logo}
                onChange={(logo) => setFormData(prev => ({ ...prev, logo }))}
              />
            </div>
          </div>
        );

      case 3:
        return (
          <div className="max-w-xl mx-auto">
            <h2 className="text-2xl font-bold text-navy-900 dark:text-white mb-2">{t('onboarding.selectBusinessModel')}</h2>
            <p className="text-navy-600 dark:text-navy-400 mb-6">{t('onboarding.modelHint')}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {businessModels.map(model => (
                <button
                  key={model.value}
                  onClick={() => setFormData(prev => ({ ...prev, businessModel: model.value }))}
                  className={cn(
                    'p-6 rounded-xl border-2 flex items-start gap-4 transition-all',
                    formData.businessModel === model.value
                      ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30'
                      : 'border-navy-200 dark:border-navy-700 hover:border-brand-300 dark:hover:border-brand-600'
                  )}
                >
                  <model.icon className={cn('w-8 h-8 flex-shrink-0', formData.businessModel === model.value ? 'text-brand-500' : 'text-navy-400')} />
                  <div>
                    <p className="font-medium text-navy-900 dark:text-white">{model.label}</p>
                    <p className="text-sm text-navy-500 dark:text-navy-400 mt-1">{model.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        );

      case 4:
        return (
          <div className="max-w-xl mx-auto">
            <h2 className="text-2xl font-bold text-navy-900 dark:text-white mb-2">{t('onboarding.workspaceSetup')}</h2>
            <p className="text-navy-600 dark:text-navy-400 mb-6">{t('onboarding.workspaceHint')}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {([
                { value: 'simple', label: t('common.simpleMode'), desc: t('settings.simpleModeDescription'), icon: Smartphone },
                { value: 'professional', label: t('common.professionalMode'), desc: t('settings.professionalModeDescription'), icon: Monitor },
              ] as const).map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setFormData(prev => ({ ...prev, workspaceMode: opt.value }))}
                  className={cn(
                    'p-6 rounded-xl border-2 flex items-start gap-4 transition-all',
                    formData.workspaceMode === opt.value
                      ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30'
                      : 'border-navy-200 dark:border-navy-700 hover:border-brand-300 dark:hover:border-brand-600'
                  )}
                >
                  <opt.icon className={cn('w-8 h-8 flex-shrink-0', formData.workspaceMode === opt.value ? 'text-brand-500' : 'text-navy-400')} />
                  <div>
                    <p className="font-medium text-navy-900 dark:text-white">{opt.label}</p>
                    <p className="text-sm text-navy-500 dark:text-navy-400 mt-1">{opt.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        );

      case 5:
        return (
          <div className="text-center max-w-xl mx-auto">
            <div className="w-24 h-24 mx-auto mb-8 bg-emerald-100 dark:bg-emerald-900/30 rounded-2xl flex items-center justify-center">
              <Check className="w-12 h-12 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h2 className="text-3xl font-bold text-navy-900 dark:text-white mb-4">{t('onboarding.completeSetup')}</h2>
            <p className="text-lg text-navy-600 dark:text-navy-400 mb-8">
              {t('onboarding.readyBody')}
            </p>
            <div className="card p-6 text-left mb-8">
              <h3 className="font-semibold text-navy-900 dark:text-white mb-4">{t('onboarding.summary')}</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-navy-500 dark:text-navy-400">Business Name</span>
                  <span className="font-medium text-navy-900 dark:text-white">{formData.businessName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-navy-500 dark:text-navy-400">Type</span>
                  <span className="font-medium text-navy-900 dark:text-white">{BUSINESS_TYPE_LABELS[formData.businessType]}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-navy-500 dark:text-navy-400">Location</span>
                  <span className="font-medium text-navy-900 dark:text-white">{formData.location}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-navy-500 dark:text-navy-400">Model</span>
                  <span className="font-medium text-navy-900 dark:text-white">{businessModels.find(m => m.value === formData.businessModel)?.label}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-navy-500 dark:text-navy-400">Workspace</span>
                  <span className="font-medium text-navy-900 dark:text-white capitalize">{formData.workspaceMode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-navy-500 dark:text-navy-400">Language</span>
                  <span className="font-medium text-navy-900 dark:text-white">{languages.find(l => l.code === formData.language)?.name}</span>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark flex items-center justify-center p-4">
      <div className="w-full max-w-4xl bg-white dark:bg-navy-900 rounded-2xl shadow-elevated overflow-hidden">
        <div className="px-6 py-4 border-b border-navy-200 dark:border-navy-700">
          <div className="flex items-center justify-between">
            <a href="/" className="text-xl font-bold text-brand-600 dark:text-brand-400">Kora Business</a>
            <span className="text-sm text-navy-500 dark:text-navy-400">
              Step {currentStep + 1} of {steps.length}
            </span>
          </div>
          <div className="mt-4 h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-brand-500 transition-all duration-300"
              style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
            />
          </div>
        </div>

        <div className="px-6 py-8">
          <div className="flex items-center justify-between mb-8 text-sm text-navy-500 dark:text-navy-400">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className={cn(
                  'w-8 h-8 rounded-full flex items-center justify-center font-medium transition-all',
                  index < currentStep
                    ? 'bg-emerald-500 text-white'
                    : index === currentStep
                    ? 'bg-brand-500 text-white'
                    : 'bg-navy-200 dark:bg-navy-700 text-navy-500 dark:text-navy-400'
                )}>
                  {index < currentStep ? <Check className="w-5 h-5" /> : step.icon}
                </div>
                {index < steps.length - 1 && (
                  <div className={cn(
                    'w-16 h-0.5 mx-2',
                    index < currentStep ? 'bg-emerald-500' : 'bg-navy-200 dark:bg-navy-700'
                  )} />
                )}
              </div>
            ))}
          </div>

          {renderStepContent()}
        </div>

        <div className="px-6 py-4 border-t border-navy-200 dark:border-navy-700">
          {submitError && (
            <div className="mb-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
              <span>
                {submitError}
                {submitError.includes('session has expired') && (
                  <>
                    {' '}
                    <Link to="/login" className="font-semibold underline underline-offset-2">
                      Sign in again
                    </Link>
                  </>
                )}
              </span>
            </div>
          )}
          {canEnterWorkspace && (
            <button
              onClick={enterWorkspace}
              disabled={submitting}
              className="btn-outline mb-3 w-full justify-center text-sm"
            >
              {t('onboarding.enterWorkspaceAnyway')}
            </button>
          )}
          <div className="flex justify-between">
            <button
              onClick={handleBack}
              disabled={currentStep === 0 || submitting}
              className="btn-ghost"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </button>
            <button
              onClick={currentStep === steps.length - 1 ? handleComplete : handleNext}
              disabled={!canProceed() || submitting}
              className="btn-primary"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating your workspace…
                </>
              ) : currentStep === steps.length - 1 ? (
                'Get Started'
              ) : (
                'Continue'
              )}
              {currentStep < steps.length - 1 && !submitting && <ArrowRight className="w-4 h-4 ml-2" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnboardingPage;