import {
  Activity,
  BarChart3,
  Boxes,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Cpu,
  Inbox,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandMark } from './BrandMark';

export type NavPageId =
  | 'overview'
  | 'inbox'
  | 'orders'
  | 'intelligence'
  | 'approvals'
  | 'customers'
  | 'products'
  | 'analytics'
  | 'activity'
  | 'settings';

export function resolveNavPage(rawSegment: string | undefined): NavPageId {
  const seg = (rawSegment || 'overview').toLowerCase().split('/')[0];
  switch (seg) {
    case 'overview':
      return 'overview';
    case 'inbox':
      return 'inbox';
    case 'orders':
    case 'processing':
      return 'orders';
    case 'intelligence':
    case 'matching':
      return 'intelligence';
    case 'approvals':
      return 'approvals';
    case 'customers':
      return 'customers';
    case 'products':
    case 'catalogue':
    case 'inventory':
      return 'products';
    case 'analytics':
      return 'analytics';
    case 'activity':
    case 'audit':
      return 'activity';
    case 'settings':
      return 'settings';
    default:
      return 'overview';
  }
}

interface SidebarProps {
  activePage: NavPageId;
  onNavigate: (page: NavPageId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  pendingApprovalsCount: number;
  lowStockCount: number;
  inboxCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  companyName: string;
}

const NAV_GROUPS: Array<{
  title: string;
  items: Array<{
    id: NavPageId;
    label: string;
    Icon: typeof LayoutDashboard;
  }>;
}> = [
  {
    title: 'Command',
    items: [
      { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
      { id: 'inbox', label: 'Intelligent Inbox', Icon: Inbox },
      { id: 'orders', label: 'Orders', Icon: ClipboardList },
      { id: 'approvals', label: 'Approval Center', Icon: CheckSquare },
    ],
  },
  {
    title: 'Intelligence & Masters',
    items: [
      { id: 'intelligence', label: 'AI Intelligence', Icon: Cpu },
      { id: 'customers', label: 'Customers', Icon: Users },
      { id: 'products', label: 'Products & Inventory', Icon: Boxes },
    ],
  },
  {
    title: 'Observability',
    items: [
      { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
      { id: 'activity', label: 'Activity Logs', Icon: Activity },
      { id: 'settings', label: 'Settings', Icon: Settings },
    ],
  },
];

export function Sidebar({
  activePage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  pendingApprovalsCount,
  lowStockCount,
  inboxCount,
  mobileOpen,
  onCloseMobile,
  companyName,
}: SidebarProps) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#050a08]/80 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        aria-label="Primary workspace navigation"
        className={`fixed lg:sticky top-0 inset-y-0 left-0 z-50 h-screen flex flex-col bg-[#060c09] border-r border-[rgba(245,240,230,0.08)] transition-[width,transform] duration-200 ease-out shrink-0 ${
          collapsed ? 'lg:w-[76px]' : 'lg:w-[260px]'
        } ${mobileOpen ? 'translate-x-0 w-[260px]' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-[rgba(245,240,230,0.08)]">
          <button
            type="button"
            onClick={() => {
              onNavigate('overview');
              onCloseMobile();
            }}
            className="flex items-center gap-3 text-left min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c4f000]/50"
          >
            <BrandMark size="md" />
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-display font-semibold tracking-tight text-[#f5f0e6] text-base leading-none">
                  Vynera <span className="text-[#c4f000]">AI</span>
                </div>
                <div className="text-[11px] text-[#8a9a7a] truncate mt-1">
                  {companyName}
                </div>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex items-center justify-center w-7 h-7 rounded-md text-[#9a958a] hover:text-[#f5f0e6] hover:bg-[rgba(245,240,230,0.06)] transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto py-4 px-2.5 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              {!collapsed && (
                <div className="px-3 pb-1 text-[10px] font-mono uppercase tracking-[0.16em] text-[#6a6560]">
                  {group.title}
                </div>
              )}
              {group.items.map(({ id, label, Icon }) => {
                const active = activePage === id;
                const badgeCount =
                  id === 'approvals'
                    ? pendingApprovalsCount
                    : id === 'products'
                    ? lowStockCount
                    : id === 'inbox'
                    ? inboxCount
                    : 0;

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      onNavigate(id);
                      onCloseMobile();
                    }}
                    title={collapsed ? label : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all whitespace-nowrap ${
                      active
                        ? 'bg-gradient-to-r from-[#c4f000]/16 via-[#c4f000]/8 to-transparent text-[#f5f0e6] border border-[#c4f000]/30 shadow-[0_0_20px_rgba(196,240,0,0.06)]'
                        : 'text-[#9a958a] hover:text-[#f5f0e6] hover:bg-[rgba(245,240,230,0.04)] border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-colors ${
                          active ? 'text-[#c4f000]' : 'text-[#8a9a7a]'
                        }`}
                      />
                      {!collapsed && <span className="truncate">{label}</span>}
                    </span>

                    {!collapsed && badgeCount > 0 && (
                      <span
                        className={`font-mono text-[11px] px-1.5 py-0.5 rounded-md tabular-nums ${
                          id === 'approvals'
                            ? 'bg-[#e8a800]/15 text-[#e8a800]'
                            : id === 'products'
                            ? 'bg-[#c44400]/20 text-[#e86400]'
                            : 'bg-[rgba(245,240,230,0.08)] text-[#d4cfcc]'
                        }`}
                      >
                        {badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Footer Public Link */}
        <div className="p-3 border-t border-[rgba(245,240,230,0.08)] space-y-2">
          {!collapsed && (
            <div className="px-2 py-2 rounded-lg bg-[#0d1410] border border-[rgba(245,240,230,0.06)]">
              <div className="flex items-center gap-2 text-[11px] font-medium text-[#c4f000]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#c4f000] animate-pulse" />
                <span>Human-Gated Operations</span>
              </div>
              <p className="text-[11px] text-[#9a958a] mt-1 leading-snug">
                Your business speaks. Vynera understands.
              </p>
            </div>
          )}
          <Link
            to="/"
            title="Public Website"
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-[#9a958a] hover:text-[#f5f0e6] hover:bg-[rgba(245,240,230,0.04)] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span>Back to Public Site</span>}
          </Link>
        </div>
      </aside>
    </>
  );
}
