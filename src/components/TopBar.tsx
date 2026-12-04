import { Menu, Plus, Search } from 'lucide-react';
import { NavPageId } from './Sidebar';

interface TopBarProps {
  activePage: NavPageId;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenMobileMenu: () => void;
  onNewRequestClick: () => void;
  semanticEngineMode: string;
}

const PAGE_TITLES: Record<NavPageId, string> = {
  overview: 'Overview Dashboard',
  inbox: 'Intelligent Inbox',
  processing: 'Order Processing Pipeline',
  matching: 'AI Matching Intelligence',
  approvals: 'Human Approval Center',
  customers: 'Customers & Credit Ledger',
  catalogue: 'Product Catalogue',
  inventory: 'Warehouse Inventory',
  audit: 'Activity & Audit Logs',
  settings: 'Operations & Engine Settings',
};

export function TopBar({
  activePage,
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  onNewRequestClick,
  semanticEngineMode,
}: TopBarProps) {
  return (
    <header className="h-16 bg-[#060913]/90 backdrop-blur-md border-b border-white/[0.08] px-4 lg:px-6 flex items-center justify-between gap-4 shrink-0 sticky top-0 z-30">
      {/* Zone 1: Page Context */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06]"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="font-display font-semibold text-base lg:text-lg text-white truncate">
            {PAGE_TITLES[activePage]}
          </h1>
        </div>
      </div>

      {/* Zone 2: Live Workspace Search */}
      <div className="hidden md:flex items-center flex-1 max-w-md relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search orders, customers, SKUs, Hindi aliases..."
          className="w-full pl-9 pr-4 py-2 text-sm bg-[#0B101E] border border-white/[0.08] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500/60 transition-colors"
        />
      </div>

      {/* Zone 3: Primary Action & Operator Profile */}
      <div className="flex items-center gap-4 shrink-0">
        <span className="hidden xl:inline text-xs text-slate-400 whitespace-nowrap">
          {semanticEngineMode}
        </span>

        <button
          type="button"
          onClick={onNewRequestClick}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium text-white bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 transition-all shadow-[0_0_20px_rgba(124,58,237,0.25)] whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Request</span>
        </button>

        <div className="hidden sm:flex items-center gap-2.5 pl-2 border-l border-white/[0.08]">
          <img
            src="/src/assets/images/avatar_ops_lead_1796363930441.jpg"
            alt="Arjun Mehta, Operations Director"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-full object-cover border border-white/15 bg-slate-800"
          />
          <div className="text-left leading-tight">
            <div className="text-xs font-medium text-slate-100 whitespace-nowrap">
              Arjun Mehta
            </div>
            <div className="text-[11px] text-slate-400 whitespace-nowrap">
              Ops Director
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
