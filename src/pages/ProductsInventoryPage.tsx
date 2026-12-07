import {
  AlertTriangle,
  Boxes,
  Droplets,
  Flame,
  Minus,
  Package,
  Plus,
  Search,
  Wheat,
} from 'lucide-react';
import { useState } from 'react';
import { formatInr } from '../components/StatusText';
import { Modal } from '../components/ui/ModalDrawer';
import { ProductRecord } from '../types/vynera';

interface ProductsInventoryPageProps {
  products: ProductRecord[];
  searchQuery: string;
  onAddProduct: (payload: Partial<ProductRecord>) => Promise<void>;
  onUpdateStock: (productId: string, stockAvailable: number) => Promise<void>;
}

function ProductThumbnail({ category }: { category: string }) {
  const c = category.toLowerCase();
  const Icon = c.includes('oil')
    ? Droplets
    : c.includes('spice') || c.includes('masala')
    ? Flame
    : c.includes('grain') || c.includes('flour') || c.includes('rice')
    ? Wheat
    : Package;

  return (
    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#c4f000]/16 via-[#8a9a7a]/10 to-[#050a08] border border-[#c4f000]/25 flex items-center justify-center shrink-0">
      <Icon className="w-5 h-5 text-[#c4f000]" />
    </div>
  );
}

