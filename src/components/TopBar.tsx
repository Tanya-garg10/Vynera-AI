import { Menu, Plus, Search, Sparkles } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { OperatorSession } from '../utils/session';
import { NavPageId } from './Sidebar';

interface TopBarProps {
  activePage: NavPageId;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenMobileMenu: () => void;
  onNewRequestClick: () => void;
  semanticEngineMode: string;
  geminiConfigured: boolean;
  session: OperatorSession;
}

const PAGE_META: Record<NavPageId, { title: string; subtitle: string }> = {
  overview: {
    title: 'Operations Command',
    subtitle: 'Live business intake, pipeline state & human controls',
  },
  inbox: {
    title: 'Intelligent Inbox',
    subtitle: 'Multimodal capture across WhatsApp, voice, slips & PDFs',
  },
  orders: {
    title: 'Orders & Extraction',
    subtitle: 'Structured line items, business rules & clarification loop',
  },
  intelligence: {
    title: 'AI Intelligence',
    subtitle: 'Superlinked SIE multi-space matching & ambiguity guardrails',
  },
  approvals: {
    title: 'Approval Center',
    subtitle: 'Human sign-off before stock reservation & commitments',
  },
  customers: {
    title: 'Customer Intelligence',
    subtitle: 'B2B accounts, regional aliases, credit limits & overdue ledger',
  },
  products: {
    title: 'Products & Inventory',
    subtitle: 'Master SKU catalogue, Hindi aliases & live stock alerts',
  },
  analytics: {
    title: 'Business Analytics',
    subtitle: 'Real-time operational metrics computed from workspace records',
  },
  activity: {
    title: 'Activity Logs',
    subtitle: 'Chronological audit timeline of AI & operator actions',
  },
  settings: {
    title: 'Workspace Settings',
    subtitle: 'Business policies, AI engines, integrations & operator controls',
  },
};

export function TopBar({
  activePage,
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  onNewRequestClick,
  semanticEngineMode,
  geminiConfigured,
  session,
}: TopBarProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const meta = PAGE_META[activePage];

  return (
    <header className="h-16 bg-[#050a08]/90 backdrop-blur-xl border-b border-[rgba(245,240,230,0.08)] px-4 lg:px-6 flex items-center justify-between gap-4 shrink-0 sticky top-0 z-30">
      {/* Left: Page Context */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-lg text-[#9a958a] hover:text-[#f5f0e6] hover:bg-[rgba(245,240,230,0.06)]"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="font-display font-semibold text-base lg:text-lg text-[#f5f0e6] truncate leading-tight">
            {meta.title}
          </h1>
          <p className="hidden sm:block text-[11px] text-[#8a9a7a] truncate">
            {meta.subtitle}
          </p>
        </div>
      </div>

      {/* Center: Live Workspace Search */}
      <div className="hidden md:flex items-center flex-1 max-w-md relative">
        <Search className="w-4 h-4 text-[#8a9a7a] absolute left-3 pointer-events-none" />
        <input
          ref={searchInputRef}
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search orders, customers, SKUs, Hindi aliases..."
          aria-label="Search workspace"
          className="w-full pl-9 pr-14 py-2 text-xs bg-[#0c1310] border border-[rgba(245,240,230,0.09)] rounded-xl text-[#f5f0e6] placeholder:text-[#6a6560] focus:outline-none focus:border-[#c4f000]/45 transition-colors"
        />
        {searchQuery ? (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2.5 text-[10px] font-mono text-[#9a958a] hover:text-[#f5f0e6] px-1.5 py-0.5 rounded bg-[rgba(245,240,230,0.06)]"
          >
            CLR
          </button>
        ) : (
          <kbd className="hidden lg:inline-flex items-center gap-0.5 absolute right-2.5 px-1.5 py-0.5 rounded bg-[rgba(245,240,230,0.05)] border border-[rgba(245,240,230,0.08)] text-[10px] font-mono text-[#8a9a7a]">
            ⌘K
          </kbd>
        )}
      </div>

      {/* Right: Engine Pill, Primary Action & Operator */}
      <div className="flex items-center gap-3 shrink-0">
        <div
          title={semanticEngineMode}
          className="hidden xl:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0d1410] border border-[rgba(245,240,230,0.08)] text-[11px] text-[#d4cfcc]"
        >
          <Sparkles
            className={`w-3.5 h-3.5 ${geminiConfigured ? 'text-[#c4f000]' : 'text-[#e8a800]'}`}
          />
          <span className="max-w-[190px] truncate">{semanticEngineMode}</span>
        </div>

        <button
          type="button"
          onClick={onNewRequestClick}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#050a08] bg-[#c4f000] hover:bg-[#b5df00] transition-all shadow-[0_0_24px_rgba(196,240,0,0.2)] whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Request</span>
        </button>

        <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-[rgba(245,240,230,0.08)]">
          <img
            src="/src/assets/images/avatar_ops_lead_1796363930441.jpg"
            alt={session.name}
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-full object-cover border border-[#c4f000]/30 bg-[#0d1210]"
          />
          <div className="text-left leading-tight">
            <div className="text-xs font-medium text-[#f5f0e6] whitespace-nowrap">
              {session.name}
            </div>
            <div className="text-[10px] text-[#8a9a7a] whitespace-nowrap">
              {session.mode === 'demo' ? 'Demo · ' : ''}
              {session.role}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
