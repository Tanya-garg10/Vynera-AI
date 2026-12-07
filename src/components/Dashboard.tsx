import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { NavPageId, resolveNavPage, Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { WorkspaceSkeleton } from './ui/Skeleton';
import { AnalyticsPage } from '../pages/AnalyticsPage';
import { ApprovalCenterPage } from '../pages/ApprovalCenterPage';
import { AuditLogsPage } from '../pages/AuditLogsPage';
import { CustomersPage } from '../pages/CustomersPage';
import { InboxPage } from '../pages/InboxPage';
import { MatchingPage } from '../pages/MatchingPage';
import { OrderProcessingPage } from '../pages/OrderProcessingPage';
import { OverviewPage } from '../pages/OverviewPage';
import { ProductsInventoryPage } from '../pages/ProductsInventoryPage';
import { SettingsPage } from '../pages/SettingsPage';
import {
  ApprovalStatus,
  BusinessPolicies,
  CustomerRecord,
  DemoScenarioSpec,
  ProductRecord,
  WorkspaceState,
} from '../types/vynera';
import { getOperatorSession } from '../utils/session';

interface ToastNotice {
  id: number;
  type: 'success' | 'error';
  message: string;
}

const ROUTE_FOR_PAGE: Record<NavPageId, string> = {
  overview: '/app/overview',
  inbox: '/app/inbox',
  orders: '/app/orders',
  intelligence: '/app/intelligence',
  approvals: '/app/approvals',
  customers: '/app/customers',
  products: '/app/products',
  analytics: '/app/analytics',
  activity: '/app/activity',
  settings: '/app/settings',
};

export function Dashboard() {
  const params = useParams();
  const navigate = useNavigate();
  const activePage = resolveNavPage(params['*']);
  const session = getOperatorSession();

  const [state, setState] = useState<WorkspaceState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [processingScenarioKey, setProcessingScenarioKey] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const navigateToPage = useCallback(
    (page: NavPageId) => {
      navigate(ROUTE_FOR_PAGE[page]);
    },
    [navigate]
  );

  const pushToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      if (!res.ok) throw new Error('Failed to load Vynera workspace state.');
      const data = (await res.json()) as WorkspaceState;
      setState(data);
      setLoadError(null);
      setSelectedWorkflowId((prev) => prev || data.workflows[0]?.id || null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to reach backend server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchState();
  }, [fetchState]);

  const handleProcessRequest = async (formData: FormData) => {
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/workflows/process', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Workflow processing failed.');
      await fetchState();
      setSelectedWorkflowId(data.workflow.id);
      navigateToPage('orders');
      pushToast('success', `Processed ${data.workflow.id} — Decision: ${data.workflow.agentDecision}`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRunDemoScenario = async (scenario: DemoScenarioSpec) => {
    setProcessingScenarioKey(scenario.key);
    try {
      const fd = new FormData();
      fd.append('channel', scenario.channel);
      fd.append('sourceLabel', scenario.title);
      fd.append('scenarioKey', scenario.key);
      if (scenario.mediaUrl) {
        fd.append('demoMediaPath', scenario.mediaUrl);
      } else {
        fd.append('textInput', scenario.previewText);
      }
      const res = await fetch('/api/workflows/process', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Scenario execution failed.');
      await fetchState();
      setSelectedWorkflowId(data.workflow.id);
      navigateToPage('orders');
      pushToast('success', `${scenario.title} -> ${data.workflow.agentDecision}`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Scenario failed.');
    } finally {
      setProcessingScenarioKey(null);
    }
  };

  const handleClarifyWorkflow = async (
    workflowId: string,
    payload: {
      clarificationText?: string;
      selectedProductByIndex?: Record<string, string>;
      selectedCustomerId?: string;
    }
  ) => {
    try {
      const res = await fetch(`/api/workflows/${workflowId}/clarify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Clarification failed.');
      await fetchState();
      pushToast('success', `Re-evaluated ${workflowId} -> ${data.workflow.agentDecision}`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Clarification error.');
    }
  };

  const handleApproveAction = async (
    workflowId: string,
    payload: {
      decision: ApprovalStatus;
      notes: string;
      editedReplyBody: string;
      sendImmediately: boolean;
    }
  ) => {
    try {
      const res = await fetch(`/api/workflows/${workflowId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Approval update failed.');
      await fetchState();
      pushToast('success', `Workflow ${workflowId}: ${payload.decision}`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Approval error.');
    }
  };

  const handleSendReply = async (workflowId: string) => {
    try {
      const res = await fetch(`/api/workflows/${workflowId}/send-reply`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to dispatch reply.');
      await fetchState();
      pushToast('success', `Dispatched customer reply for ${workflowId}`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Send reply blocked.');
    }
  };

  const handleAddCustomer = async (payload: Partial<CustomerRecord>) => {
    try {
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not add customer.');
      await fetchState();
      pushToast('success', `Added ${data.customer.companyName}`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to add customer.');
    }
  };

  const handleAddProduct = async (payload: Partial<ProductRecord>) => {
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not add SKU.');
      await fetchState();
      pushToast('success', `Added ${data.product.sku}`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to add product.');
    }
  };

  const handleUpdateStock = async (productId: string, stockAvailable: number) => {
    try {
      const res = await fetch(`/api/products/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stockAvailable }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update stock.');
      await fetchState();
      pushToast('success', `Updated ${data.product.sku} stock to ${data.product.stockAvailable}`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Stock update error.');
    }
  };

  const handleSavePolicies = async (patch: Partial<BusinessPolicies>) => {
    try {
      const res = await fetch('/api/policies', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error('Failed to save policies.');
      await fetchState();
      pushToast('success', 'Business policies & thresholds saved.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to save settings.');
    }
  };

  const handleResetWorkspace = async () => {
    try {
      const res = await fetch('/api/workspace/reset', { method: 'POST' });
      if (!res.ok) throw new Error('Reset failed.');
      await fetchState();
      setSelectedWorkflowId(null);
      pushToast('success', 'Demo workspace reset to initial seed.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Reset failed.');
    }
  };

  if (loading) {
    return <WorkspaceSkeleton />;
  }

  if (loadError || !state) {
    return (
      <div className="min-h-screen bg-[#050a08] flex items-center justify-center p-6">
        <div className="max-w-md w-full vynera-surface-elevated rounded-2xl p-7 text-center space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#f5f0e6]">
            Workspace Connection Error
          </h2>
          <p className="text-xs text-[#9a958a] leading-relaxed">
            {loadError || 'Unable to reach Vynera backend server.'}
          </p>
          <button
            type="button"
            onClick={fetchState}
            className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#c4f000] text-[#050a08]"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const pendingApprovalsCount = state.workflows.filter(
    (w) => w.approvalStatus === 'Pending Review'
  ).length;
  const lowStockCount = state.products.filter(
    (p) => p.stockAvailable - p.stockReserved <= p.reorderLevel
  ).length;

  return (
    <div className="min-h-screen bg-[#050a08] text-[#f5f0e6] flex">
      <Sidebar
        activePage={activePage}
        onNavigate={navigateToPage}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        pendingApprovalsCount={pendingApprovalsCount}
        lowStockCount={lowStockCount}
        inboxCount={state.workflows.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        companyName={session.company}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activePage={activePage}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNewRequestClick={() => navigateToPage('inbox')}
          semanticEngineMode={state.systemInfo.semanticEngineMode}
          geminiConfigured={state.systemInfo.geminiConfigured}
          session={session}
        />

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activePage === 'overview' && (
                <OverviewPage
                  state={state}
                  searchQuery={searchQuery}
                  session={session}
                  onNavigate={navigateToPage}
                  onSelectWorkflow={setSelectedWorkflowId}
                  onRunDemoScenario={handleRunDemoScenario}
                  processingScenarioKey={processingScenarioKey}
                />
              )}

              {activePage === 'inbox' && (
                <InboxPage
                  workflows={state.workflows}
                  demoScenarios={state.demoScenarios}
                  selectedWorkflowId={selectedWorkflowId}
                  onSelectWorkflow={setSelectedWorkflowId}
                  onProcessRequest={handleProcessRequest}
                  onRunDemoScenario={handleRunDemoScenario}
                  onNavigate={navigateToPage}
                  isSubmitting={isSubmitting}
                  processingScenarioKey={processingScenarioKey}
                />
              )}

              {activePage === 'orders' && (
                <OrderProcessingPage
                  workflows={state.workflows}
                  selectedWorkflowId={selectedWorkflowId}
                  onSelectWorkflow={setSelectedWorkflowId}
                  onClarifyWorkflow={handleClarifyWorkflow}
                  onNavigate={navigateToPage}
                />
              )}

              {activePage === 'intelligence' && (
                <MatchingPage
                  policies={state.policies}
                  semanticEngineMode={state.systemInfo.semanticEngineMode}
                />
              )}

              {activePage === 'approvals' && (
                <ApprovalCenterPage
                  workflows={state.workflows}
                  customers={state.customers}
                  products={state.products}
                  selectedWorkflowId={selectedWorkflowId}
                  onSelectWorkflow={setSelectedWorkflowId}
                  onApproveAction={handleApproveAction}
                  onSendReply={handleSendReply}
                />
              )}

              {activePage === 'customers' && (
                <CustomersPage
                  customers={state.customers}
                  workflows={state.workflows}
                  searchQuery={searchQuery}
                  onAddCustomer={handleAddCustomer}
                  onOpenOrder={(wfId) => {
                    setSelectedWorkflowId(wfId);
                    navigateToPage('orders');
                  }}
                />
              )}

              {activePage === 'products' && (
                <ProductsInventoryPage
                  products={state.products}
                  searchQuery={searchQuery}
                  onAddProduct={handleAddProduct}
                  onUpdateStock={handleUpdateStock}
                />
              )}

              {activePage === 'analytics' && <AnalyticsPage state={state} />}

              {activePage === 'activity' && (
                <AuditLogsPage
                  auditLogs={state.auditLogs}
                  searchQuery={searchQuery}
                  onOpenWorkflow={(wfId) => {
                    setSelectedWorkflowId(wfId);
                    navigateToPage('orders');
                  }}
                />
              )}

              {activePage === 'settings' && (
                <SettingsPage
                  policies={state.policies}
                  systemInfo={state.systemInfo}
                  session={session}
                  onSavePolicies={handleSavePolicies}
                  onResetWorkspace={handleResetWorkspace}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Toast Notifications */}
      <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-xs font-medium border shadow-2xl ${
                t.type === 'error'
                  ? 'bg-[#2a120a]/95 border-[#c44400]/50 text-[#f5f0e6]'
                  : 'bg-[#0c1510]/95 border-[#c4f000]/40 text-[#f5f0e6]'
              }`}
            >
              <span>{t.message}</span>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                aria-label="Dismiss notification"
                className="text-[#9a958a] hover:text-[#f5f0e6]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
