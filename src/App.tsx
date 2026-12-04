import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  Bell,
  BookOpen,
  Cpu,
  FileCheck2,
  GitCompare,
  History,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Scale,
  Search,
  Settings,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AmendmentSimulator } from './components/AmendmentSimulator.tsx';
import { AnalysisHistoryView } from './components/AnalysisHistoryView.tsx';
import { ArchitectureStudio } from './components/ArchitectureStudio.tsx';
import { ConflictMatrixView } from './components/ConflictMatrixView.tsx';
import { CitationDrawer, ExplainModal } from './components/ExplainModal.tsx';
import { NewAnalysisWizard } from './components/NewAnalysisWizard.tsx';
import { OverviewDashboard } from './components/OverviewDashboard.tsx';
import { PolicyGeneratorView } from './components/PolicyGeneratorView.tsx';
import { RegulatoryLibrary } from './components/RegulatoryLibrary.tsx';
import { SettingsView } from './components/SettingsView.tsx';
import { auth, googleAuthProvider } from './lib/firebase.ts';
import { fetchAuthenticatedBootstrap, fetchDemoWorkspace } from './services/api.ts';
import { LEGAL_DISCLAIMER } from './services/reportExporter.ts';
import type {
  AmendmentRecord,
  AnalysisRecord,
  AuditLogRecord,
  ProjectRecord,
  StatuteDocumentRecord,
  UserProfile,
  UserRole,
  VerifiedClaim,
  WorkspaceRecord,
} from './types/legal.ts';

type NavKey =
  | 'overview'
  | 'new-analysis'
  | 'regulatory-library'
  | 'conflict-matrix'
  | 'architecture-studio'
  | 'policy-generator'
  | 'amendment-simulator'
  | 'analysis-history'
  | 'settings';