export function ProductsInventoryPage({
  products,
  searchQuery,
  onAddProduct,
  onUpdateStock,
}: ProductsInventoryPageProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'low'>('all');
  const [localSearch, setLocalSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState('Staples & Grains');
  const [unit, setUnit] = useState('bag');
  const [unitPrice, setUnitPrice] = useState('450');
  const [moq, setMoq] = useState('5');
  const [stockAvailable, setStockAvailable] = useState('60');
  const [aliases, setAliases] = useState('');

  const lowStockCount = products.filter(
    (p) => p.stockAvailable - p.stockReserved <= p.reorderLevel
  ).length;

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filtered = products.filter((p) => {
    const free = Math.max(0, p.stockAvailable - p.stockReserved);
    if (filterMode === 'low' && free > p.reorderLevel) return false;
    if (!combinedQuery) return true;
    return (
      p.name.toLowerCase().includes(combinedQuery) ||
      p.sku.toLowerCase().includes(combinedQuery) ||
      p.brand.toLowerCase().includes(combinedQuery) ||
      p.category.toLowerCase().includes(combinedQuery) ||
      p.aliases.some((a) => a.toLowerCase().includes(combinedQuery))
    );
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onAddProduct({
      sku,
      name,
      brand,
      category,
      unit,
      unitPrice: Number(unitPrice) || 100,
      moq: Number(moq) || 1,
      stockAvailable: Number(stockAvailable) || 50,
      aliases: aliases
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setSku('');
    setName('');
    setBrand('');
    setAliases('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="vynera-surface rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#f5f0e6]">
            Products & Warehouse Inventory ({filtered.length} SKUs)
          </h2>
          <p className="text-xs text-[#9a958a] mt-0.5">
            Master SKU catalogue with Hindi/trade aliases, unit pricing, stock reservations, and reorder alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#8a9a7a] absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search SKU, name, Hindi alias..."
              className="pl-8 pr-3 py-2 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.09)] text-xs text-[#f5f0e6] placeholder:text-[#6a6560] focus:outline-none focus:border-[#c4f000]/45"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#c4f000] hover:bg-[#b2dc00] text-[#050a08] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add SKU</span>
          </button>
        </div>
      </section>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilterMode('all')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium ${
            filterMode === 'all'
              ? 'bg-[#c4f000] text-[#050a08] font-semibold'
              : 'bg-[#0b120e] text-[#9a958a] border border-[rgba(245,240,230,0.08)]'
          }`}
        >
          <Boxes className="w-3.5 h-3.5" />
          <span>All SKUs ({products.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setFilterMode('low')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium ${
            filterMode === 'low'
              ? 'bg-[#e86400] text-[#050a08] font-semibold'
              : 'bg-[#0b120e] text-[#e86400] border border-[#c44400]/30'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Low Stock Alerts ({lowStockCount})</span>
        </button>
      </div>

      {/* Product Cards Grid */}
      {filtered.length === 0 ? (
        <div className="vynera-surface rounded-2xl p-12 text-center space-y-2">
          <p className="text-sm font-medium text-[#f5f0e6]">No SKUs match your filter</p>
          <p className="text-xs text-[#9a958a]">Try switching to All SKUs or clearing search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((p) => {
            const free = Math.max(0, p.stockAvailable - p.stockReserved);
            const isLow = free <= p.reorderLevel;

            return (
              <div
                key={p.id}
                className={`vynera-surface rounded-2xl p-5 space-y-4 flex flex-col justify-between ${
                  isLow ? 'border-[#c44400]/40' : ''
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3.5">
                    <ProductThumbnail category={p.category} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-[#c4f000]">{p.sku}</span>
                        {isLow && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#c44400]/15 border border-[#c44400]/35 text-[10px] font-mono text-[#e86400]">
                            <AlertTriangle className="w-3 h-3" />
                            LOW STOCK
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-semibold text-[#f5f0e6] mt-0.5 leading-snug">
                        {p.name}
                      </h3>
                      <div className="text-[11px] text-[#8a9a7a] mt-0.5">
                        {p.brand} · {p.category} · {p.warehouseLocation}
                      </div>
                    </div>
                  </div>

                  {/* Alternative Hindi / Trade Aliases */}
                  <div className="flex flex-wrap gap-1.5">
                    {p.aliases.slice(0, 4).map((alias) => (
                      <span
                        key={alias}
                        className="px-2 py-0.5 rounded-md bg-[#050a08] border border-[rgba(245,240,230,0.07)] text-[10px] text-[#d4cfcc]"
                      >
                        {alias}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-[rgba(245,240,230,0.07)]">
                  <div className="grid grid-cols-3 gap-2 text-center bg-[#050a08] rounded-xl p-2.5 border border-[rgba(245,240,230,0.06)]">
                    <div>
                      <div className="text-[10px] text-[#8a9a7a]">Price</div>
                      <div className="font-mono text-xs font-semibold text-[#c4f000] mt-0.5">
                        {formatInr(p.unitPrice)}/{p.unit}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#8a9a7a]">Free Stock</div>
                      <div
                        className={`font-mono text-xs font-semibold mt-0.5 ${
                          isLow ? 'text-[#e86400]' : 'text-[#f5f0e6]'
                        }`}
                      >
                        {free} {p.unit}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#8a9a7a]">Reserved / MOQ</div>
                      <div className="font-mono text-xs text-[#d4cfcc] mt-0.5">
                        {p.stockReserved} / {p.moq}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-[#8a9a7a]">
                      Physical: {p.stockAvailable} · Reorder @{p.reorderLevel}
                    </span>
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateStock(p.id, Math.max(0, p.stockAvailable - 10))}
                        aria-label={`Decrease stock for ${p.name}`}
                        className="p-1.5 rounded-lg bg-[#050a08] hover:bg-[rgba(245,240,230,0.08)] text-[#d4cfcc] border border-[rgba(245,240,230,0.1)]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateStock(p.id, p.stockAvailable + 10)}
                        aria-label={`Increase stock for ${p.name}`}
                        className="p-1.5 rounded-lg bg-[#050a08] hover:bg-[#c4f000]/15 text-[#c4f000] border border-[rgba(245,240,230,0.1)]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add SKU Modal */}
      <Modal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Master Product SKU"
        subtitle="Indexed with Hindi & trade aliases for semantic matching."
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            required
            placeholder="SKU Code (e.g. SKU-MD-1KG)"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6]"
          />
          <input
            required
            placeholder="Product Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6]"
          />
          <input
            placeholder="Brand"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6]"
          />
          <input
            placeholder="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6]"
          />
          <input
            placeholder="Unit (bag, tin, pkt, box)"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6]"
          />
          <input
            type="number"
            placeholder="Unit Price (INR)"
            value={unitPrice}
            onChange={(e) => setUnitPrice(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6]"
          />
          <input
            type="number"
            placeholder="MOQ"
            value={moq}
            onChange={(e) => setMoq(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6]"
          />
          <input
            type="number"
            placeholder="Initial Stock"
            value={stockAvailable}
            onChange={(e) => setStockAvailable(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6]"
          />
          <input
            placeholder="Hindi/Trade Aliases (comma separated)"
            value={aliases}
            onChange={(e) => setAliases(e.target.value)}
            className="sm:col-span-2 px-3.5 py-2.5 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.1)] text-sm text-[#f5f0e6]"
          />
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 rounded-xl text-xs text-[#9a958a]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#c4f000] text-[#050a08]"
            >
              Add to Catalogue
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
