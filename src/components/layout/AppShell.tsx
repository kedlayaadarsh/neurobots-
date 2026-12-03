import React, { useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  ChevronDown,
  ChevronRight,
  Compass,
  LayoutDashboard,
  Map,
  Menu,
  MessageSquareCode,
  PanelLeft,
  Pin,
  PinOff,
  RotateCcw,
  Search,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useSkillSight } from '../../context/SkillSightContext';
import { BrandMark } from '../common/BrandMark';
import { ConfirmDialog } from '../common/ScoreBadge';

interface MenuGroup {
  id: string;
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: { to: string; label: string }[];
}

const MENU_GROUPS: MenuGroup[] = [
  {
    id: 'overview',
    to: '/dashboard',
    label: 'Overview',
    icon: LayoutDashboard,
    children: [
      { to: '/dashboard', label: 'Dashboard' },
      { to: '/profile', label: 'My Profile' },
    ],
  },
  {
    id: 'careers',
    to: '/careers',
    label: 'Career & Skills',
    icon: Compass,
    children: [
      { to: '/careers', label: 'Career Explorer' },
      { to: '/resume', label: 'Resume Intelligence' },
      { to: '/skill-graph', label: 'Skill Graph' },
      { to: '/simulator', label: 'Career Simulator' },
    ],
  },
  {
    id: 'learn',
    to: '/roadmap',
    label: 'Learn & Build',
    icon: Map,
    children: [
      { to: '/roadmap', label: 'Learning Roadmap' },
      { to: '/planner', label: 'Career Planner' },
      { to: '/resources', label: 'Learning Resources' },
      { to: '/projects', label: 'Project Lab' },
    ],
  },
  {
    id: 'interview',
    to: '/interview',
    label: 'Interview Prep',
    icon: MessageSquareCode,
    children: [
      { to: '/interview', label: 'Mock Interview' },
      { to: '/interview-report', label: 'Interview Reports' },
    ],
  },
  {
    id: 'jobs',
    to: '/jobs',
    label: 'Job Intelligence',
    icon: Briefcase,
  },
];

const ALL_SEARCH_MODULES = [
  { to: '/dashboard', label: 'Overview' },
  { to: '/resume', label: 'Resume Intelligence' },
  { to: '/careers', label: 'Career Explorer' },
  { to: '/skill-graph', label: 'Skill Graph' },
  { to: '/roadmap', label: 'Learning Roadmap' },
  { to: '/interview', label: 'Mock Interview' },
  { to: '/interview-report', label: 'Interview Reports' },
  { to: '/simulator', label: 'Career Simulator' },
  { to: '/planner', label: 'Career Planner' },
  { to: '/resources', label: 'Learning Resources' },
  { to: '/projects', label: 'Project Lab' },
  { to: '/jobs', label: 'Job Intelligence' },
  { to: '/profile', label: 'My Profile' },
];

