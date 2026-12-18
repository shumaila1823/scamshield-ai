import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  AlertTriangle,
  BookOpen,
  History,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from './lib/firebase.ts';
import type { AnalysisReport, AnalysisType, UserProfile } from './types.ts';
import { readJsonSafe } from './utils/format.ts';
import { Logo } from './components/Logo.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { AnalyzerView } from './components/AnalyzerView.tsx';
import { HistoryView } from './components/HistoryView.tsx';
import { EducationView } from './components/EducationView.tsx';
import { AdminView } from './components/AdminView.tsx';
import { ProfileView } from './components/ProfileView.tsx';
import { ReportView } from './components/ReportView.tsx';

type ViewName =
  | 'landing'
  | 'dashboard'
  | 'analyze'
  | 'history'
  | 'report'
  | 'education'
  | 'profile'
  | 'admin';

const VALID_MODES: AnalysisType[] = ['message', 'url', 'email', 'general'];
const VALID_VIEWS: ViewName[] = [
  'landing',
  'dashboard',
  'analyze',
  'history',
  'education',
  'profile',
  'admin',
];

function parseHashRoute(): { view: ViewName; mode?: AnalysisType; reportId?: number } {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (!raw) return { view: 'landing' };
  const parts = raw.split('/');
  if (parts[0] === 'analyze' && parts[1] && VALID_MODES.includes(parts[1] as AnalysisType)) {
    return { view: 'analyze', mode: parts[1] as AnalysisType };
  }
  if (parts[0] === 'reports' && parts[1]) {
    const id = Number(parts[1]);
    if (Number.isInteger(id) && id > 0) return { view: 'report', reportId: id };
  }
  if (VALID_VIEWS.includes(parts[0] as ViewName)) {
    return { view: parts[0] as ViewName };
  }
  return { view: 'landing' };
}

