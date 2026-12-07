import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { formatInr } from '../components/StatusText';
import { ProductRecord } from '../types/vynera';

interface CataloguePageProps {
  products: ProductRecord[];
  searchQuery: string;
  onAddProduct: (payload: Partial<ProductRecord>) => Promise<void>;
}

export function CataloguePage({
  products,
  searchQuery,
  onAddProduct,
}: CataloguePageProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState('Staples & Grains');
  const [unit, setUnit] = useState('bag');
  const [unitPrice, setUnitPrice] = useState('450');
  const [moq, setMoq] = useState('5');
  const [stockAvailable, setStockAvailable] = useState('60');
  const [aliases, setAliases] = useState('');

  const filtered = products.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.aliases.some((a) => a.toLowerCase().includes(q))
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
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#f5f0e6]">
            Master Product Catalogue ({filtered.length} SKUs)
          </h2>
          <p className="text-xs text-[#9a958a]400 mt-0.5">
            Indexed with Hindi, Hinglish, and colloquial trade aliases for semantic entity matching.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(!showAdd)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-gradient-to-r from-[#c4f000]/600 to-[#c4f000]/600 text-[#f5f0e6] whitespace-nowrap"
        >
          {showAdd ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showAdd ? 'Cancel' : 'Add SKU'}</span>
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-[#0d1210] border border-[#c4f000]/500/30 p-5 grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <input
            required
            placeholder="SKU Code (e.g. SKU-MD-1KG)"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[#050a08] border border-[rgba(245,240,230,0.08)]0.08] text-sm text-[#f5f0e6]"
          />
          <input
            required
            placeholder="Product Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[#050a08] border border-[rgba(245,240,230,0.08)]0.08] text-sm text-[#f5f0e6]"
          />
          <input
            placeholder="Brand"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[#050a08] border border-[rgba(245,240,230,0.08)]0.08] text-sm text-[#f5f0e6]"
          />
          <input
            placeholder="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[#050a08] border border-[rgba(245,240,230,0.08)]0.08] text-sm text-[#f5f0e6]"
          />
          <input
            placeholder="Unit (bag, tin, pkt, box)"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[#050a08] border border-[rgba(245,240,230,0.08)]0.08] text-sm text-[#f5f0e6]"
          />
          <input
            type="number"
            placeholder="Unit Price (INR)"
            value={unitPrice}
            onChange={(e) => setUnitPrice(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[#050a08] border border-[rgba(245,240,230,0.08)]0.08] text-sm text-[#f5f0e6]"
          />
          <input
            type="number"
            placeholder="MOQ"
            value={moq}
            onChange={(e) => setMoq(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[#050a08] border border-[rgba(245,240,230,0.08)]0.08] text-sm text-[#f5f0e6]"
          />
          <input
            type="number"
            placeholder="Initial Stock"
            value={stockAvailable}
            onChange={(e) => setStockAvailable(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[#050a08] border border-[rgba(245,240,230,0.08)]0.08] text-sm text-[#f5f0e6]"
          />
          <input
            placeholder="Hindi/Trade Aliases (comma separated)"
            value={aliases}
            onChange={(e) => setAliases(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[#050a08] border border-[rgba(245,240,230,0.08)]0.08] text-sm text-[#f5f0e6]"
          />
          <div className="md:col-span-3 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-xs font-medium bg-[#c4f000]/600 hover:bg-[#c4f000]/500 text-[#f5f0e6]"
            >
              Add to Catalogue
            </button>
          </div>
        </form>
      )}

      <section className="rounded-xl bg-[#0d1210] border border-[rgba(245,240,230,0.08)]0.08] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[rgba(245,240,230,0.08)]0.08] text-xs text-[#9a958a]400">
                <th className="py-3 px-4 font-medium">SKU & Product</th>
                <th className="py-3 px-4 font-medium">Hindi & Trade Aliases</th>
                <th className="py-3 px-4 font-medium text-right">Unit Price</th>
                <th className="py-3 px-4 font-medium text-right">MOQ</th>
                <th className="py-3 px-4 font-medium text-right">GST</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-[#f5f0e6]">{p.name}</div>
                    <div className="text-xs font-mono text-[#9a958a]400">
                      {p.sku} · {p.brand} · {p.category}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#9a958a]300 max-w-md">
                    {p.aliases.join(', ')}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs text-[#c4f000]/300 tabular-nums whitespace-nowrap">
                    {formatInr(p.unitPrice)} / {p.unit}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs text-[#9a958a]300 tabular-nums">
                    {p.moq} {p.unit}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs text-[#9a958a]400 tabular-nums">
                    {p.gstRate}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