export const AppShell: React.FC = () => {
  const {
    profile,
    allProfiles,
    demoMode,
    switchProfile,
    resetDemoData,
    careerEvaluations,
    backendStatus,
  } = useSkillSight();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null);
  const [sidebarHoverOpen, setSidebarHoverOpen] = useState(false);
  const [sidebarPinned, setSidebarPinned] = useState(false);
  const [selectActive, setSelectActive] = useState(false);
  const closeTimerRef = useRef<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  const openDesktopSidebar = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setSidebarHoverOpen(true);
  };

  const scheduleCloseDesktopSidebar = () => {
    if (sidebarPinned || selectActive) return;
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setSidebarHoverOpen(false);
    }, 180);
  };

  const isDesktopSidebarVisible = sidebarHoverOpen || sidebarPinned || selectActive;

  const navigate = useNavigate();
  const location = useLocation();

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const pageMatches = ALL_SEARCH_MODULES.filter((item) =>
      item.label.toLowerCase().includes(q)
    ).map((item) => ({
      id: item.to,
      title: item.label,
      subtitle: 'Navigate to module',
      action: () => navigate(item.to),
    }));

    const careerMatches = careerEvaluations
      .filter((c) => c.career.title.toLowerCase().includes(q))
      .slice(0, 3)
      .map((c) => ({
        id: c.career.id,
        title: c.career.title,
        subtitle: `${c.suitabilityScore}% illustrative match · Career Explorer`,
        action: () => navigate(`/careers?focus=${c.career.id}`),
      }));

    const skillMatches = profile.skills
      .filter((s) => s.name.toLowerCase().includes(q))
      .slice(0, 3)
      .map((s) => ({
        id: s.id,
        title: s.name,
        subtitle: `${s.proficiency}% proficiency · View in Skill Graph`,
        action: () => navigate('/skill-graph'),
      }));

    return [...pageMatches, ...careerMatches, ...skillMatches].slice(0, 6);
  }, [searchQuery, careerEvaluations, profile.skills, navigate]);

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-sky-100">
      <div className="h-16 px-5 flex items-center justify-between border-b border-sky-100">
        <button onClick={() => navigate('/')} className="text-left">
          <BrandMark />
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSidebarPinned((v) => !v)}
            className={`hidden lg:inline-flex p-1.5 rounded-lg transition-colors ${
              sidebarPinned
                ? 'bg-sky-50 text-[#0284C7]'
                : 'text-slate-400 hover:text-[#0284C7] hover:bg-sky-50'
            }`}
            title={sidebarPinned ? 'Unpin sidebar (auto-hide)' : 'Pin sidebar open'}
            aria-label={sidebarPinned ? 'Unpin sidebar' : 'Pin sidebar'}
          >
            {sidebarPinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden text-slate-400 hover:text-slate-700"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {demoMode && (
        <div className="mx-3 mt-3 rounded-xl bg-sky-50/80 border border-sky-200/80 p-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0284C7]">
              <Sparkles className="w-3.5 h-3.5" />
              Jury Demo Mode
            </span>
            <button
              onClick={() => setResetDialogOpen(true)}
              className="text-[11px] text-slate-500 hover:text-[#0284C7] inline-flex items-center gap-1 transition-colors"
              title="Reset demo state"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>
          <label className="block mt-2 text-[11px] text-slate-500">Active Profile</label>
          <select
            value={profile.id}
            onFocus={() => setSelectActive(true)}
            onBlur={() => setSelectActive(false)}
            onChange={(e) => {
              switchProfile(e.target.value);
              setSelectActive(false);
            }}
            className="mt-1 w-full rounded-lg bg-white border border-sky-200 px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-[#0284C7]"
          >
            {allProfiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName} — {p.degree.split(' ')[0]}
              </option>
            ))}
          </select>
        </div>
      )}

      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
        {MENU_GROUPS.map((group) => {
          const Icon = group.icon;
          const hasChildren = Boolean(group.children?.length);
          const childActive =
            group.children?.some((c) => location.pathname === c.to) ??
            location.pathname === group.to;
          const isOpen = expandedGroupId === group.id;

          return (
            <div key={group.id} className="space-y-1">
              <div
                className={`flex items-center justify-between rounded-xl transition-all border ${
                  childActive
                    ? 'bg-sky-50 text-[#0284C7] border-sky-200 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-transparent'
                }`}
              >
                <NavLink
                  to={group.to}
                  onClick={() => {
                    if (hasChildren) {
                      setExpandedGroupId(group.id);
                    } else {
                      setExpandedGroupId(null);
                      setMobileMenuOpen(false);
                      if (!sidebarPinned) setSidebarHoverOpen(false);
                    }
                  }}
                  className="flex-1 flex items-center gap-3 px-3 py-2.5 text-sm font-medium min-w-0"
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{group.label}</span>
                </NavLink>
                {hasChildren && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedGroupId((prev) => (prev === group.id ? null : group.id))
                    }
                    className="p-2 mr-1 rounded-lg hover:bg-sky-100/70 transition-colors"
                    aria-label={`Toggle ${group.label} submenu`}
                  >
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>

              {hasChildren && isOpen && (
                <div className="ml-4 pl-3 border-l-2 border-sky-100 space-y-1 py-0.5">
                  {group.children!.map((sub) => (
                    <NavLink
                      key={sub.to}
                      to={sub.to}
                      onClick={() => {
                        setMobileMenuOpen(false);
                        if (!sidebarPinned) setSidebarHoverOpen(false);
                      }}
                      className={({ isActive }) =>
                        `block px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          isActive
                            ? 'bg-sky-100/80 text-[#0284C7] font-semibold'
                            : 'text-slate-600 hover:text-[#0284C7] hover:bg-sky-50/70'
                        }`
                      }
                    >
                      {sub.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-sky-100 space-y-1.5">
        <button
          onClick={() => {
            setMobileMenuOpen(false);
            navigate('/onboarding');
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-[#0284C7] hover:bg-sky-50 transition-colors"
        >
          <UserCheck className="w-4 h-4 text-[#0284C7]" />
          Re-run Student Onboarding
        </button>
        <div className="px-3 py-1.5 rounded-xl bg-white border border-sky-100 flex items-center justify-between text-[11px]">
          <span className="text-slate-500">API &amp; DB</span>
          <span
            className={`inline-flex items-center gap-1.5 font-mono font-semibold ${
              backendStatus.connected ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                backendStatus.connected ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            {backendStatus.connected
              ? `Live (${backendStatus.databaseBackend || 'db'})`
              : 'Offline Fallback'}
          </span>
        </div>
        <div className="px-3 py-2 rounded-xl bg-[#F4F9FC] border border-sky-100 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0284C7] to-[#0EA5E9] flex items-center justify-center text-xs font-semibold text-white shrink-0">
            {profile.avatarInitials}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 truncate">{profile.fullName}</p>
            <p className="text-[11px] text-slate-500 truncate">{profile.semesterOrYear}</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F9FC] text-slate-900 flex">
      {/* Desktop Left-Edge Hover Trigger Zone (slides sidebar in when cursor reaches left edge) */}
      {!isDesktopSidebarVisible && (
        <div
          onMouseEnter={openDesktopSidebar}
          className="hidden lg:flex fixed left-0 top-0 bottom-0 w-4 z-40 items-center justify-start cursor-pointer group"
          title="Hover to slide open navigation"
        >
          <div className="w-1.5 h-20 rounded-r-full bg-[#0284C7]/45 group-hover:bg-[#0284C7] group-hover:w-2 transition-all" />
        </div>
      )}

      {/* Desktop Slide-Out Sidebar */}
      <aside
        onMouseEnter={openDesktopSidebar}
        onMouseLeave={scheduleCloseDesktopSidebar}
        className={`hidden lg:block fixed left-0 top-0 bottom-0 z-50 w-64 transition-transform duration-200 ease-out shadow-[8px_0_32px_-12px_rgba(2,132,199,0.22)] ${
          isDesktopSidebarVisible ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarContent />
      </aside>

      {/* Subtle spacer only when user explicitly pins sidebar */}
      {sidebarPinned && <div className="hidden lg:block w-64 shrink-0" />}

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-sky-100 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-sky-50"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onMouseEnter={openDesktopSidebar}
              onMouseLeave={scheduleCloseDesktopSidebar}
              onClick={() => setSidebarHoverOpen((v) => !v)}
              className="hidden lg:inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#F4F9FC] border border-sky-100 hover:border-[#0284C7] text-slate-700 hover:text-[#0284C7] transition-colors shrink-0"
              title="Hover left edge or here to open sidebar"
              aria-label="Toggle slide-out sidebar"
            >
              <PanelLeft className="w-4 h-4 text-[#0284C7]" />
              <span className="text-xs font-semibold">Menu</span>
            </button>

            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search careers, skills, or modules..."
                className="w-full rounded-xl bg-[#F4F9FC] border border-sky-100 pl-9 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0284C7] transition-colors"
              />
              {searchFocused && searchResults.length > 0 && (
                <div className="absolute left-0 right-0 mt-2 rounded-xl bg-white border border-sky-100 shadow-xl overflow-hidden z-40">
                  {searchResults.map((res) => (
                    <button
                      key={res.id}
                      onMouseDown={() => {
                        res.action();
                        setSearchQuery('');
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-sky-50 transition-colors border-b border-slate-100 last:border-b-0"
                    >
                      <p className="text-sm font-medium text-slate-900">{res.title}</p>
                      <p className="text-xs text-slate-500">{res.subtitle}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotificationsOpen((v) => !v);
                  setProfileMenuOpen(false);
                }}
                className="relative p-2 rounded-xl bg-[#F4F9FC] border border-sky-100 text-slate-600 hover:text-[#0284C7] hover:border-sky-200 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#0284C7]" />
              </button>
              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white border border-sky-100 shadow-xl p-4 z-40">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-semibold text-slate-900">Intelligence Feed</span>
                    <span className="text-[11px] font-medium text-[#0284C7]">Live Demo</span>
                  </div>
                  <div className="space-y-2.5">
                    {profile.recentActivity.slice(0, 3).map((act) => (
                      <div
                        key={act.id}
                        className="p-2.5 rounded-xl bg-[#F4F9FC] border border-sky-100"
                      >
                        <p className="text-xs font-semibold text-slate-900">{act.title}</p>
                        <p className="text-[11px] text-slate-600 mt-0.5">{act.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setProfileMenuOpen((v) => !v);
                  setNotificationsOpen(false);
                }}
                className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl bg-[#F4F9FC] border border-sky-100 hover:border-sky-300 transition-colors"
              >
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#0284C7] to-[#0EA5E9] flex items-center justify-center text-xs font-semibold text-white">
                  {profile.avatarInitials}
                </div>
                <span className="hidden sm:inline text-xs font-medium text-slate-800">
                  {profile.fullName}
                </span>
              </button>
              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-sky-100 shadow-xl py-2 z-40">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-xs font-semibold text-slate-900">{profile.fullName}</p>
                    <p className="text-[11px] text-slate-500 truncate">{profile.email}</p>
                  </div>
                  <button
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate('/profile');
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-slate-600 hover:bg-sky-50 hover:text-[#0284C7]"
                  >
                    Profile &amp; Progress
                  </button>
                  <button
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate('/login');
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-slate-600 hover:bg-sky-50 hover:text-[#0284C7]"
                  >
                    Switch Account / Auth UI
                  </button>
                  <button
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate('/');
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-slate-600 hover:bg-sky-50 hover:text-[#0284C7]"
                  >
                    View Public Landing Page
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Outlet */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-sky-100 flex items-center justify-around px-2 py-1.5">
        {[
          { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
          { to: '/careers', label: 'Careers', icon: Compass },
          { to: '/roadmap', label: 'Learn', icon: Map },
          { to: '/interview', label: 'Interview', icon: MessageSquareCode },
          { to: '/jobs', label: 'Jobs', icon: Briefcase },
        ].map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <button
              key={item.to}
              onClick={() => navigate(item.to)}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-[10px] font-medium ${
                active ? 'text-[#0284C7]' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <ConfirmDialog
        open={resetDialogOpen}
        title="Reset Hackathon Demo Data?"
        description="This restores Alex Johnson's preloaded profile, resume analysis, roadmap milestones, and interview history to the clean jury demo state."
        confirmLabel="Restore Demo State"
        onConfirm={() => {
          resetDemoData();
          setResetDialogOpen(false);
        }}
        onCancel={() => setResetDialogOpen(false)}
      />
    </div>
  );
};
