import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import { NavPageId, Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ApprovalCenterPage } from './pages/ApprovalCenterPage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { CataloguePage } from './pages/CataloguePage';
import { CustomersPage } from './pages/CustomersPage';
import { InboxPage } from './pages/InboxPage';
import { InventoryPage } from './pages/InventoryPage';
import { MatchingPage } from './pages/MatchingPage';
import { OrderProcessingPage } from './pages/OrderProcessingPage';
import { OverviewPage } from './pages/OverviewPage';
import { SettingsPage } from './pages/SettingsPage';
import {
  ApprovalStatus,
  BusinessPolicies,
  CustomerRecord,
  DemoScenarioSpec,
  ProductRecord,
  WorkspaceState,
} from './types/vynera';

interface ToastNotice {
  id: number;
  type: 'success' | 'error';
  message: string;
}

export default function App() {
  const [state, setState] = useState<WorkspaceState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activePage, setActivePage] = useState<NavPageId>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [processingScenarioKey, setProcessingScenarioKey] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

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
      setActivePage('processing');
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
      setActivePage('processing');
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
    return (
      <div className="min-h-screen bg-[#060913] flex items-center justify-center p-6">
        <div className="space-y-3 text-center">
          <div className="w-10 h-10 mx-auto rounded-lg bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center font-display font-bold text-white">
            V
          </div>
          <div className="text-sm text-slate-300">Loading Vynera AI Workspace...</div>
        </div>
      </div>
    );
  }

  if (loadError || !state) {
    return (
      <div className="min-h-screen bg-[#060913] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-xl bg-[#0B101E] border border-rose-500/30 p-6 text-center space-y-3">
          <h2 className="font-display text-lg font-semibold text-white">Connection Error</h2>
          <p className="text-xs text-slate-400">{loadError || 'Unable to load workspace.'}</p>
          <button
            type="button"
            onClick={fetchState}
            className="px-4 py-2 rounded-lg text-xs font-medium bg-violet-600 text-white"
          >
            Retry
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
    <div className="min-h-screen bg-[#060913] text-slate-100 flex">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        pendingApprovalsCount={pendingApprovalsCount}
        lowStockCount={lowStockCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activePage={activePage}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNewRequestClick={() => setActivePage('inbox')}
          semanticEngineMode={state.systemInfo.semanticEngineMode}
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
                  onNavigate={setActivePage}
                  onSelectWorkflow={setSelectedWorkflowId}
                  onRunDemoScenario={handleRunDemoScenario}
                  processingScenarioKey={processingScenarioKey}
                />
              )}

              {activePage === 'inbox' && (
                <InboxPage
                  workflows={state.workflows}
                  demoScenarios={state.demoScenarios}
                  onProcessRequest={handleProcessRequest}
                  onRunDemoScenario={handleRunDemoScenario}
                  onOpenWorkflow={(id) => {
                    setSelectedWorkflowId(id);
                    setActivePage('processing');
                  }}
                  isSubmitting={isSubmitting}
                  processingScenarioKey={processingScenarioKey}
                />
              )}

              {activePage === 'processing' && (
                <OrderProcessingPage
                  workflows={state.workflows}
                  selectedWorkflowId={selectedWorkflowId}
                  onSelectWorkflow={setSelectedWorkflowId}
                  onClarifyWorkflow={handleClarifyWorkflow}
                  onNavigate={setActivePage}
                />
              )}

              {activePage === 'matching' && (
                <MatchingPage
                  policies={state.policies}
                  semanticEngineMode={state.systemInfo.semanticEngineMode}
                />
              )}

              {activePage === 'approvals' && (
                <ApprovalCenterPage
                  workflows={state.workflows}
                  selectedWorkflowId={selectedWorkflowId}
                  onSelectWorkflow={setSelectedWorkflowId}
                  onApproveAction={handleApproveAction}
                  onSendReply={handleSendReply}
                />
              )}

              {activePage === 'customers' && (
                <CustomersPage
                  customers={state.customers}
                  searchQuery={searchQuery}
                  onAddCustomer={handleAddCustomer}
                />
              )}

              {activePage === 'catalogue' && (
                <CataloguePage
                  products={state.products}
                  searchQuery={searchQuery}
                  onAddProduct={handleAddProduct}
                />
              )}

              {activePage === 'inventory' && (
                <InventoryPage
                  products={state.products}
                  searchQuery={searchQuery}
                  onUpdateStock={handleUpdateStock}
                />
              )}

              {activePage === 'audit' && (
                <AuditLogsPage
                  auditLogs={state.auditLogs}
                  searchQuery={searchQuery}
                  onOpenWorkflow={(wfId) => {
                    setSelectedWorkflowId(wfId);
                    setActivePage('processing');
                  }}
                />
              )}

              {activePage === 'settings' && (
                <SettingsPage
                  policies={state.policies}
                  systemInfo={state.systemInfo}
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
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-lg text-xs font-medium border shadow-lg ${
              t.type === 'error'
                ? 'bg-rose-950/95 border-rose-500/40 text-rose-100'
                : 'bg-[#0E1528]/95 border-cyan-500/40 text-slate-100'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
