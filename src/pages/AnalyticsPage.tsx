import { Info } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatInr } from '../components/StatusText';
import { WorkspaceState } from '../types/vynera';

interface AnalyticsPageProps {
  state: WorkspaceState;
}

export function AnalyticsPage({ state }: AnalyticsPageProps) {
  const { workflows, customers, products } = state;

  const totalValue = workflows.reduce((sum, w) => sum + w.estimatedOrderTotal, 0);
  const avgOrderValue = workflows.length > 0 ? totalValue / workflows.length : 0;

  const avgConfidence =
    workflows.length > 0
      ? Math.round(
          (workflows.reduce((sum, w) => sum + w.extracted.extractionConfidence, 0) /
            workflows.length) *
            100
        )
      : 0;

  const decisionBreakdown = [
    {
      name: 'Approved',
      value: workflows.filter((w) => w.agentDecision === 'Approved').length,
      color: '#c4f000',
    },
    {
      name: 'Partial',
      value: workflows.filter((w) => w.agentDecision === 'Partially Approved').length,
      color: '#9ad400',
    },
    {
      name: 'Clarify',
      value: workflows.filter((w) => w.agentDecision === 'Needs Clarification').length,
      color: '#8a9a7a',
    },
    {
      name: 'On Hold',
      value: workflows.filter((w) => w.agentDecision === 'On Hold').length,
      color: '#e8a800',
    },
    {
      name: 'Rejected',
      value: workflows.filter((w) => w.agentDecision === 'Rejected').length,
      color: '#e86400',
    },
  ].filter((d) => d.value > 0);

  const creditUtilization = customers.slice(0, 6).map((c) => ({
    name: c.companyName.split(' ')[0],
    utilization: Math.min(100, Math.round((c.outstandingBalance / c.creditLimit) * 100)),
    overdue: c.overdueDays,
  }));

  const stockHealth = products.slice(0, 8).map((p) => ({
    sku: p.sku.replace('SKU-', ''),
    free: Math.max(0, p.stockAvailable - p.stockReserved),
    reserved: p.stockReserved,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#0c1410] border border-[rgba(245,240,230,0.08)] text-xs text-[#9a958a]">
        <Info className="w-4 h-4 text-[#c4f000] shrink-0 mt-0.5" />
        <span>
          All charts and metrics below are computed directly from the active workspace database ({workflows.length} workflows, {customers.length} customers, {products.length} SKUs).
        </span>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="vynera-surface rounded-2xl p-5">
          <div className="text-xs text-[#9a958a]">Total Pipeline Value</div>
          <div className="font-display text-2xl font-semibold text-[#c4f000] mt-2 tabular-nums">
            {formatInr(totalValue)}
          </div>
          <div className="text-[11px] font-mono text-[#8a9a7a] mt-1">
            {workflows.length} active workflows
          </div>
        </div>

        <div className="vynera-surface rounded-2xl p-5">
          <div className="text-xs text-[#9a958a]">Average Order Value</div>
          <div className="font-display text-2xl font-semibold text-[#f5f0e6] mt-2 tabular-nums">
            {formatInr(avgOrderValue)}
          </div>
          <div className="text-[11px] font-mono text-[#8a9a7a] mt-1">Per processed request</div>
        </div>

        <div className="vynera-surface rounded-2xl p-5">
          <div className="text-xs text-[#9a958a]">Mean Extraction Confidence</div>
          <div className="font-display text-2xl font-semibold text-[#f5f0e6] mt-2 tabular-nums">
            {avgConfidence}%
          </div>
          <div className="text-[11px] font-mono text-[#8a9a7a] mt-1">
            Across all multimodal inputs
          </div>
        </div>

        <div className="vynera-surface rounded-2xl p-5">
          <div className="text-xs text-[#9a958a]">Total Credit Exposure</div>
          <div className="font-display text-2xl font-semibold text-[#e8a800] mt-2 tabular-nums">
            {formatInr(customers.reduce((acc, c) => acc + c.outstandingBalance, 0))}
          </div>
          <div className="text-[11px] font-mono text-[#8a9a7a] mt-1">
            Across {customers.length} B2B accounts
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* AI Decision Distribution */}
        <section className="vynera-surface rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#f5f0e6]">
              AI Decision Distribution
            </h3>
            <p className="text-xs text-[#8a9a7a]">
              Breakdown of deterministic policy outcomes across workflows
            </p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 items-center">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={decisionBreakdown}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {decisionBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0c1310',
                    border: '1px solid rgba(245,240,230,0.12)',
                    borderRadius: '10px',
                    color: '#f5f0e6',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="space-y-2.5">
              {decisionBreakdown.map((d) => (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: d.color }}
                    />
                    <span className="text-[#d4cfcc]">{d.name}</span>
                  </div>
                  <span className="font-mono text-[#f5f0e6]">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Customer Credit Utilization */}
        <section className="vynera-surface rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#f5f0e6]">
              Customer Credit Utilization (%)
            </h3>
            <p className="text-xs text-[#8a9a7a]">
              Outstanding balance relative to approved credit ceiling
            </p>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={creditUtilization}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,240,230,0.05)" vertical={false} />
              <XAxis dataKey="name" stroke="#8a9a7a" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#8a9a7a" fontSize={11} tickLine={false} axisLine={false} domain={[0, 100]} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0c1310',
                  border: '1px solid rgba(245,240,230,0.12)',
                  borderRadius: '10px',
                  color: '#f5f0e6',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="utilization" radius={[6, 6, 0, 0]} fill="#c4f000" />
            </BarChart>
          </ResponsiveContainer>
        </section>

        {/* Inventory Free vs Reserved */}
        <section className="lg:col-span-2 vynera-surface rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#f5f0e6]">
              Warehouse Stock Allocation (Free vs Reserved)
            </h3>
            <p className="text-xs text-[#8a9a7a]">
              Real-time physical units available vs human-approved reservations
            </p>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={stockHealth}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,240,230,0.05)" vertical={false} />
              <XAxis dataKey="sku" stroke="#8a9a7a" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#8a9a7a" fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0c1310',
                  border: '1px solid rgba(245,240,230,0.12)',
                  borderRadius: '10px',
                  color: '#f5f0e6',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="free" stackId="a" fill="#c4f000" radius={[0, 0, 0, 0]} name="Free Stock" />
              <Bar dataKey="reserved" stackId="a" fill="#e8a800" radius={[6, 6, 0, 0]} name="Reserved" />
            </BarChart>
          </ResponsiveContainer>
        </section>
      </div>
    </div>
  );
}