export default function App() {
  const initialRoute = parseHashRoute();
  const [view, setView] = useState<ViewName>(initialRoute.view === 'report' ? 'history' : initialRoute.view);
  const [analyzeMode, setAnalyzeMode] = useState<AnalysisType>(initialRoute.mode ?? 'message');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [selectedReport, setSelectedReport] = useState<AnalysisReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const syncPromiseRef = useRef<Promise<void> | null>(null);
  const pendingReportIdRef = useRef<number | null>(initialRoute.reportId ?? null);

  const syncProfile = useCallback(async () => {
    if (syncPromiseRef.current) return syncPromiseRef.current;
    const task = (async () => {
      try {
        const res = await authFetch('/api/me');
        const data = await readJsonSafe<{ profile: UserProfile }>(res);
        if (!res.ok) throw new Error(data.error || 'Could not load profile.');
        setProfile(data.profile);
        setAuthError(null);
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'Unable to synchronize user profile.',
        );
      } finally {
        syncPromiseRef.current = null;
      }
    })();
    syncPromiseRef.current = task;
    return task;
  }, []);

  const openReport = useCallback(async (id: number, updateHash = true) => {
    setMobileMenuOpen(false);
    setView('report');
    if (updateHash) window.location.hash = `#reports/${id}`;
    setReportLoading(true);
    setReportError(null);
    setSelectedReport(null);
    try {
      const res = await authFetch(`/api/analyses/${id}`);
      const data = await readJsonSafe<{ report: AnalysisReport }>(res);
      if (!res.ok) throw new Error(data.error || 'Could not load report.');
      setSelectedReport(data.report);
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'Unable to open report.');
    } finally {
      setReportLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        await syncProfile();
        if (pendingReportIdRef.current) {
          const rid = pendingReportIdRef.current;
          pendingReportIdRef.current = null;
          await openReport(rid, false);
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [syncProfile, openReport]);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashRoute();
      if (next.view === 'report' && next.reportId) {
        if (auth.currentUser) {
          openReport(next.reportId, false);
        } else {
          pendingReportIdRef.current = next.reportId;
          setView('history');
        }
        return;
      }
      if (next.mode) setAnalyzeMode(next.mode);
      setView(next.view);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [openReport]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
      await syncProfile();
      setView((prev) => {
        if (prev === 'landing') {
          window.location.hash = '#dashboard';
          return 'dashboard';
        }
        return prev;
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Sign-in could not be completed.';
      if (!message.includes('popup-closed-by-user')) {
        setAuthError(message);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setProfile(null);
    setSelectedReport(null);
    setMobileMenuOpen(false);
    window.location.hash = '';
    setView('landing');
  };

  const navigate = (nextView: ViewName, mode?: AnalysisType) => {
    if (mode) setAnalyzeMode(mode);
    setMobileMenuOpen(false);
    setReportError(null);
    setView(nextView);
    if (nextView === 'landing') {
      window.location.hash = '';
    } else if (nextView === 'analyze') {
      window.location.hash = `#analyze/${mode ?? analyzeMode}`;
    } else if (nextView !== 'report') {
      window.location.hash = `#${nextView}`;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleDeleteReport = async (id: number) => {
    const res = await authFetch(`/api/analyses/${id}`, { method: 'DELETE' });
    const data = await readJsonSafe(res);
    if (!res.ok) throw new Error(data.error || 'Could not delete report.');
    setSelectedReport(null);
    navigate('history');
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070D19] text-slate-300">
        <Loader2 className="h-6 w-6 animate-spin text-cyan-400" aria-hidden="true" />
      </div>
    );
  }

  // Landing Page View
  if (view === 'landing') {
    return (
      <>
        {authError && (
          <div className="fixed bottom-4 right-4 z-50 max-w-sm rounded-lg border border-rose-500/40 bg-[#0D1526] p-3.5 text-xs text-rose-200 shadow-lg">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{authError}</span>
              <button
                type="button"
                onClick={() => setAuthError(null)}
                className="ml-auto text-slate-400 hover:text-white"
                aria-label="Dismiss message"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
        <LandingPage
          profile={profile}
          onSignIn={handleSignIn}
          onNavigate={(target, mode) => navigate(target, mode)}
        />
      </>
    );
  }

  const navItems: Array<{
    id: ViewName;
    label: string;
    icon: typeof LayoutDashboard;
    adminOnly?: boolean;
    authRequired?: boolean;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, authRequired: true },
    { id: 'analyze', label: 'Threat Analyzer', icon: ShieldCheck },
    { id: 'history', label: 'Threat History', icon: History, authRequired: true },
    { id: 'education', label: 'Education Center', icon: BookOpen },
    { id: 'profile', label: 'Profile', icon: User, authRequired: true },
    { id: 'admin', label: 'Admin Console', icon: Users, adminOnly: true, authRequired: true },
  ];

  const visibleNav = navItems.filter((item) => {
    if (item.adminOnly && profile?.role !== 'admin') return false;
    return true;
  });

  const renderMainContent = () => {
    const needsAuth =
      view === 'dashboard' ||
      view === 'history' ||
      view === 'profile' ||
      view === 'admin' ||
      view === 'report';

    if (needsAuth && !profile) {
      return (
        <div className="mx-auto max-w-lg rounded-xl border border-slate-800 bg-[#0D1526] p-8 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-cyan-400" aria-hidden="true" />
          <h1 className="mt-4 font-display text-2xl font-semibold text-slate-50">
            Sign in to ScamShield AI
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Access your private security dashboard, run live threat analyses, and save
            exportable PDF reports isolated to your account.
          </p>
          <button
            type="button"
            disabled={signingIn}
            onClick={handleSignIn}
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-md bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-60 transition-colors"
          >
            {signingIn ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Signing in...
              </>
            ) : (
              'Continue with Google'
            )}
          </button>
          <div className="mt-5 flex justify-center gap-5 text-xs text-slate-400">
            <button
              type="button"
              onClick={() => navigate('education')}
              className="hover:text-cyan-300"
            >
              Browse Education Center
            </button>
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="hover:text-slate-200"
            >
              Back to Home
            </button>
          </div>
        </div>
      );
    }

    switch (view) {
      case 'dashboard':
        return (
          <DashboardView
            profile={profile!}
            onQuickAnalyze={(mode) => navigate('analyze', mode)}
            onViewReport={openReport}
            onOpenHistory={() => navigate('history')}
          />
        );
      case 'analyze':
        return (
          <AnalyzerView
            profile={profile}
            initialMode={analyzeMode}
            onModeChange={(nextMode) => {
              setAnalyzeMode(nextMode);
              window.location.hash = `#analyze/${nextMode}`;
            }}
            onSignIn={handleSignIn}
          />
        );
      case 'history':
        return (
          <HistoryView
            onViewReport={openReport}
            onStartAnalyze={() => navigate('analyze', 'message')}
          />
        );
      case 'report':
        if (reportLoading) {
          return (
            <div className="space-y-4">
              <div className="h-40 animate-pulse rounded-xl bg-[#0D1526]" />
              <div className="h-56 animate-pulse rounded-xl bg-[#0D1526]" />
            </div>
          );
        }
        if (reportError || !selectedReport) {
          return (
            <div className="rounded-xl border border-rose-500/35 bg-[#0D1526] p-6">
              <p className="text-sm text-rose-300">
                {reportError || 'Report could not be found.'}
              </p>
              <button
                type="button"
                onClick={() => navigate('history')}
                className="mt-4 text-xs font-medium text-cyan-400 hover:text-cyan-300"
              >
                Return to Threat History
              </button>
            </div>
          );
        }
        return (
          <ReportView
            report={selectedReport}
            onBack={() => navigate('history')}
            onDelete={handleDeleteReport}
          />
        );
      case 'education':
        return <EducationView onOpenAnalyzer={() => navigate('analyze', 'message')} />;
      case 'profile':
        return (
          <ProfileView
            profile={profile!}
            onProfileUpdated={setProfile}
            onSignOut={handleSignOut}
          />
        );
      case 'admin':
        return profile?.role === 'admin' ? (
          <AdminView currentProfile={profile} />
        ) : (
          <div className="rounded-xl border border-rose-500/35 bg-[#0D1526] p-6 text-sm text-rose-300">
            Administrator access is required to view this console.
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#070D19] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-slate-800/80 bg-[#0A1120] lg:flex">
        <div>
          <div className="flex h-16 items-center border-b border-slate-800/80 px-5">
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-md"
            >
              <Logo />
            </button>
          </div>

          <nav className="space-y-1 p-3" aria-label="Workspace navigation">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const active =
                view === item.id || (view === 'report' && item.id === 'history');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    active
                      ? 'bg-cyan-500/12 text-cyan-300'
                      : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-800/80 p-4">
          {profile ? (
            <div className="space-y-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-100">
                  {profile.fullName}
                </p>
                <p className="truncate font-mono text-[11px] text-slate-400">
                  {profile.email}
                </p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-slate-800 py-2 text-xs font-medium text-slate-400 hover:border-slate-600 hover:text-slate-100 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign Out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSignIn}
              disabled={signingIn}
              className="w-full rounded-md bg-cyan-500 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-60"
            >
              Sign In
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative flex w-64 flex-col justify-between bg-[#0A1120] border-r border-slate-800">
            <div>
              <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
                <button type="button" onClick={() => navigate('landing')}>
                  <Logo />
                </button>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="text-slate-400 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="space-y-1 p-3">
                {visibleNav.map((item) => {
                  const Icon = item.icon;
                  const active =
                    view === item.id || (view === 'report' && item.id === 'history');
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium ${
                        active
                          ? 'bg-cyan-500/12 text-cyan-300'
                          : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="border-t border-slate-800 p-4">
              {profile ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex w-full items-center justify-center gap-2 rounded-md border border-slate-700 py-2 text-xs text-slate-200"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign Out
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="w-full rounded-md bg-cyan-500 py-2 text-xs font-semibold text-slate-950"
                >
                  Sign In
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-800/80 bg-[#070D19]/92 px-6 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-md p-1.5 text-slate-300 hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-400 truncate">
              <button
                type="button"
                onClick={() => navigate('landing')}
                className="hover:text-slate-200 transition-colors"
              >
                ScamShield AI
              </button>
              <span aria-hidden="true">/</span>
              <span className="truncate font-medium text-slate-100">
                {view === 'dashboard' && 'Dashboard'}
                {view === 'analyze' && 'Threat Analyzer'}
                {view === 'history' && 'Threat History'}
                {view === 'report' && (selectedReport?.reportCode || 'Report')}
                {view === 'education' && 'Education Center'}
                {view === 'profile' && 'Profile'}
                {view === 'admin' && 'Admin Console'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {view !== 'analyze' && (
              <button
                type="button"
                onClick={() => navigate('analyze', 'message')}
                className="rounded-md bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
              >
                New Analysis
              </button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
          {authError && (
            <div className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-rose-500/35 bg-[#0D1526] p-4 text-sm text-rose-300">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                <span>{authError}</span>
              </div>
              <button
                type="button"
                onClick={() => setAuthError(null)}
                aria-label="Dismiss error"
                className="text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
          {renderMainContent()}
        </main>
      </div>
    </div>
  );
}
