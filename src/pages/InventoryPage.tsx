import { AlertTriangle, Minus, Plus } from 'lucide-react';
import { ProductRecord } from '../types/vynera';

interface InventoryPageProps {
  products: ProductRecord[];
  searchQuery: string;
  onUpdateStock: (productId: string, stockAvailable: number) => Promise<void>;
}

export function InventoryPage({
  products,
  searchQuery,
  onUpdateStock,
}: InventoryPageProps) {
  const filtered = products.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.warehouseLocation.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-lg font-semibold text-[#f5f0e6]">
          Warehouse Inventory & Stock Reservations
        </h2>
        <p className="text-xs text-[#9a958a] mt-0.5">
          Real-time physical stock, human-approved reservations, and low-stock reorder thresholds.
        </p>
      </div>

      <section className="rounded-xl bg-[#0d1210] border border-[rgba(245,240,230,0.08)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[rgba(245,240,230,0.08)] text-xs text-[#9a958a]">
                <th className="py-3 px-4 font-medium">SKU & Location</th>
                <th className="py-3 px-4 font-medium text-right">Physical Stock</th>
                <th className="py-3 px-4 font-medium text-right">Reserved</th>
                <th className="py-3 px-4 font-medium text-right">Free to Promise</th>
                <th className="py-3 px-4 font-medium text-right">Reorder At</th>
                <th className="py-3 px-4 font-medium text-right">Quick Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(245,240,230,0.06)] text-sm">
              {filtered.map((p) => {
                const free = Math.max(0, p.stockAvailable - p.stockReserved);
                const isLow = free <= p.reorderLevel;
                return (
                  <tr key={p.id} className="hover:bg-[rgba(245,240,230,0.02)]">
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#f5f0e6]">{p.name}</div>
                      <div className="text-xs font-mono text-[#9a958a]">
                        {p.sku} · {p.warehouseLocation}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-[#d4cfcc] tabular-nums">
                      {p.stockAvailable} {p.unit}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-[#e8a800] tabular-nums">
                      {p.stockReserved}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          isLow ? 'text-[#c44400] font-semibold' : 'text-[#7ab800]'
                        }`}
                      >
                        {isLow && <AlertTriangle className="w-3.5 h-3.5" />}
                        {free} {p.unit}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-[#9a958a] tabular-nums">
                      {p.reorderLevel}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateStock(p.id, Math.max(0, p.stockAvailable - 10))}
                          aria-label={`Decrease stock for ${p.name}`}
                          className="p-1.5 rounded bg-[rgba(245,240,230,0.05)] hover:bg-[rgba(245,240,230,0.1)] text-[#9a958a] border border-[rgba(245,240,230,0.08)]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateStock(p.id, p.stockAvailable + 10)}
                          aria-label={`Increase stock for ${p.name}`}
                          className="p-1.5 rounded bg-[rgba(245,240,230,0.05)] hover:bg-[rgba(245,240,230,0.1)] text-[#9a958a] border border-[rgba(245,240,230,0.08)]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
