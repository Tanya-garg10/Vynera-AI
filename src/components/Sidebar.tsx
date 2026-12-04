import {
  Activity,
  Boxes,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Cpu,
  GitMerge,
  Inbox,
  LayoutDashboard,
  PackageSearch,
  Settings,
  Users,
} from 'lucide-react';

export type NavPageId =
  | 'overview'
  | 'inbox'
  | 'processing'
  | 'matching'
  | 'approvals'
  | 'customers'
  | 'catalogue'
  | 'inventory'
  | 'audit'
  | 'settings';

interface SidebarProps {
  activePage: NavPageId;
  onNavigate: (page: NavPageId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  pendingApprovalsCount: number;
  lowStockCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavPageId;
  label: string;
  Icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'inbox', label: 'Intelligent Inbox', Icon: Inbox },
  { id: 'processing', label: 'Order Processing', Icon: GitMerge },
  { id: 'matching', label: 'AI Matching', Icon: Cpu },
  { id: 'approvals', label: 'Approval Center', Icon: CheckSquare },
  { id: 'customers', label: 'Customers', Icon: Users },
  { id: 'catalogue', label: 'Product Catalogue', Icon: PackageSearch },
  { id: 'inventory', label: 'Inventory', Icon: Boxes },
  { id: 'audit', label: 'Activity & Audit', Icon: Activity },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

export function Sidebar({
  activePage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  pendingApprovalsCount,
  lowStockCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 flex flex-col bg-[#080D1A] border-r border-white/[0.08] transition-[width,transform] duration-200 ease-out shrink-0 ${
          collapsed ? 'lg:w-[72px]' : 'lg:w-[252px]'
        } ${mobileOpen ? 'translate-x-0 w-[252px]' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/[0.08]">
          <button
            type="button"
            onClick={() => {
              onNavigate('overview');
              onCloseMobile();
            }}
            className="flex items-center gap-3 text-left min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-md"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center text-white font-display font-bold text-sm shrink-0 shadow-[0_0_18px_rgba(124,58,237,0.35)]">
              V
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-display font-semibold tracking-tight text-white text-base whitespace-nowrap">
                  VYNERA AI
                </div>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex items-center justify-center w-7 h-7 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto py-4 px-2.5 space-y-1">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activePage === id;
            const count =
              id === 'approvals'
                ? pendingApprovalsCount
                : id === 'inventory'
                ? lowStockCount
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
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-violet-600/20 to-cyan-500/10 text-white border border-violet-500/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-cyan-400' : 'text-slate-400'
                    }`}
                  />
                  {!collapsed && <span className="truncate">{label}</span>}
                </span>

                {!collapsed && count > 0 && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      id === 'approvals' ? 'text-amber-300' : 'text-rose-400'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Workspace Info */}
        {!collapsed && (
          <div className="p-4 border-t border-white/[0.08]">
            <p className="text-xs text-slate-400 leading-relaxed">
              From Every Conversation to Intelligent Action.
            </p>
          </div>
        )}
      </aside>
    </>
  );
}
