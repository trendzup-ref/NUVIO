import { useCallback, useEffect, useMemo, useState } from "react";
import {
  categoryApi,
  getApiErrorMessage,
  productApi,
} from "../../api/adminApi";
import { ConfirmDialog } from "../../components/admin/ConfirmDialog";
import {
  IconEdit,
  IconEye,
  IconPlus,
  IconSearch,
  IconTrash,
} from "../../components/admin/Icons";
import { Modal } from "../../components/admin/Modal";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/admin/StateViews";
import {
  ActiveBadge,
  StockStatusBadge,
} from "../../components/admin/StatusBadge";
import { useToast } from "../../context/contextObjects";
import { LOW_STOCK_THRESHOLD, formatCurrency } from "../../utils/adminHelpers";

const createEmptyVariant = () => ({
  sku: "",
  size: "",
  color: "",
  material: "",
  mrp: "",
  price: "",
  stock: "0",
});

const INITIAL_FORM = {
  name: "",
  description: "",
  category: "",
  imagesText: "",
  isFeatured: false,
  variants: [createEmptyVariant()],
};

export const ProductsPage = () => {
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");

  // Modal & Form states
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // Details modal
  const [viewingProduct, setViewingProduct] = useState(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [prodRes, catRes] = await Promise.all([
        productApi.getAll(),
        categoryApi.getAll(),
      ]);
      setProducts(prodRes?.data || []);
      setCategories(catRes?.data || []);
      setError("");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load products."));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    await fetchData();
  }, [fetchData]);

  useEffect(() => {
    void Promise.resolve().then(fetchData);
  }, [fetchData]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSearch =
        !q ||
        p.name?.toLowerCase().includes(q) ||
        p.variants?.some((v) => v.sku?.toLowerCase().includes(q));

      const catId = p.category?._id || p.category;
      const matchesCategory =
        categoryFilter === "all" || catId === categoryFilter;

      const totalStock = (p.variants || []).reduce(
        (sum, v) => sum + (Number(v.stock) || 0),
        0
      );
      const hasLowStock = (p.variants || []).some(
        (v) => Number(v.stock) > 0 && Number(v.stock) <= LOW_STOCK_THRESHOLD
      );
      const hasOutOfStock = (p.variants || []).some(
        (v) => Number(v.stock) <= 0
      );

      let matchesStock = true;
      if (stockFilter === "in_stock") matchesStock = totalStock > LOW_STOCK_THRESHOLD;
      if (stockFilter === "low_stock") matchesStock = hasLowStock;
      if (stockFilter === "out_of_stock") matchesStock = hasOutOfStock;

      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [products, search, categoryFilter, stockFilter]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm({
      ...INITIAL_FORM,
      category: categories[0]?._id || "",
      variants: [createEmptyVariant()],
    });
    setFormError("");
    setFormOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setForm({
      name: product.name || "",
      description: product.description || "",
      category: product.category?._id || product.category || "",
      imagesText: (product.images || []).join("\n"),
      isFeatured: Boolean(product.isFeatured),
      variants:
        product.variants?.length > 0
          ? product.variants.map((v) => ({
              _id: v._id,
              sku: v.sku || "",
              size: v.size || "",
              color: v.color || "",
              material: v.material || "",
              mrp: String(v.mrp ?? ""),
              price: String(v.price ?? ""),
              stock: String(v.stock ?? 0),
            }))
          : [createEmptyVariant()],
    });
    setFormError("");
    setFormOpen(true);
  };

  const handleVariantChange = (idx, field, value) => {
    setForm((prev) => {
      const updated = [...prev.variants];
      updated[idx] = { ...updated[idx], [field]: value };
      return { ...prev, variants: updated };
    });
  };

  const addVariantRow = () => {
    setForm((prev) => ({
      ...prev,
      variants: [...prev.variants, createEmptyVariant()],
    }));
  };

  const removeVariantRow = (idx) => {
    setForm((prev) => {
      if (prev.variants.length <= 1) return prev;
      return {
        ...prev,
        variants: prev.variants.filter((_, i) => i !== idx),
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!form.name.trim() || !form.description.trim() || !form.category) {
      setFormError("Product name, description, and category are required.");
      return;
    }

    const parsedVariants = [];
    for (let i = 0; i < form.variants.length; i++) {
      const v = form.variants[i];
      const sku = v.sku.trim().toUpperCase();
      const mrp = Number(v.mrp);
      const price = Number(v.price);
      const stock = Number(v.stock);

      if (!sku) {
        setFormError(`Variant ${i + 1}: SKU is required.`);
        return;
      }
      if (Number.isNaN(mrp) || mrp < 0 || Number.isNaN(price) || price < 0) {
        setFormError(`Variant ${i + 1}: Valid MRP and Selling Price are required.`);
        return;
      }
      if (price > mrp) {
        setFormError(`Variant ${i + 1}: Selling price cannot exceed MRP.`);
        return;
      }
      if (!Number.isInteger(stock) || stock < 0) {
        setFormError(`Variant ${i + 1}: Stock must be a whole number >= 0.`);
        return;
      }

      parsedVariants.push({
        ...(v._id ? { _id: v._id } : {}),
        sku,
        size: v.size.trim() || undefined,
        color: v.color.trim() || undefined,
        material: v.material.trim() || undefined,
        mrp,
        price,
        stock,
      });
    }

    const images = form.imagesText
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category,
      images,
      isFeatured: form.isFeatured,
      variants: parsedVariants,
    };

    setSaving(true);
    try {
      if (editingProduct) {
        await productApi.update(editingProduct._id, payload);
        toast.success("Product updated successfully");
      } else {
        await productApi.create(payload);
        toast.success("Product created successfully");
      }
      setFormOpen(false);
      await loadData();
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Failed to save product."));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await productApi.delete(deleteTarget._id);
      toast.success(`"${deleteTarget.name}" deactivated successfully`);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to delete product."));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingState label="Loading products..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-nuvio-gold font-medium">
            Catalog
          </p>
          <h1 className="font-serif text-3xl font-semibold text-nuvio-obsidian mt-1">
            Products
          </h1>
          <p className="text-sm text-nuvio-taupe mt-1">
            Manage luxury products, pricing, images, and SKU variants.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-nuvio-obsidian text-nuvio-ivory text-sm font-medium hover:bg-nuvio-charcoal transition-colors cursor-pointer self-start sm:self-auto"
        >
          <IconPlus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-4 rounded-2xl border border-nuvio-border">
        <div className="relative">
          <IconSearch className="w-4 h-4 text-nuvio-taupe absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name or SKU..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-nuvio-border bg-nuvio-ivory/40 text-sm focus:outline-none focus:border-nuvio-gold focus:bg-white"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-nuvio-border bg-nuvio-ivory/40 text-sm focus:outline-none focus:border-nuvio-gold focus:bg-white"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat._id}>
              {cat.name}
            </option>
          ))}
        </select>
        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-nuvio-border bg-nuvio-ivory/40 text-sm focus:outline-none focus:border-nuvio-gold focus:bg-white"
        >
          <option value="all">All Stock Levels</option>
          <option value="in_stock">In Stock</option>
          <option value="low_stock">Contains Low Stock</option>
          <option value="out_of_stock">Contains Out of Stock</option>
        </select>
      </div>

      {/* Table */}
      {filteredProducts.length === 0 ? (
        <EmptyState
          title="No products found"
          description="Try adjusting your search or filters, or add a new product."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-nuvio-obsidian text-nuvio-ivory text-sm font-medium cursor-pointer"
            >
              Add First Product
            </button>
          }
        />
      ) : (
        <div className="rounded-2xl bg-white border border-nuvio-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-nuvio-border bg-nuvio-ivory/70 text-[11px] uppercase tracking-wider text-nuvio-taupe">
                  <th className="py-3.5 px-4 font-medium">Product</th>
                  <th className="py-3.5 px-4 font-medium">Category</th>
                  <th className="py-3.5 px-4 font-medium">Variants</th>
                  <th className="py-3.5 px-4 font-medium">Price Range</th>
                  <th className="py-3.5 px-4 font-medium">Total Stock</th>
                  <th className="py-3.5 px-4 font-medium">Status</th>
                  <th className="py-3.5 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nuvio-border text-sm">
                {filteredProducts.map((product) => {
                  const variants = product.variants || [];
                  const prices = variants.map((v) => Number(v.price) || 0);
                  const minPrice = prices.length ? Math.min(...prices) : 0;
                  const maxPrice = prices.length ? Math.max(...prices) : 0;
                  const totalStock = variants.reduce(
                    (sum, v) => sum + (Number(v.stock) || 0),
                    0
                  );

                  return (
                    <tr
                      key={product._id}
                      className="hover:bg-nuvio-ivory/50 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {product.images?.[0] ? (
                            <img
                              src={product.images[0]}
                              alt={product.name}
                              className="h-11 w-11 rounded-lg object-cover border border-nuvio-border bg-nuvio-alabaster shrink-0"
                            />
                          ) : (
                            <div className="h-11 w-11 rounded-lg border border-nuvio-border bg-nuvio-alabaster flex items-center justify-center text-xs text-nuvio-taupe shrink-0">
                              No Img
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-nuvio-obsidian truncate max-w-[220px]">
                              {product.name}
                            </p>
                            <p className="text-xs text-nuvio-taupe truncate max-w-[220px]">
                              {variants.map((v) => v.sku).join(", ")}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-nuvio-charcoal">
                        {product.category?.name || "—"}
                      </td>
                      <td className="py-3.5 px-4 text-nuvio-taupe">
                        {variants.length}{" "}
                        {variants.length === 1 ? "variant" : "variants"}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-nuvio-obsidian">
                        {minPrice === maxPrice
                          ? formatCurrency(minPrice)
                          : `${formatCurrency(minPrice)} – ${formatCurrency(maxPrice)}`}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-nuvio-obsidian">
                            {totalStock}
                          </span>
                          <StockStatusBadge stock={totalStock} />
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <ActiveBadge isActive={product.isActive !== false} />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingProduct(product)}
                            title="View Details"
                            className="p-2 rounded-lg text-nuvio-taupe hover:text-nuvio-obsidian hover:bg-nuvio-alabaster transition-colors cursor-pointer"
                          >
                            <IconEye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            title="Edit Product"
                            className="p-2 rounded-lg text-nuvio-taupe hover:text-nuvio-obsidian hover:bg-nuvio-alabaster transition-colors cursor-pointer"
                          >
                            <IconEdit className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(product)}
                            title="Deactivate Product"
                            className="p-2 rounded-lg text-nuvio-taupe hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <IconTrash className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingProduct ? "Edit Product" : "Add New Product"}
        subtitle="Configure product details, images, and purchasable SKU variants."
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Imperial Oud Gift Coffret"
                className="w-full rounded-xl border border-nuvio-border px-3.5 py-2 text-sm focus:outline-none focus:border-nuvio-gold"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1">
                Category *
              </label>
              <select
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-nuvio-border px-3.5 py-2 text-sm focus:outline-none focus:border-nuvio-gold bg-white"
              >
                <option value="">Select Category</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1">
              Description *
            </label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the craftsmanship, packaging, and gifting experience..."
              className="w-full rounded-xl border border-nuvio-border px-3.5 py-2 text-sm focus:outline-none focus:border-nuvio-gold"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1">
              Image URLs (one per line or comma-separated)
            </label>
            <textarea
              rows={2}
              value={form.imagesText}
              onChange={(e) => setForm({ ...form, imagesText: e.target.value })}
              placeholder="https://example.com/image1.jpg"
              className="w-full rounded-xl border border-nuvio-border px-3.5 py-2 text-sm focus:outline-none focus:border-nuvio-gold"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-nuvio-charcoal cursor-pointer">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) =>
                setForm({ ...form, isFeatured: e.target.checked })
              }
              className="rounded border-nuvio-border accent-nuvio-gold"
            />
            Mark as Featured Product
          </label>

          {/* Variants Section */}
          <div className="border-t border-nuvio-border pt-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-serif text-lg font-semibold text-nuvio-obsidian">
                  Product Variants *
                </h3>
                <p className="text-xs text-nuvio-taupe">
                  Each variant requires a unique SKU, MRP, Selling Price (≤ MRP), and Stock.
                </p>
              </div>
              <button
                type="button"
                onClick={addVariantRow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-nuvio-border bg-nuvio-ivory text-xs font-medium text-nuvio-obsidian hover:bg-nuvio-alabaster cursor-pointer"
              >
                <IconPlus className="w-3.5 h-3.5" />
                Add Variant
              </button>
            </div>

            <div className="space-y-4">
              {form.variants.map((variant, idx) => {
                const mrpNum = Number(variant.mrp) || 0;
                const priceNum = Number(variant.price) || 0;
                const discount =
                  mrpNum > 0 && priceNum <= mrpNum
                    ? Math.round(((mrpNum - priceNum) / mrpNum) * 100)
                    : 0;

                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-nuvio-border bg-nuvio-ivory/50 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-nuvio-taupe">
                        Variant #{idx + 1}
                        {discount > 0 && (
                          <span className="ml-2 text-emerald-700">
                            ({discount}% off)
                          </span>
                        )}
                      </span>
                      {form.variants.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeVariantRow(idx)}
                          className="text-xs text-red-700 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[11px] text-nuvio-taupe mb-1">
                          SKU *
                        </label>
                        <input
                          type="text"
                          required
                          value={variant.sku}
                          onChange={(e) =>
                            handleVariantChange(idx, "sku", e.target.value)
                          }
                          placeholder="NUV-001"
                          className="w-full rounded-lg border border-nuvio-border bg-white px-2.5 py-1.5 text-sm uppercase focus:outline-none focus:border-nuvio-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-nuvio-taupe mb-1">
                          Size
                        </label>
                        <input
                          type="text"
                          value={variant.size}
                          onChange={(e) =>
                            handleVariantChange(idx, "size", e.target.value)
                          }
                          placeholder="Standard / Large"
                          className="w-full rounded-lg border border-nuvio-border bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:border-nuvio-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-nuvio-taupe mb-1">
                          Color
                        </label>
                        <input
                          type="text"
                          value={variant.color}
                          onChange={(e) =>
                            handleVariantChange(idx, "color", e.target.value)
                          }
                          placeholder="Champagne Gold"
                          className="w-full rounded-lg border border-nuvio-border bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:border-nuvio-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-nuvio-taupe mb-1">
                          Material
                        </label>
                        <input
                          type="text"
                          value={variant.material}
                          onChange={(e) =>
                            handleVariantChange(idx, "material", e.target.value)
                          }
                          placeholder="Brass / Velvet"
                          className="w-full rounded-lg border border-nuvio-border bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:border-nuvio-gold"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] text-nuvio-taupe mb-1">
                          MRP (₹) *
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          required
                          value={variant.mrp}
                          onChange={(e) =>
                            handleVariantChange(idx, "mrp", e.target.value)
                          }
                          className="w-full rounded-lg border border-nuvio-border bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:border-nuvio-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-nuvio-taupe mb-1">
                          Selling Price (₹) *
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          required
                          value={variant.price}
                          onChange={(e) =>
                            handleVariantChange(idx, "price", e.target.value)
                          }
                          className="w-full rounded-lg border border-nuvio-border bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:border-nuvio-gold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-nuvio-taupe mb-1">
                          Stock *
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          required
                          value={variant.stock}
                          onChange={(e) =>
                            handleVariantChange(idx, "stock", e.target.value)
                          }
                          className="w-full rounded-lg border border-nuvio-border bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:border-nuvio-gold"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-nuvio-border">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-xl border border-nuvio-border text-sm font-medium text-nuvio-obsidian hover:bg-nuvio-alabaster cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-nuvio-obsidian text-nuvio-ivory text-sm font-medium hover:bg-nuvio-charcoal cursor-pointer disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingProduct
                ? "Save Changes"
                : "Create Product"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Product Details Modal */}
      <Modal
        open={Boolean(viewingProduct)}
        onClose={() => setViewingProduct(null)}
        title={viewingProduct?.name || "Product Details"}
        subtitle={`Category: ${viewingProduct?.category?.name || "—"}`}
        maxWidth="max-w-3xl"
      >
        {viewingProduct && (
          <div className="space-y-5">
            {viewingProduct.images?.length > 0 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {viewingProduct.images.map((img, i) => (
                  <img
                    key={i}
                    src={img}
                    alt={`${viewingProduct.name} ${i + 1}`}
                    className="h-28 w-28 rounded-xl object-cover border border-nuvio-border shrink-0"
                  />
                ))}
              </div>
            )}
            <div>
              <p className="text-xs uppercase tracking-wider text-nuvio-taupe">
                Description
              </p>
              <p className="mt-1 text-sm text-nuvio-charcoal leading-relaxed">
                {viewingProduct.description}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-nuvio-taupe mb-2">
                Variants ({viewingProduct.variants?.length || 0})
              </p>
              <div className="overflow-x-auto rounded-xl border border-nuvio-border">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-nuvio-ivory text-[11px] uppercase tracking-wider text-nuvio-taupe border-b border-nuvio-border">
                      <th className="py-2.5 px-3">SKU</th>
                      <th className="py-2.5 px-3">Attributes</th>
                      <th className="py-2.5 px-3">MRP</th>
                      <th className="py-2.5 px-3">Price</th>
                      <th className="py-2.5 px-3">Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-nuvio-border">
                    {(viewingProduct.variants || []).map((v) => (
                      <tr key={v._id || v.sku}>
                        <td className="py-2.5 px-3 font-mono text-xs font-medium">
                          {v.sku}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-nuvio-taupe">
                          {[v.size, v.color, v.material]
                            .filter(Boolean)
                            .join(" · ") || "Standard"}
                        </td>
                        <td className="py-2.5 px-3 text-nuvio-taupe line-through">
                          {formatCurrency(v.mrp)}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-nuvio-obsidian">
                          {formatCurrency(v.price)}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <span>{v.stock}</span>
                            <StockStatusBadge stock={v.stock} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Deactivate Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Deactivate Product"
        message={`Are you sure you want to deactivate "${deleteTarget?.name}"? It will no longer appear in active product listings.`}
        confirmLabel="Deactivate"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
