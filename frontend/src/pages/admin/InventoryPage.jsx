import { useCallback, useEffect, useMemo, useState } from "react";
import { getApiErrorMessage, productApi } from "../../api/adminApi";
import { IconSearch } from "../../components/admin/Icons";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/admin/StateViews";
import { StockStatusBadge } from "../../components/admin/StatusBadge";
import { useToast } from "../../context/contextObjects";
import { formatCurrency, getStockStatus } from "../../utils/adminHelpers";

export const InventoryPage = () => {
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Track inline stock edits keyed by `${productId}:${variantId}`
  const [draftStocks, setDraftStocks] = useState({});
  const [savingKey, setSavingKey] = useState(null);

  const fetchInventory = useCallback(async () => {
    try {
      const res = await productApi.getAll();
      setProducts(res?.data || []);
      setDraftStocks({});
      setError("");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load inventory."));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError("");
    await fetchInventory();
  }, [fetchInventory]);

  useEffect(() => {
    void Promise.resolve().then(fetchInventory);
  }, [fetchInventory]);

  const inventoryRows = useMemo(() => {
    const rows = [];
    for (const product of products) {
      for (const variant of product.variants || []) {
        rows.push({
          key: `${product._id}:${variant._id || variant.sku}`,
          product,
          variant,
          stockStatus: getStockStatus(variant.stock),
        });
      }
    }
    return rows;
  }, [products]);

  const summary = useMemo(() => {
    let inStock = 0;
    let lowStock = 0;
    let outOfStock = 0;
    for (const row of inventoryRows) {
      if (row.stockStatus === "in_stock") inStock++;
      else if (row.stockStatus === "low_stock") lowStock++;
      else outOfStock++;
    }
    return {
      total: inventoryRows.length,
      inStock,
      lowStock,
      outOfStock,
    };
  }, [inventoryRows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventoryRows.filter((row) => {
      const matchesSearch =
        !q ||
        row.product.name?.toLowerCase().includes(q) ||
        row.variant.sku?.toLowerCase().includes(q) ||
        row.variant.color?.toLowerCase().includes(q) ||
        row.variant.size?.toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === "all" || row.stockStatus === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [inventoryRows, search, statusFilter]);

  const handleStockInputChange = (key, value) => {
    setDraftStocks((prev) => ({ ...prev, [key]: value }));
  };

  const handleUpdateStock = async (row) => {
    const rawValue =
      draftStocks[row.key] !== undefined
        ? draftStocks[row.key]
        : String(row.variant.stock);

    const parsed = Number(rawValue);
    if (!Number.isInteger(parsed) || parsed < 0) {
      toast.error("Stock quantity must be a whole number (0 or greater).");
      return;
    }

    setSavingKey(row.key);
    try {
      const updatedVariants = (row.product.variants || []).map((v) => {
        const isTarget =
          (v._id && row.variant._id && v._id === row.variant._id) ||
          v.sku === row.variant.sku;
        return {
          _id: v._id,
          sku: v.sku,
          size: v.size,
          color: v.color,
          material: v.material,
          mrp: v.mrp,
          price: v.price,
          stock: isTarget ? parsed : v.stock,
        };
      });

      await productApi.update(row.product._id, { variants: updatedVariants });
      toast.success(`Updated stock for ${row.variant.sku} to ${parsed}`);
      await loadInventory();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update stock."));
    } finally {
      setSavingKey(null);
    }
  };

  if (loading) return <LoadingState label="Loading inventory..." />;
  if (error) return <ErrorState message={error} onRetry={loadInventory} />;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-nuvio-gold font-medium">
          Stock Control
        </p>
        <h1 className="font-serif text-3xl font-semibold text-nuvio-obsidian mt-1">
          Inventory
        </h1>
        <p className="text-sm text-nuvio-taupe mt-1">
          Monitor variant-level stock availability and update quantities in real time.
        </p>
      </div>

      {/* Summary Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white border border-nuvio-border p-4">
          <p className="text-xs uppercase tracking-wider text-nuvio-taupe">
            Total SKUs
          </p>
          <p className="font-serif text-2xl font-semibold text-nuvio-obsidian mt-1">
            {summary.total}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-nuvio-border p-4">
          <p className="text-xs uppercase tracking-wider text-emerald-700">
            In Stock
          </p>
          <p className="font-serif text-2xl font-semibold text-emerald-800 mt-1">
            {summary.inStock}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-nuvio-border p-4">
          <p className="text-xs uppercase tracking-wider text-amber-700">
            Low Stock (1–5)
          </p>
          <p className="font-serif text-2xl font-semibold text-amber-800 mt-1">
            {summary.lowStock}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-nuvio-border p-4">
          <p className="text-xs uppercase tracking-wider text-red-700">
            Out of Stock
          </p>
          <p className="font-serif text-2xl font-semibold text-red-800 mt-1">
            {summary.outOfStock}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white p-4 rounded-2xl border border-nuvio-border">
        <div className="relative">
          <IconSearch className="w-4 h-4 text-nuvio-taupe absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name, SKU, size, or color..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-nuvio-border bg-nuvio-ivory/40 text-sm focus:outline-none focus:border-nuvio-gold focus:bg-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-nuvio-border bg-nuvio-ivory/40 text-sm focus:outline-none focus:border-nuvio-gold focus:bg-white"
        >
          <option value="all">All Stock Statuses</option>
          <option value="in_stock">In Stock</option>
          <option value="low_stock">Low Stock</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>
      </div>

      {/* Inventory Table */}
      {filteredRows.length === 0 ? (
        <EmptyState
          title="No inventory items found"
          description="Try adjusting your search or stock status filter."
        />
      ) : (
        <div className="rounded-2xl bg-white border border-nuvio-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-nuvio-border bg-nuvio-ivory/70 text-[11px] uppercase tracking-wider text-nuvio-taupe">
                  <th className="py-3.5 px-4 font-medium">Product</th>
                  <th className="py-3.5 px-4 font-medium">Variant</th>
                  <th className="py-3.5 px-4 font-medium">SKU</th>
                  <th className="py-3.5 px-4 font-medium">Price / MRP</th>
                  <th className="py-3.5 px-4 font-medium">Status</th>
                  <th className="py-3.5 px-4 font-medium">Available Stock</th>
                  <th className="py-3.5 px-4 font-medium text-right">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nuvio-border text-sm">
                {filteredRows.map((row) => {
                  const { product, variant } = row;
                  const draftValue =
                    draftStocks[row.key] !== undefined
                      ? draftStocks[row.key]
                      : String(variant.stock);
                  const isDirty = Number(draftValue) !== Number(variant.stock);

                  return (
                    <tr
                      key={row.key}
                      className="hover:bg-nuvio-ivory/50 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {product.images?.[0] ? (
                            <img
                              src={product.images[0]}
                              alt={product.name}
                              className="h-10 w-10 rounded-lg object-cover border border-nuvio-border shrink-0"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-lg border border-nuvio-border bg-nuvio-alabaster flex items-center justify-center text-[10px] text-nuvio-taupe shrink-0">
                              No Img
                            </div>
                          )}
                          <span className="font-medium text-nuvio-obsidian">
                            {product.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-nuvio-taupe">
                        {[variant.size, variant.color, variant.material]
                          .filter(Boolean)
                          .join(" · ") || "Standard"}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs font-medium text-nuvio-charcoal">
                        {variant.sku}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-medium text-nuvio-obsidian">
                          {formatCurrency(variant.price)}
                        </span>
                        <span className="ml-1.5 text-xs text-nuvio-taupe line-through">
                          {formatCurrency(variant.mrp)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <StockStatusBadge stock={variant.stock} />
                      </td>
                      <td className="py-3.5 px-4">
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={draftValue}
                          onChange={(e) =>
                            handleStockInputChange(row.key, e.target.value)
                          }
                          aria-label={`Stock for ${variant.sku}`}
                          className="w-24 rounded-lg border border-nuvio-border px-2.5 py-1.5 text-sm focus:outline-none focus:border-nuvio-gold"
                        />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          disabled={!isDirty || savingKey === row.key}
                          onClick={() => handleUpdateStock(row)}
                          className="px-3 py-1.5 rounded-lg bg-nuvio-obsidian text-nuvio-ivory text-xs font-medium hover:bg-nuvio-charcoal transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          {savingKey === row.key ? "Saving..." : "Update"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