const NAV_ITEMS: Array<{ key: NavKey; label: string; icon: typeof LayoutDashboard }> = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'new-analysis', label: 'New Analysis', icon: Plus },
  { key: 'regulatory-library', label: 'Regulatory Library', icon: BookOpen },
  { key: 'conflict-matrix', label: 'Conflict Matrix', icon: ShieldAlert },
  { key: 'architecture-studio', label: 'Architecture Studio', icon: Cpu },
  { key: 'policy-generator', label: 'Policy Generator', icon: FileCheck2 },
  { key: 'amendment-simulator', label: 'Amendment Simulator', icon: GitCompare },
  { key: 'analysis-history', label: 'Analysis History', icon: History },
  { key: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const [activeNav, setActiveNav] = useState<NavKey>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const [loadingData, setLoadingData] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(true);

  const [workspaces, setWorkspaces] = useState<WorkspaceRecord[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<number | null>(null);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [analyses, setAnalyses] = useState<AnalysisRecord[]>([]);
  const [activeAnalysisId, setActiveAnalysisId] = useState<number | null>(null);
  const [statutes, setStatutes] = useState<StatuteDocumentRecord[]>([]);
  const [amendments, setAmendments] = useState<AmendmentRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);

  // Global search & notifications
  const [globalSearch, setGlobalSearch] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Citation & Plain-Language modals
  const [citationTarget, setCitationTarget] = useState<VerifiedClaim | null>(null);
  const [explainState, setExplainState] = useState<{
    open: boolean;
    title: string;
    legalText: string;
    precomputedPlain?: string;
  }>({ open: false, title: '', legalText: '' });

  // Onboarding guide banner
  const [showOnboarding, setShowOnboarding] = useState(true);

  const loadWorkspaceData = useCallback(async (user: User | null) => {
    setLoadingData(true);
    setLoadError(null);
    try {
      const demo = await fetchDemoWorkspace();
      if (user) {
        const authed = await fetchAuthenticatedBootstrap();
        setUserProfile(authed.user);
        setWorkspaces([...authed.workspaces, ...demo.workspaces]);
        setActiveWorkspaceId(authed.workspaces[0]?.id ?? demo.workspaces[0]?.id ?? null);
        // Combine user's persisted records with demo baseline so user can inspect both or start fresh
        const combinedProjects = [...authed.projects, ...demo.projects];
        const combinedAnalyses = [...authed.analyses, ...demo.analyses];
        const combinedAmendments = [...authed.amendments, ...demo.amendments];
        setProjects(combinedProjects);
        setAnalyses(combinedAnalyses);
        setActiveAnalysisId(
          authed.analyses[0]?.id ?? demo.analyses[0]?.id ?? null,
        );
        setStatutes(authed.statutes);
        setAmendments(combinedAmendments);
        setAuditLogs(authed.auditLogs);
        setIsDemoMode(authed.analyses.length === 0);
      } else {
        setUserProfile(null);
        setWorkspaces(demo.workspaces);
        setActiveWorkspaceId(demo.workspaces[0]?.id ?? null);
        setProjects(demo.projects);
        setAnalyses(demo.analyses);
        setActiveAnalysisId(demo.analyses[0]?.id ?? null);
        setStatutes(demo.statutes);
        setAmendments(demo.amendments);
        setAuditLogs([]);
        setIsDemoMode(true);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load workspace data.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      void loadWorkspaceData(user);
    });
    return () => unsub();
  }, [loadWorkspaceData]);

  const handleSignIn = async () => {
    try {
      setLoadError(null);
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const activeAnalysis =
    analyses.find((a) => a.id === activeAnalysisId) || analyses[0] || null;
  const activeProject = activeAnalysis
    ? projects.find((p) => p.id === activeAnalysis.projectId)
    : undefined;
  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId && !w.isDemo) ||
    workspaces.find((w) => !w.isDemo) ||
    workspaces[0] ||
    null;

  // Global search matches
  const searchTerm = globalSearch.trim().toLowerCase();
  const searchResults = searchTerm
    ? [
        ...analyses
          .filter((a) => {
            const p = projects.find((pr) => pr.id === a.projectId);
            return (
              p?.productName.toLowerCase().includes(searchTerm) ||
              a.executiveSummary.toLowerCase().includes(searchTerm)
            );
          })
          .slice(0, 3)
          .map((a) => ({
            type: 'Analysis',
            label:
              projects.find((pr) => pr.id === a.projectId)?.productName ||
              `Analysis #${a.id}`,
            sub: `v${a.versionNumber}.0 · ${a.conflicts.length} conflicts`,
            action: () => {
              setActiveAnalysisId(a.id);
              setActiveNav('conflict-matrix');
              setGlobalSearch('');
            },
          })),
        ...(activeAnalysis?.conflicts || [])
          .filter(
            (c) =>
              c.conflictId.toLowerCase().includes(searchTerm) ||
              c.natureOfConflict.toLowerCase().includes(searchTerm) ||
              c.frameworkA.toLowerCase().includes(searchTerm) ||
              c.frameworkB.toLowerCase().includes(searchTerm),
          )
          .slice(0, 3)
          .map((c) => ({
            type: 'Conflict',
            label: `${c.conflictId}: ${c.frameworkA} vs ${c.frameworkB}`,
            sub: c.classification,
            action: () => {
              setActiveNav('conflict-matrix');
              setGlobalSearch('');
            },
          })),
        ...statutes
          .flatMap((s) => s.provisions || [])
          .filter(
            (p) =>
              p.articleOrSection.toLowerCase().includes(searchTerm) ||
              p.title.toLowerCase().includes(searchTerm) ||
              p.verbatimText.toLowerCase().includes(searchTerm),
          )
          .slice(0, 4)
          .map((p) => ({
            type: 'Statute',
            label: `${p.frameworkCode} ${p.articleOrSection} — ${p.title}`,
            sub: p.pageOrLocation,
            action: () => {
              setActiveNav('regulatory-library');
              setGlobalSearch('');
            },
          })),
      ]
    : [];

  // Notifications from active analysis
  const notifications = [
    ...(activeAnalysis?.unverifiedIssues.map((u) => ({
      id: u.issueId,
      title: `Citation Blocked by Agent 08 (${u.attemptedCitation})`,
      desc: u.rejectionReason,
      severity: 'critical' as const,
      nav: 'conflict-matrix' as NavKey,
    })) || []),
    ...(activeAnalysis?.mandatoryRightsAudit
      .filter((m) => m.decision === 'WORKAROUND_REJECTED')
      .map((m) => ({
        id: m.checkId,
        title: `Mandatory Right Guardrail: ${m.rightName}`,
        desc: 'Proposed workaround rejected; requires human counsel review.',
        severity: 'warning' as const,
        nav: 'architecture-studio' as NavKey,
      })) || []),
    ...amendments.slice(0, 2).map((am) => ({
      id: `am-${am.id}`,
      title: `Simulated Amendment: ${am.frameworkCode} ${am.targetProvision}`,
      desc: `Risk recalculated from ${am.impactReport.previousRiskLevel} to ${am.impactReport.recalculatedRiskLevel}.`,
      severity: 'info' as const,
      nav: 'amendment-simulator' as NavKey,
    })),
  ];

  const handleExplain = (title: string, legalText: string, precomputedPlain?: string) => {
    setExplainState({
      open: true,
      title,
      legalText,
      precomputedPlain,
    });
  };

  return (
    <div className="min-h-screen flex bg-[#101426] text-[#F8F9FF]">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Collapsible Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-white/10 bg-[#171A2B] transition-all duration-200 lg:static ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${sidebarCollapsed ? 'lg:w-[72px]' : 'w-[256px]'}`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <button
            type="button"
            onClick={() => setActiveNav('overview')}
            className="flex items-center gap-2.5 min-w-0 text-left"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#8875FF] text-[#F8F9FF]">
              <Scale className="h-4 w-4" />
            </div>
            {!sidebarCollapsed && (
              <span className="font-display text-base font-bold tracking-tight text-[#F8F9FF] whitespace-nowrap">
                JURISMIND AI
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden lg:inline-flex rounded-md p-1.5 text-[#DCD5FF]/60 hover:bg-white/5 hover:text-[#F8F9FF]"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-[#DCD5FF]/70"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setActiveNav(item.key);
                  setMobileMenuOpen(false);
                }}
                title={sidebarCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#8875FF]/15 text-[#F8F9FF]'
                    : 'text-[#DCD5FF]/70 hover:bg-white/5 hover:text-[#F8F9FF]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${active ? 'text-[#8875FF]' : 'text-[#DCD5FF]/60'}`}
                />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {!sidebarCollapsed && (
          <div className="border-t border-white/10 p-4 space-y-2">
            <div className="text-xs font-medium text-[#DCD5FF]/75">Active Specification</div>
            <select
              value={activeAnalysis?.id ?? ''}
              onChange={(e) => setActiveAnalysisId(Number(e.target.value))}
              aria-label="Select active analysis specification"
              className="w-full rounded-lg border border-white/12 bg-[#101426] px-2.5 py-2 text-xs text-[#F8F9FF]"
            >
              {analyses.map((a) => {
                const p = projects.find((pr) => pr.id === a.projectId);
                return (
                  <option key={a.id} value={a.id}>
                    {p?.productName.slice(0, 26) || `Analysis #${a.id}`} (v{a.versionNumber}.0)
                  </option>
                );
              })}
            </select>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 border-b border-white/10 bg-[#101426]/95 backdrop-blur-md px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg p-2 text-[#DCD5FF] hover:bg-white/5"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Global Search Bar */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#DCD5FF]/45" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search provisions, conflicts, analyses..."
                className="w-full rounded-lg border border-white/12 bg-[#171A2B] pl-9 pr-4 py-2 text-xs sm:text-sm text-[#F8F9FF] placeholder:text-[#DCD5FF]/40 focus:border-[#8875FF] focus:outline-none"
              />

              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-2 rounded-xl border border-white/12 bg-[#171A2B] shadow-2xl divide-y divide-white/8 z-50 overflow-hidden">
                  {searchResults.map((res, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={res.action}
                      className="w-full px-4 py-2.5 text-left hover:bg-white/5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#F8F9FF] truncate">
                          {res.label}
                        </div>
                        <div className="text-[11px] text-[#DCD5FF]/60 truncate">{res.sub}</div>
                      </div>
                      <span className="text-[11px] font-mono text-[#72D5FF] shrink-0">
                        {res.type}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Notification Center */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((v) => !v)}
                className="relative rounded-lg border border-white/12 bg-[#171A2B] p-2 text-[#DCD5FF] hover:text-[#F8F9FF]"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#F16D78] text-[10px] font-mono text-white">
                    {notifications.length}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-white/12 bg-[#171A2B] p-4 shadow-2xl z-50 space-y-3">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-xs font-semibold text-[#F8F9FF]">
                      Verification & Compliance Alerts
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotificationsOpen(false)}
                      className="text-xs text-[#DCD5FF]/60 hover:text-[#F8F9FF]"
                    >
                      Close
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-[#DCD5FF]/60 py-2">No active alerts.</p>
                  ) : (
                    <div className="divide-y divide-white/8 max-h-64 overflow-y-auto">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setActiveNav(n.nav);
                            setNotificationsOpen(false);
                          }}
                          className="w-full py-2.5 text-left space-y-0.5 hover:bg-white/[0.03] rounded px-1"
                        >
                          <div
                            className={`text-xs font-medium ${
                              n.severity === 'critical'
                                ? 'text-[#F16D78]'
                                : n.severity === 'warning'
                                  ? 'text-[#F5B942]'
                                  : 'text-[#72D5FF]'
                            }`}
                          >
                            {n.title}
                          </div>
                          <div className="text-[11px] text-[#DCD5FF]/70 line-clamp-2">{n.desc}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* User Profile / Sign In */}
            {authReady && (
              firebaseUser ? (
                <div className="flex items-center gap-2 rounded-lg border border-white/12 bg-[#171A2B] px-3 py-1.5">
                  <div className="hidden sm:block text-right">
                    <div className="text-xs font-medium text-[#F8F9FF] max-w-[140px] truncate">
                      {firebaseUser.displayName || firebaseUser.email}
                    </div>
                    <div className="text-[10px] text-[#72D5FF] uppercase">
                      {userProfile?.role || 'admin'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    title="Sign out"
                    className="p-1 text-[#DCD5FF]/65 hover:text-[#F16D78]"
                    aria-label="Sign out"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#171A2B] px-3 py-2 text-xs font-medium text-[#F8F9FF] hover:border-[#8875FF] whitespace-nowrap shrink-0"
                >
                  <LogIn className="h-3.5 w-3.5 text-[#72D5FF]" />
                  <span>Sign in</span>
                </button>
              )
            )}

            {/* Prominent Primary CTA */}
            <button
              type="button"
              onClick={() => setActiveNav('new-analysis')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#8875FF] px-3.5 py-2 text-xs font-medium text-[#F8F9FF] hover:bg-[#7661FF] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Analysis</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8 max-w-[1380px] w-full mx-auto space-y-6">
          {/* First-time Onboarding Banner */}
          {showOnboarding && activeNav === 'overview' && (
            <div className="rounded-xl border border-[#8875FF]/30 bg-[#171A2B] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[#8875FF]">
                  Welcome to JURISMIND AI — Guided Quick Start
                </div>
                <p className="text-xs text-[#DCD5FF]/85">
                  1. Inspect the pre-loaded AegisPay FinTech demo in Conflict Matrix & Architecture Studio · 2. Click any citation ID (e.g., CLM-001) to view exact statutory proof · 3. Use &ldquo;Explain This to Me&rdquo; anywhere for plain-language clarity.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowOnboarding(false)}
                className="text-xs text-[#DCD5FF]/60 hover:text-[#F8F9FF] whitespace-nowrap shrink-0"
              >
                Dismiss Guide
              </button>
            </div>
          )}

          {loadError && (
            <div className="rounded-xl border border-[#F16D78]/40 bg-[#F16D78]/10 p-4 text-sm text-[#F16D78]">
              {loadError}
            </div>
          )}

          {loadingData ? (
            <div className="space-y-4 py-8">
              <div className="h-8 w-1/3 animate-pulse rounded bg-white/10" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="h-28 animate-pulse rounded-xl bg-white/5" />
                <div className="h-28 animate-pulse rounded-xl bg-white/5" />
                <div className="h-28 animate-pulse rounded-xl bg-white/5" />
              </div>
              <div className="h-64 animate-pulse rounded-xl bg-white/5" />
            </div>
          ) : (
            <>
              {activeNav === 'overview' && (
                <OverviewDashboard
                  analyses={analyses}
                  projects={projects}
                  statutes={statutes}
                  amendments={amendments}
                  activeAnalysis={activeAnalysis}
                  onSelectAnalysis={(a) => setActiveAnalysisId(a.id)}
                  onNavigate={(tab) => setActiveNav(tab as NavKey)}
                  isDemoMode={isDemoMode}
                />
              )}

              {activeNav === 'new-analysis' && (
                <NewAnalysisWizard
                  workspace={activeWorkspace}
                  statutes={statutes}
                  isAuthenticated={Boolean(firebaseUser)}
                  onRequestSignIn={handleSignIn}
                  onAnalysisComplete={async (newAnalysisId) => {
                    await loadWorkspaceData(firebaseUser);
                    setActiveAnalysisId(newAnalysisId);
                    setActiveNav('conflict-matrix');
                  }}
                />
              )}

              {activeNav === 'regulatory-library' && (
                <RegulatoryLibrary
                  statutes={statutes}
                  analyses={analyses}
                  isAuthenticated={Boolean(firebaseUser)}
                  onRequestSignIn={handleSignIn}
                  onStatuteUploaded={(stat) => {
                    setStatutes((prev) => [stat, ...prev]);
                  }}
                  onExplain={(t, txt) => handleExplain(t, txt)}
                />
              )}

              {activeNav === 'conflict-matrix' && (
                <ConflictMatrixView
                  analysis={activeAnalysis}
                  onOpenCitation={(clm) => setCitationTarget(clm)}
                  onExplain={handleExplain}
                />
              )}

              {activeNav === 'architecture-studio' && (
                <ArchitectureStudio
                  analysis={activeAnalysis}
                  onOpenCitation={(clm) => setCitationTarget(clm)}
                  onExplain={(t, txt) => handleExplain(t, txt)}
                />
              )}

              {activeNav === 'policy-generator' && (
                <PolicyGeneratorView
                  analysis={activeAnalysis}
                  project={activeProject}
                  onOpenCitation={(clm) => setCitationTarget(clm)}
                  onExplain={(t, txt) => handleExplain(t, txt)}
                />
              )}

              {activeNav === 'amendment-simulator' && (
                <AmendmentSimulator
                  analyses={analyses}
                  activeAnalysis={activeAnalysis}
                  statutes={statutes}
                  amendments={amendments}
                  isAuthenticated={Boolean(firebaseUser)}
                  onRequestSignIn={handleSignIn}
                  onAmendmentSimulated={(am, newAn) => {
                    setAmendments((prev) => [am, ...prev]);
                    setAnalyses((prev) => [newAn, ...prev]);
                    setActiveAnalysisId(newAn.id);
                  }}
                  onExplain={handleExplain}
                />
              )}

              {activeNav === 'analysis-history' && (
                <AnalysisHistoryView
                  analyses={analyses}
                  projects={projects}
                  auditLogs={auditLogs}
                  activeAnalysisId={activeAnalysis?.id ?? null}
                  onSelectAnalysis={(a) => setActiveAnalysisId(a.id)}
                  onNavigate={(tab) => setActiveNav(tab as NavKey)}
                />
              )}

              {activeNav === 'settings' && (
                <SettingsView
                  userProfile={userProfile}
                  workspaces={workspaces}
                  activeWorkspaceId={activeWorkspaceId}
                  isAuthenticated={Boolean(firebaseUser)}
                  onRequestSignIn={handleSignIn}
                  onSelectWorkspace={(wsId) => setActiveWorkspaceId(wsId)}
                  onWorkspaceCreated={(ws) => {
                    setWorkspaces((prev) => [ws, ...prev]);
                    setActiveWorkspaceId(ws.id);
                  }}
                  onRoleUpdated={(role: UserRole) =>
                    setUserProfile((prev) => (prev ? { ...prev, role } : prev))
                  }
                />
              )}
            </>
          )}
        </main>

        {/* Quiet Legal Disclaimer Footer */}
        <footer className="border-t border-white/10 bg-[#101426] px-4 py-4 lg:px-8">
          <p className="max-w-[1380px] mx-auto text-[11px] leading-relaxed text-[#DCD5FF]/55">
            {LEGAL_DISCLAIMER}
          </p>
        </footer>
      </div>

      {/* Drawers & Modals */}
      <CitationDrawer
        claim={citationTarget}
        statutes={statutes}
        onClose={() => setCitationTarget(null)}
      />

      <ExplainModal
        open={explainState.open}
        onClose={() => setExplainState((prev) => ({ ...prev, open: false }))}
        title={explainState.title}
        legalText={explainState.legalText}
        precomputedPlain={explainState.precomputedPlain}
        isAuthenticated={Boolean(firebaseUser)}
      />
    </div>
  );
}
