import { useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  Award,
  BadgeCheck,
  ExternalLink,
  Eye,
  FileText,
  Package,
  Phone,
  ShieldCheck,
  Store,
  TrendingUp,
  Users,
} from "lucide-react";
import { Button, Dialog, DialogDescription, DialogHeader, DialogTitle, Input, Select, useDocumentTitle } from "../components/ui";
import { categories, categoryBySlug, formatRs, priceRange } from "../lib";
import { useStore } from "../store";

const roleOptions = [
  { value: "buyer", label: "Buyer" },
  { value: "seller", label: "Seller" },
  { value: "superadmin", label: "Superadmin" },
];

const statusOptions = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const categoryFilterOptions = [
  { value: "", label: "All categories" },
  ...categories.map((category) => ({ value: category.slug, label: category.name })),
];

export default function AdminPage() {
  const {
    user,
    users,
    orders,
    rfqs,
    applications,
    allProducts,
    allSuppliers,
    getSupplierById,
    productViews = {},
    productViewLogs = [],
    updateUserRole,
    updateOrderStatus,
    resetPassword,
    notify,
  } = useStore();
  const [tab, setTab] = useState("top100");
  const [editingEmail, setEditingEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [expandedBuyerKey, setExpandedBuyerKey] = useState(null);
  const [supplierFilter, setSupplierFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [catalogSearch, setCatalogSearch] = useState("");
  const [onlyRegisteredViewers, setOnlyRegisteredViewers] = useState(false);
  const detailsRef = useRef(null);
  useDocumentTitle("Superadmin — store.pk");

  if (!user) return <Navigate to="/auth?redirect=%2Fadmin" replace />;
  if (user.role !== "superadmin") return <Navigate to="/" replace />;

  const supplierFilterOptions = [
    { value: "", label: "All suppliers" },
    ...allSuppliers.map((supplier) => ({ value: supplier.id, label: `${supplier.name} (${supplier.city})` })),
  ];

  const activeOrders = orders.filter((order) => order.status !== "cancelled");

  const orderSalesByProduct = {};
  for (const order of activeOrders) {
    for (const item of order.items || []) {
      const prev = orderSalesByProduct[item.productId] || { units: 0, revenue: 0, orderCount: 0 };
      orderSalesByProduct[item.productId] = {
        units: prev.units + (item.quantity || 0),
        revenue: prev.revenue + (item.lineTotal || 0),
        orderCount: prev.orderCount + 1,
      };
    }
  }

  const enrichedProducts = allProducts.map((product) => {
    const extra = orderSalesByProduct[product.id] || { units: 0, revenue: 0, orderCount: 0 };
    const views = productViews[product.id] || 0;
    const totalSold = (product.sold || 0) + extra.units;
    return {
      product,
      views,
      totalSold,
      orderUnits: extra.units,
      orderRevenue: extra.revenue,
      orderCount: extra.orderCount,
      supplier: getSupplierById(product.supplierId),
      category: categoryBySlug(product.category),
    };
  });

  const topSellingProducts = [...enrichedProducts]
    .sort((a, b) => b.totalSold - a.totalSold || b.orderUnits - a.orderUnits || a.product.title.localeCompare(b.product.title))
    .slice(0, 100);

  const productViewList = [...enrichedProducts].sort(
    (a, b) => b.views - a.views || b.totalSold - a.totalSold || a.product.title.localeCompare(b.product.title)
  );

  const topViewedProducts = productViewList.slice(0, 100);

  const customerMap = new Map();
  for (const order of activeOrders) {
    const key = order.userId || order.phone || order.name;
    const matchedUser = users.find((u) => u.id === order.userId);
    const existing = customerMap.get(key) || {
      key,
      name: matchedUser?.fullName || order.name || "Customer",
      email: matchedUser?.email || "",
      city: order.deliveryCity || matchedUser?.city || "",
      phone: order.phone || matchedUser?.phone || "",
      ordersCount: 0,
      totalUnits: 0,
      totalSpent: 0,
      orders: [],
    };
    const orderUnits = (order.items || []).reduce((sum, item) => sum + (item.quantity || 0), 0);
    existing.ordersCount += 1;
    existing.totalUnits += orderUnits;
    existing.totalSpent += order.total || 0;
    existing.orders.push(order);
    customerMap.set(key, existing);
  }

  const topBuyers = Array.from(customerMap.values())
    .sort((a, b) => b.totalSpent - a.totalSpent || b.ordersCount - a.ordersCount)
    .slice(0, 100);

  const resolvedViewLogs = productViewLogs.map((log) => {
    const account = log.userId ? users.find((u) => u.id === log.userId) : null;
    const prod = allProducts.find((p) => p.id === log.productId);
    return {
      ...log,
      viewerName: account?.fullName || log.viewerName || "Guest visitor",
      viewerEmail: account?.email || log.viewerEmail || "",
      viewerPhone: account?.phone || log.viewerPhone || "",
      viewerCity: account?.city || log.viewerCity || "",
      isRegistered: Boolean(account || log.userId || log.viewerEmail),
      productTitle: prod?.title || log.productId,
    };
  });

  const filteredViewLogs = onlyRegisteredViewers
    ? resolvedViewLogs.filter((log) => log.isRegistered)
    : resolvedViewLogs;

  const filteredCatalog = enrichedProducts.filter(({ product, supplier, category }) => {
    if (supplierFilter && product.supplierId !== supplierFilter) return false;
    if (categoryFilter && product.category !== categoryFilter) return false;
    const query = catalogSearch.trim().toLowerCase();
    if (query) {
      const text = `${product.title} ${product.description} ${supplier?.name ?? ""} ${supplier?.city ?? ""} ${category?.name ?? ""}`.toLowerCase();
      if (!text.includes(query)) return false;
    }
    return true;
  });

  const totalViews = productViewList.reduce((sum, item) => sum + item.views, 0);

  const selectedItem = selectedProductId
    ? enrichedProducts.find((item) => item.product.id === selectedProductId)
    : null;
  const selectedViewerLogs = selectedProductId
    ? resolvedViewLogs.filter((log) => log.productId === selectedProductId)
    : [];
  const selectedProductOrders = selectedProductId
    ? activeOrders
        .map((order) => {
          const line = (order.items || []).find((item) => item.productId === selectedProductId);
          if (!line) return null;
          const buyer = users.find((u) => u.id === order.userId);
          return {
            orderId: order.id,
            orderNumber: order.orderNumber,
            buyerName: buyer?.fullName || order.name || "Customer",
            buyerEmail: buyer?.email || "",
            buyerPhone: order.phone || buyer?.phone || "",
            city: order.deliveryCity || buyer?.city || "",
            status: order.status,
            createdAt: order.createdAt,
            quantity: line.quantity,
            unit: line.unit,
            unitPrice: line.unitPrice,
            lineTotal: line.lineTotal,
          };
        })
        .filter(Boolean)
    : [];

  function onResetUserPassword(event, email) {
    event.preventDefault();
    if (newPassword.length < 8) {
      notify("Invalid password", "Password must be at least 8 characters.");
      return;
    }
    const result = resetPassword(email, newPassword);
    if (result.ok) {
      setEditingEmail("");
      setNewPassword("");
    }
  }

  function openSection(nextTab) {
    setTab(nextTab);
    detailsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const statCards = [
    { id: "views", label: "Product Views", value: totalViews, icon: Eye },
    { id: "users", label: "Users", value: users.length, icon: Users },
    { id: "orders", label: "Orders", value: orders.length, icon: Package },
    { id: "rfqs", label: "RFQs", value: rfqs.length, icon: FileText },
    { id: "suppliers", label: "Suppliers", value: applications.length, icon: Store },
  ];

  return (
    <div className="container-page space-y-6 pt-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-bold">Superadmin Panel</h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-cta-soft px-3 py-1 text-xs font-semibold uppercase text-cta">
              <ShieldCheck className="size-3.5" /> Superadmin
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Signed in as {user.email}</p>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map(({ id, label, value, icon: Icon }) => (
          <div
            key={id}
            role="button"
            tabIndex={0}
            onClick={() => openSection(id)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openSection(id);
              }
            }}
            className={`cursor-pointer rounded-xl border bg-card p-5 shadow-card transition-all hover:border-primary hover:shadow-lift ${
              tab === id ? "border-primary" : ""
            }`}
          >
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{label}</span>
              <Icon className="size-4 text-primary" />
            </div>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums">{value}</p>
          </div>
        ))}
      </section>

      <div ref={detailsRef} className="flex flex-wrap gap-2">
        {[
          { id: "top100", label: "Top 100 Reports & Buyers" },
          { id: "catalog", label: `All Products & Services (${allProducts.length})` },
          { id: "views", label: `All Views & Viewers (${totalViews})` },
          { id: "users", label: `Users (${users.length})` },
          { id: "orders", label: `Orders (${orders.length})` },
          { id: "rfqs", label: `RFQs (${rfqs.length})` },
          { id: "suppliers", label: `Suppliers (${applications.length})` },
        ].map((item) => (
          <Button
            key={item.id}
            type="button"
            variant={tab === item.id ? "cta" : "outline"}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {tab === "top100" && (
        <section className="grid gap-6 xl:grid-cols-3">
          <article className="rounded-xl border bg-card shadow-card">
            <header className="flex items-center justify-between gap-2 border-b px-5 py-3.5">
              <div className="flex items-center gap-2">
                <TrendingUp className="size-4 text-cta" />
                <h2 className="font-semibold">Top 100 Selling Products</h2>
              </div>
              <span className="text-xs text-muted-foreground">Showing {topSellingProducts.length} · Desc</span>
            </header>
            <div className="max-h-[70vh] divide-y overflow-y-auto">
              {topSellingProducts.map(({ product, totalSold, orderUnits, supplier }, index) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => setSelectedProductId(product.id)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-muted/50"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="w-7 shrink-0 font-display text-xs font-bold text-muted-foreground tabular-nums">
                      #{index + 1}
                    </span>
                    <img
                      src={product.image}
                      alt={product.title}
                      width="40"
                      height="40"
                      className="size-10 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{product.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {supplier?.name ?? ""} · {totalSold.toLocaleString("en-PK")} {product.unit}s sold
                        {orderUnits > 0 ? ` (+${orderUnits} orders)` : ""}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-cta-soft px-2.5 py-0.5 text-xs font-semibold text-cta tabular-nums">
                    {totalSold.toLocaleString("en-PK")}
                  </span>
                </button>
              ))}
            </div>
          </article>

          <article className="rounded-xl border bg-card shadow-card">
            <header className="flex items-center justify-between gap-2 border-b px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Eye className="size-4 text-primary" />
                <h2 className="font-semibold">Top 100 Viewed Products</h2>
              </div>
              <span className="text-xs text-muted-foreground">Click for viewer details</span>
            </header>
            <div className="max-h-[70vh] divide-y overflow-y-auto">
              {topViewedProducts.map(({ product, views, category, supplier }, index) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => setSelectedProductId(product.id)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-muted/50"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="w-7 shrink-0 font-display text-xs font-bold text-muted-foreground tabular-nums">
                      #{index + 1}
                    </span>
                    <img
                      src={product.image}
                      alt={product.title}
                      width="40"
                      height="40"
                      className="size-10 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{product.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {category?.name ?? product.category}
                        {supplier ? ` · ${supplier.name}` : ""}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                      views > 0 ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {views} {views === 1 ? "view" : "views"}
                  </span>
                </button>
              ))}
            </div>
          </article>

          <article className="rounded-xl border bg-card shadow-card">
            <header className="flex items-center justify-between gap-2 border-b px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Award className="size-4 text-cta" />
                <h2 className="font-semibold">Top Buyers (Most Purchases)</h2>
              </div>
              <span className="text-xs text-muted-foreground">Top {topBuyers.length} · Desc</span>
            </header>
            {topBuyers.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                No customer orders yet. Placed orders will rank top buyers here.
              </p>
            ) : (
              <div className="max-h-[70vh] divide-y overflow-y-auto">
                {topBuyers.map((buyer, index) => {
                  const isOpen = expandedBuyerKey === buyer.key;
                  return (
                    <div key={buyer.key} className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => setExpandedBuyerKey(isOpen ? null : buyer.key)}
                        className="flex w-full cursor-pointer items-center justify-between gap-3 text-left"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <span className="w-6 shrink-0 font-display text-xs font-bold text-muted-foreground tabular-nums">
                            #{index + 1}
                          </span>
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-bold uppercase text-primary">
                            {buyer.name.charAt(0)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{buyer.name}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {buyer.ordersCount} {buyer.ordersCount === 1 ? "order" : "orders"} · {buyer.totalUnits} units
                              {buyer.phone ? ` · ${buyer.phone}` : ""}
                              {buyer.city ? ` · ${buyer.city}` : ""}
                            </p>
                            {buyer.email && <p className="truncate text-[11px] text-muted-foreground">{buyer.email}</p>}
                          </div>
                        </div>
                        <span className="shrink-0 font-display text-xs font-bold text-primary tabular-nums">
                          {formatRs(buyer.totalSpent)}
                        </span>
                      </button>
                      {isOpen && (
                        <div className="mt-2 space-y-1 rounded-lg border bg-muted p-2.5 text-xs">
                          {buyer.orders.map((order) => (
                            <div key={order.id} className="flex items-center justify-between gap-2">
                              <span className="truncate font-medium">
                                {order.orderNumber} ({order.status}) — {(order.items || []).map((i) => `${i.title} × ${i.quantity}`).join(", ")}
                              </span>
                              <span className="shrink-0 font-semibold">{formatRs(order.total)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </article>
        </section>
      )}

      {tab === "catalog" && (
        <section className="space-y-4">
          <div className="grid gap-3 rounded-xl border bg-card p-4 shadow-card md:grid-cols-3">
            <Input
              value={catalogSearch}
              onChange={(event) => setCatalogSearch(event.target.value)}
              placeholder="Search products, services, specs or suppliers…"
            />
            <Select
              value={supplierFilter}
              onValueChange={setSupplierFilter}
              placeholder="Filter by supplier"
              options={supplierFilterOptions}
            />
            <Select
              value={categoryFilter}
              onValueChange={setCategoryFilter}
              placeholder="Filter by category"
              options={categoryFilterOptions}
            />
          </div>

          <div className="grid gap-3 rounded-xl border bg-card p-4 shadow-card sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg bg-muted p-3">
              <p className="text-xs font-semibold text-primary">Trade Assurance</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Escrow & buyer protection active on all orders</p>
            </div>
            <div className="rounded-lg bg-muted p-3">
              <p className="text-xs font-semibold text-primary">Supplier Verification</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{allSuppliers.filter((s) => s.verified).length} of {allSuppliers.length} suppliers verified</p>
            </div>
            <div className="rounded-lg bg-muted p-3">
              <p className="text-xs font-semibold text-primary">Custom RFQ Sourcing</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{rfqs.length} buyer quotation request(s) received</p>
            </div>
            <div className="rounded-lg bg-muted p-3">
              <p className="text-xs font-semibold text-primary">Nationwide Logistics</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Door-to-door freight across Pakistan</p>
            </div>
          </div>

          <div className="rounded-xl border bg-card shadow-card">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3">
              <h2 className="font-semibold">
                Store Products & Services ({filteredCatalog.length})
              </h2>
              <span className="text-xs text-muted-foreground">Click any item to inspect full details, viewers & orders</span>
            </header>
            {filteredCatalog.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">No products match the selected supplier or filters.</p>
            ) : (
              <div className="divide-y">
                {filteredCatalog.map(({ product, views, totalSold, orderUnits, supplier, category }) => {
                  const range = priceRange(product);
                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => setSelectedProductId(product.id)}
                      className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-muted/50"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <img
                          src={product.image}
                          alt={product.title}
                          width="56"
                          height="56"
                          className="size-14 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <p className="truncate font-semibold">{product.title}</p>
                          <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                            <span>{supplier?.name ?? product.supplierId}</span>
                            {supplier?.verified && <BadgeCheck className="size-3.5 text-verified" />}
                            <span>· {supplier?.city ?? ""}</span>
                            <span>· {category?.name ?? product.category}</span>
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatRs(range.min)} – {formatRs(range.max)} / {product.unit} · MOQ {product.moq} · Lead {product.leadTimeDays}d
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <span className="rounded-full bg-cta-soft px-2.5 py-1 text-xs font-semibold text-cta tabular-nums">
                          {totalSold.toLocaleString("en-PK")} sold{orderUnits > 0 ? ` (+${orderUnits})` : ""}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
                            views > 0 ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground"
                          }`}
                        >
                          <Eye className="size-3.5" /> {views}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {tab === "views" && (
        <section className="grid gap-6 lg:grid-cols-2">
          <article className="rounded-xl border bg-card shadow-card">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3">
              <h2 className="font-semibold">Top 100 Product-wise Views (Desc)</h2>
              <span className="text-xs text-muted-foreground">Click any product for details</span>
            </header>
            <div className="max-h-[70vh] divide-y overflow-y-auto">
              {topViewedProducts.map(({ product, views, supplier, category }, index) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => setSelectedProductId(product.id)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-muted/50"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="w-7 shrink-0 font-display text-sm font-bold text-muted-foreground tabular-nums">
                      #{index + 1}
                    </span>
                    <img
                      src={product.image}
                      alt={product.title}
                      width="48"
                      height="48"
                      className="size-12 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{product.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {category?.name ?? product.category}
                        {supplier ? ` · ${supplier.name}` : ""}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tabular-nums ${
                      views > 0 ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    <Eye className="size-3.5" />
                    {views} {views === 1 ? "view" : "views"}
                  </span>
                </button>
              ))}
            </div>
          </article>

          <article className="rounded-xl border bg-card shadow-card">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3">
              <h2 className="font-semibold">All Viewer Details ({filteredViewLogs.length})</h2>
              <Button
                type="button"
                size="sm"
                variant={onlyRegisteredViewers ? "cta" : "outline"}
                onClick={() => setOnlyRegisteredViewers((prev) => !prev)}
              >
                {onlyRegisteredViewers ? "Registered accounts only" : "Show registered only"}
              </Button>
            </header>
            {filteredViewLogs.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                No product visits recorded yet. Open any product page to log viewer details here.
              </p>
            ) : (
              <div className="max-h-[70vh] divide-y overflow-y-auto">
                {filteredViewLogs.map((log) => (
                  <div key={log.id} className="space-y-1 px-5 py-3.5 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{log.viewerName}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            log.isRegistered ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {log.isRegistered ? "Account" : "Guest"}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {new Date(log.viewedAt).toLocaleString("en-GB", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    {(log.viewerPhone || log.viewerEmail || log.viewerCity) && (
                      <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        {log.viewerPhone && (
                          <span className="inline-flex items-center gap-1 font-medium text-foreground">
                            <Phone className="size-3" /> {log.viewerPhone}
                          </span>
                        )}
                        {log.viewerEmail && <span>· {log.viewerEmail}</span>}
                        {log.viewerCity && <span>· {log.viewerCity}</span>}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedProductId(log.productId)}
                      className="block truncate text-xs font-medium text-primary hover:underline"
                    >
                      Viewed: {log.productTitle}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </article>
        </section>
      )}

      {tab === "users" && (
        <section className="rounded-xl border bg-card shadow-card">
          <div className="divide-y">
            {users.map((account) => {
              const role = account.role || "buyer";
              const isEditing = editingEmail === account.email;
              return (
                <div key={account.id} className="space-y-3 px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">{account.companyName || account.fullName || "User"}</p>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            role === "superadmin"
                              ? "bg-cta-soft text-cta"
                              : role === "seller"
                                ? "bg-primary-soft text-primary"
                                : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {role}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {account.email} {account.city ? `· ${account.city}` : ""} {account.phone ? `· ${account.phone}` : ""}
                      </p>
                      {(account.idCardDoc || account.visitingCardDoc) && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {account.idCardDoc && (
                            <button
                              type="button"
                              onClick={() => setPreviewDoc({ title: `${account.companyName || account.email} — ID Card (CNIC)`, doc: account.idCardDoc })}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border bg-muted px-3 py-1 text-xs font-medium text-foreground hover:border-primary hover:text-primary"
                            >
                              <FileText className="size-3.5" /> CNIC: {account.idCardDoc.name}
                            </button>
                          )}
                          {account.visitingCardDoc && (
                            <button
                              type="button"
                              onClick={() => setPreviewDoc({ title: `${account.companyName || account.email} — Visiting Card`, doc: account.visitingCardDoc })}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border bg-muted px-3 py-1 text-xs font-medium text-foreground hover:border-primary hover:text-primary"
                            >
                              <FileText className="size-3.5" /> Visiting Card: {account.visitingCardDoc.name}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="w-32">
                        <Select
                          value={role}
                          onValueChange={(nextRole) => updateUserRole(account.id, nextRole)}
                          placeholder="Role"
                          options={roleOptions}
                        />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (isEditing) {
                            setEditingEmail("");
                            setNewPassword("");
                          } else {
                            setEditingEmail(account.email);
                            setNewPassword("");
                          }
                        }}
                      >
                        {isEditing ? "Cancel" : "Reset password"}
                      </Button>
                    </div>
                  </div>
                  {isEditing && (
                    <form onSubmit={(event) => onResetUserPassword(event, account.email)} className="flex flex-wrap items-center gap-2 pt-1">
                      <Input
                        type="password"
                        minLength={8}
                        placeholder="New password (min. 8 characters)"
                        value={newPassword}
                        onChange={(event) => setNewPassword(event.target.value)}
                        className="max-w-xs"
                        required
                      />
                      <Button type="submit" size="sm">
                        Save password
                      </Button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {tab === "orders" && (
        <section className="rounded-xl border bg-card shadow-card">
          {orders.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">No orders placed yet.</p>
          ) : (
            <div className="divide-y">
              {orders.map((order) => (
                <div key={order.id} className="space-y-3 px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold">
                        {order.orderNumber} · {order.name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {order.deliveryCity}
                        {order.address ? ` · ${order.address}` : ""}
                        {order.phone ? ` · ${order.phone}` : ""}
                        {` · ${formatRs(order.total)}`}
                      </p>
                    </div>
                    <div className="w-32">
                      <Select
                        value={order.status}
                        onValueChange={(status) => updateOrderStatus(order.id, status)}
                        placeholder="Status"
                        options={statusOptions}
                      />
                    </div>
                  </div>
                  {order.items?.length > 0 && (
                    <ul className="divide-y rounded-lg border bg-muted text-xs">
                      {order.items.map((item) => (
                        <li key={item.productId} className="flex items-center justify-between gap-4 px-3 py-2">
                          <Link to={`/product/${item.productId}`} className="min-w-0 truncate font-medium hover:text-primary hover:underline">
                            {item.title}
                          </Link>
                          <span className="shrink-0 text-muted-foreground">
                            {item.quantity} {item.unit}s × {formatRs(item.unitPrice)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "rfqs" && (
        <section className="rounded-xl border bg-card shadow-card">
          {rfqs.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">No RFQs submitted yet.</p>
          ) : (
            <div className="divide-y">
              {rfqs.map((rfq) => (
                <div key={rfq.id} className="space-y-1 px-5 py-4">
                  <p className="font-semibold">{rfq.product || rfq.productName || "Quotation Request"}</p>
                  <p className="text-sm text-muted-foreground">
                    {rfq.quantity ? `Qty: ${rfq.quantity}` : ""} {rfq.city ? `· ${rfq.city}` : ""} {rfq.phone ? `· ${rfq.phone}` : ""}
                  </p>
                  {rfq.details && <p className="text-sm">{rfq.details}</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "suppliers" && (
        <section className="rounded-xl border bg-card shadow-card">
          {applications.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">No supplier applications submitted yet.</p>
          ) : (
            <div className="divide-y">
              {applications.map((app) => (
                <div key={app.id} className="space-y-1 px-5 py-4">
                  <p className="font-semibold">{app.company_name || app.company || "Supplier Application"}</p>
                  <p className="text-sm text-muted-foreground">
                    {app.contact_name ? `${app.contact_name} · ` : ""}
                    {app.city || ""} {app.phone ? `· ${app.phone}` : ""} {app.email ? `· ${app.email}` : ""}
                  </p>
                  {app.details && <p className="text-sm">{app.details}</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <Dialog
        open={Boolean(selectedItem)}
        onClose={() => setSelectedProductId(null)}
        className="max-w-3xl max-h-[92vh] overflow-y-auto"
      >
        {selectedItem && (
          <div className="space-y-5">
            <DialogHeader>
              <div className="flex flex-wrap items-start gap-4 pr-8">
                <img
                  src={selectedItem.product.image}
                  alt={selectedItem.product.title}
                  width="80"
                  height="80"
                  className="size-20 shrink-0 rounded-xl border object-cover"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <DialogTitle className="leading-snug">{selectedItem.product.title}</DialogTitle>
                  <DialogDescription>
                    {selectedItem.category?.name ?? selectedItem.product.category}
                    {selectedItem.supplier ? ` · ${selectedItem.supplier.name} (${selectedItem.supplier.city})` : ""}
                    {` · MOQ ${selectedItem.product.moq} ${selectedItem.product.unit}s · Lead ${selectedItem.product.leadTimeDays} days`}
                  </DialogDescription>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Link
                      to={`/product/${selectedItem.product.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      Open product page <ExternalLink className="size-3" />
                    </Link>
                  </div>
                </div>
              </div>
            </DialogHeader>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border bg-muted p-3">
                <p className="text-xs text-muted-foreground">Total Views</p>
                <p className="mt-1 font-display text-xl font-bold tabular-nums">{selectedItem.views}</p>
              </div>
              <div className="rounded-lg border bg-muted p-3">
                <p className="text-xs text-muted-foreground">Account Viewers</p>
                <p className="mt-1 font-display text-xl font-bold tabular-nums">
                  {selectedViewerLogs.filter((l) => l.isRegistered).length}
                </p>
              </div>
              <div className="rounded-lg border bg-muted p-3">
                <p className="text-xs text-muted-foreground">Total Units Sold</p>
                <p className="mt-1 font-display text-xl font-bold tabular-nums">
                  {selectedItem.totalSold.toLocaleString("en-PK")}
                </p>
              </div>
              <div className="rounded-lg border bg-muted p-3">
                <p className="text-xs text-muted-foreground">Live Order Revenue</p>
                <p className="mt-1 font-display text-xl font-bold tabular-nums">
                  {formatRs(selectedItem.orderRevenue)}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-semibold">Description & Pricing Tiers</p>
              <p className="text-xs leading-relaxed text-muted-foreground">{selectedItem.product.description}</p>
              <div className="grid grid-cols-3 gap-2">
                {selectedItem.product.tiers.map((tier) => (
                  <div key={tier.minQty} className="rounded-lg border bg-card p-2.5 text-xs">
                    <p className="font-display font-bold">{formatRs(tier.price)}</p>
                    <p className="text-muted-foreground">≥ {tier.minQty} {selectedItem.product.unit}s</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">Viewer Details ({selectedViewerLogs.length})</p>
                <span className="text-xs text-muted-foreground">Name & mobile number shown for store.pk accounts</span>
              </div>
              {selectedViewerLogs.length === 0 ? (
                <p className="rounded-lg border bg-muted p-4 text-xs text-muted-foreground">
                  No individual viewer logs recorded for this product yet.
                </p>
              ) : (
                <div className="divide-y rounded-lg border bg-card">
                  {selectedViewerLogs.map((log) => (
                    <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                      <div>
                        <p className="font-semibold">
                          {log.viewerName}{" "}
                          <span className="font-normal text-muted-foreground">
                            ({log.isRegistered ? "Registered account" : "Guest visitor"})
                          </span>
                        </p>
                        <p className="text-muted-foreground">
                          {log.viewerPhone ? `Phone: ${log.viewerPhone}` : "No phone"}
                          {log.viewerEmail ? ` · ${log.viewerEmail}` : ""}
                          {log.viewerCity ? ` · ${log.viewerCity}` : ""}
                        </p>
                      </div>
                      <span className="text-muted-foreground">
                        {new Date(log.viewedAt).toLocaleString("en-GB", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-sm font-semibold">Order & Buyer Details ({selectedProductOrders.length})</p>
              {selectedProductOrders.length === 0 ? (
                <p className="rounded-lg border bg-muted p-4 text-xs text-muted-foreground">
                  No live orders placed for this product yet (catalog historical sold: {selectedItem.product.sold.toLocaleString("en-PK")} {selectedItem.product.unit}s).
                </p>
              ) : (
                <div className="divide-y rounded-lg border bg-card">
                  {selectedProductOrders.map((ord) => (
                    <div key={ord.orderId} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                      <div>
                        <p className="font-semibold">
                          {ord.orderNumber} · {ord.buyerName} ({ord.status})
                        </p>
                        <p className="text-muted-foreground">
                          {ord.buyerPhone ? `Phone: ${ord.buyerPhone}` : ""}
                          {ord.buyerEmail ? ` · ${ord.buyerEmail}` : ""}
                          {ord.city ? ` · ${ord.city}` : ""}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums">
                        {ord.quantity} {ord.unit}s · {formatRs(ord.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Dialog>

      <Dialog
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        className="max-w-2xl max-h-[92vh] overflow-y-auto"
      >
        {previewDoc && (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle className="pr-8">{previewDoc.title}</DialogTitle>
              <DialogDescription>{previewDoc.doc?.name}</DialogDescription>
            </DialogHeader>
            {previewDoc.doc?.dataUrl?.startsWith("data:image/") ? (
              <img
                src={previewDoc.doc.dataUrl}
                alt={previewDoc.doc.name}
                className="w-full rounded-xl border bg-muted object-cover"
              />
            ) : (
              <div className="rounded-xl border bg-muted p-6 text-center text-sm">
                <p className="font-medium">{previewDoc.doc?.name}</p>
                {previewDoc.doc?.dataUrl && (
                  <a
                    href={previewDoc.doc.dataUrl}
                    download={previewDoc.doc.name}
                    className="mt-3 inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    Download document
                  </a>
                )}
              </div>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
}
