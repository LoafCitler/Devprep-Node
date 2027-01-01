import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./components/AppShell";
import ErrorBoundary from "./components/ErrorBoundary";
import LoadingScreen from "./components/LoadingScreen";
import OppDetailModal from "./components/OppDetailModal";
import PwaGuideModal from "./components/PwaGuideModal";
import SiteHeader from "./components/SiteHeader";
import TfOptInTipModal from "./components/TfOptInTipModal";
import ToastBanner from "./components/ToastBanner";
import TopLoginPopup from "./components/TopLoginPopup";
import { useApp } from "./context/AppContext";
import HomeView from "./views/HomeView";
import LoginView from "./views/LoginView";

const DashboardView = lazy(() => import("./views/DashboardView"));
const SkillPathView = lazy(() => import("./views/SkillPathView"));
const ArenaPracticeView = lazy(() => import("./views/ArenaPracticeView"));
const ArenaContestsView = lazy(() => import("./views/ArenaContestsView"));
const ArenaPlaygroundView = lazy(() => import("./views/ArenaPlaygroundView"));
const ArenaInterviewView = lazy(() => import("./views/ArenaInterviewView"));
const OpportunitiesView = lazy(() => import("./views/OpportunitiesView"));
const TeamForgeView = lazy(() => import("./views/TeamForgeView"));
const ProgressView = lazy(() => import("./views/ProgressView"));
const SavedView = lazy(() => import("./views/SavedView"));
const NotificationsView = lazy(() => import("./views/NotificationsView"));
const SettingsView = lazy(() => import("./views/SettingsView"));
const ProfileView = lazy(() => import("./views/ProfileView"));

const LoadingFallback = <LoadingScreen label="Loading view..." />;

function ProtectedShell() {
  const { authReady, hasAccess } = useApp();
  if (!authReady) {
    return <LoadingScreen label="Loading DevPrep workspace..." fullPage />;
  }
  if (!hasAccess) {
    return <Navigate to="/login" replace />;
  }
  return <AppShell />;
}

export default function App() {
  const { currentView } = useApp();
  const isPublicChrome = currentView === "home" || currentView === "login";

  return (
    <>
      {isPublicChrome && <SiteHeader />}
      <TopLoginPopup />
      <ToastBanner />

      <main id="app-main">
        <ErrorBoundary>
          <Suspense fallback={LoadingFallback}>
            <Routes>
              <Route path="/" element={<HomeView />} />
              <Route path="/login" element={<LoginView />} />

              <Route element={<ProtectedShell />}>
                <Route path="/dashboard" element={<DashboardView />} />
                <Route path="/skillpath" element={<SkillPathView />} />
                <Route path="/skillpath/ai-interview" element={<ArenaInterviewView />} />
                <Route path="/coding-arena" element={<Navigate to="/coding-arena/practice" replace />} />
                <Route path="/coding-arena/practice" element={<ArenaPracticeView />} />
                <Route path="/coding-arena/contests" element={<ArenaContestsView />} />
                <Route path="/coding-arena/playground" element={<ArenaPlaygroundView />} />
                <Route path="/coding-arena/ai-interview" element={<Navigate to="/skillpath/ai-interview" replace />} />
                <Route path="/opportunities" element={<OpportunitiesView />} />
                <Route path="/teamforge" element={<TeamForgeView />} />
                <Route path="/progress" element={<ProgressView />} />
                <Route path="/saved" element={<SavedView />} />
                <Route path="/notifications" element={<NotificationsView />} />
                <Route path="/settings" element={<SettingsView />} />
                <Route path="/profile" element={<ProfileView />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>

      <OppDetailModal />
      <TfOptInTipModal />
      <PwaGuideModal />
    </>
  );
}
