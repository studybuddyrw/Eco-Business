import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { WelcomeOverlay } from '@/components/welcome/WelcomeOverlay';
import { WorkspaceBootstrap } from '@/components/auth/WorkspaceBootstrap';

const Loading = () => (
  <div className="min-h-screen flex items-center justify-center bg-background-light dark:bg-background-dark">
    <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
  </div>
);

const HomePage = lazy(() => import('@/pages/HomePage').then(module => ({ default: module.HomePage })));
const DashboardPage = lazy(() => import('@/pages/DashboardPage').then(module => ({ default: module.DashboardPage })));
const ProfileInsightsPage = lazy(() => import('@/pages/ProfileInsightsPage').then(module => ({ default: module.ProfileInsightsPage })));
const FAQPageRoute = lazy(() => import('@/pages/FAQPageRoute').then(module => ({ default: module.FAQPageRoute })));
const StarterPage = lazy(() => import('@/pages/StarterPage').then(module => ({ default: module.StarterPage })));
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then(module => ({ default: module.SettingsPage })));
const OnboardingPage = lazy(() => import('@/pages/OnboardingPage').then(module => ({ default: module.OnboardingPage })));
const LoginPage = lazy(() => import('@/pages/LoginPage').then(module => ({ default: module.LoginPage })));
const RegisterPage = lazy(() => import('@/pages/RegisterPage').then(module => ({ default: module.RegisterPage })));
const FindPage = lazy(() => import('@/pages/FindPage').then(module => ({ default: module.FindPage })));
const FindProPage = lazy(() => import('@/pages/FindProPage').then(module => ({ default: module.FindProPage })));
const VoicePage = lazy(() => import('@/pages/VoicePage').then(module => ({ default: module.VoicePage })));
const PrivacyPage = lazy(() => import('@/pages/InfoPage').then(module => ({ default: module.PrivacyPage })));
const TermsPage = lazy(() => import('@/pages/InfoPage').then(module => ({ default: module.TermsPage })));
const HelpPage = lazy(() => import('@/pages/InfoPage').then(module => ({ default: module.HelpPage })));

function AppRoutes() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/faq" element={<FAQPageRoute />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/help" element={<HelpPage />} />
        <Route path="/find" element={<FindPage />} />
        <Route path="/find-pro" element={<FindProPage />} />
        <Route path="/explore" element={<Navigate to="/find" replace />} />
        <Route
          path="/voice"
          element={
            <ProtectedRoute>
              <VoicePage />
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/onboarding"
          element={
            <ProtectedRoute>
              <OnboardingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/starter"
          element={
            <ProtectedRoute>
              <StarterPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile/insights"
          element={
            <ProtectedRoute>
              <ProfileInsightsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <WorkspaceBootstrap />
      <AppRoutes />
      <WelcomeOverlay />
    </AuthProvider>
  );
}
