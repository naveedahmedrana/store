import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BadgeCheck,
  Building2,
  ClipboardList,
  ExternalLink,
  FileText,
  LogOut,
  MessageSquare,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Users,
} from "lucide-react";
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  Input,
  Label,
  Select,
  Textarea,
  useDocumentTitle,
} from "../components/ui";
import { categories, cityOptions, formatRs, getSupplier, payments, priceRange, productsForSupplier } from "../lib";
import { useStore } from "../store";

const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
const RFQ_STATUSES = ["open", "quoted", "closed"];

const ASSET_IMAGES = [
  { value: "/assets/football.jpg", label: "Football (/assets/football.jpg)" },
  { value: "/assets/cricket-bat.jpg", label: "Cricket Bat (/assets/cricket-bat.jpg)" },
  { value: "/assets/bedsheets.jpg", label: "Bed Sheets (/assets/bedsheets.jpg)" },
  { value: "/assets/basmati-rice.jpg", label: "Basmati Rice (/assets/basmati-rice.jpg)" },
  { value: "/assets/leather-jacket.jpg", label: "Leather Jacket (/assets/leather-jacket.jpg)" },
  { value: "/assets/surgical-set.jpg", label: "Surgical Set (/assets/surgical-set.jpg)" },
  { value: "/assets/salt-lamp.jpg", label: "Salt Lamp (/assets/salt-lamp.jpg)" },
  { value: "/assets/wool-rug.jpg", label: "Wool Rug (/assets/wool-rug.jpg)" },
  { value: "/assets/mangoes.jpg", label: "Mangoes (/assets/mangoes.jpg)" },
];

const statusBadge = {
  pending: "bg-cta-soft text-cta",
  confirmed: "bg-primary-soft text-primary",
  shipped: "bg-primary-soft text-primary",
  delivered: "bg-primary text-primary-foreground",
  cancelled: "bg-muted text-muted-foreground",
  open: "bg-cta-soft text-cta",
  quoted: "bg-primary-soft text-primary",
  closed: "bg-muted text-muted-foreground",
  approved: "bg-primary text-primary-foreground",
  rejected: "bg-muted text-destructive",
};

function AdminLogin({ onSignIn, notify }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function submit(event) {
    event.preventDefault();
    const res = onSignIn(email, password);
    if (!res.ok) notify("Admin sign-in failed", res.error);
  }

  return (
    <div className="container-page flex justify-center py-12">
      <div className="w-full max-w-md space-y-6 rounded-2xl border bg-card p-8 shadow-card">
        <div className="text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <ShieldCheck className="size-6" />
          </span>
          <h1 className="mt-4 text-2xl font-bold">Admin Panel</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Sign in to manage orders, products, suppliers, RFQs and messages.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <Field label="Admin email">
            <Input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@store.pk"
              required
            />
          </Field>
          <Field label="Password">
            <Input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              required
            />
          </Field>
          <Button type="submit" variant="cta" className="h-11 w-full">
            Sign in to Admin Panel
          </Button>
        </form>

        <div className="rounded-xl border bg-muted p-4 text-xs">
          <p className="font-semibold text-foreground">Demo admin credentials</p>
          <p className="mt-1 text-muted-foreground">Email: admin@store.pk · Password: admin123</p>
          <Button
            type="button"
            variant="outline-primary"
            size="sm"
            className="mt-2 w-full"
            onClick={() => onSignIn("admin@store.pk", "admin123")}
          >
            Quick sign in as Admin
          </Button>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          <Link to="/" className="hover:text-primary hover:underline">
            Back to store.pk
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function AdminPage() {
  useDocumentTitle("Admin Panel — store.pk");
  const {
    admin,
    signInAdmin,
    signOutAdmin,
    products,
    suppliers,
    orders,
    users,
    messages,
    rfqs,
    applications,
    updateOrderStatus,
    saveProduct,
    deleteProduct,
    toggleSupplierVerified,
    addSupplier,
    reviewApplication,
    updateRfqStatus,
    sendMessage,
    resetCatalogDefaults,
    notify,
  } = useStore();

  const [tab, setTab] = useState("overview");

  if (!admin) {
    return <AdminLogin onSignIn={signInAdmin} notify={notify} />;
  }

  const totalRevenue = orders
    .filter((order) => order.status !== "cancelled")
    .reduce((sum, order) => sum + order.total, 0);
  const pendingOrders = orders.filter((order) => order.status === "pending").length;
  const verifiedSuppliers = suppliers.filter((supplier) => supplier.verified).length;
  const pendingApps = applications.filter((app) => (app.status || "pending") === "pending").length;
  const openRfqs = rfqs.filter((rfq) => (rfq.status || "open") === "open").length;

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "orders", label: `Orders (${orders.length})` },
    { id: "products", label: `Products (${products.length})` },
    { id: "suppliers", label: `Suppliers (${suppliers.length})` },
    { id: "applications", label: `Applications (${applications.length})` },
    { id: "rfqs", label: `RFQs (${rfqs.length})` },
    { id: "messages", label: `Messages (${messages.length})` },
    { id: "users", label: `Users (${users.length})` },
  ];

  return (
    <div className="container-page space-y-6 pt-8">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-rfq p-6 text-primary-foreground">
        <div>
          <span className="rounded-full bg-cta px-3 py-1 text-xs font-semibold text-cta-foreground">
            store.pk Admin
          </span>
          <h1 className="mt-2 text-3xl font-extrabold">Marketplace Admin Panel</h1>
          <p className="mt-1 text-sm text-primary-foreground/80">
            Manage orders, products, verified suppliers, RFQs, seller applications and buyer messages.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="on-dark" size="sm">
            <Link to="/">
              <ExternalLink /> View store
            </Link>
          </Button>
          <Button type="button" variant="on-dark" size="sm" onClick={resetCatalogDefaults}>
            <RotateCcw /> Reset catalog
          </Button>
          <Button type="button" variant="cta" size="sm" onClick={signOutAdmin}>
            <LogOut /> Sign out
          </Button>
        </div>
      </header>

      <nav className="flex gap-2 overflow-x-auto pb-2">
        {tabs.map((item) => (
          <Button
            key={item.id}
            type="button"
            size="sm"
            variant={tab === item.id ? "default" : "outline-primary"}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </nav>

      {tab === "overview" && (
        <div className="space-y-6">
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              icon={ShoppingBag}
              label="Total revenue"
              value={formatRs(totalRevenue)}
              sub={`${orders.length} total orders (${pendingOrders} pending)`}
            />
            <StatCard
              icon={Package}
              label="Catalog & Suppliers"
              value={`${products.length} products`}
              sub={`${verifiedSuppliers} of ${suppliers.length} suppliers verified`}
            />
            <StatCard
              icon={ClipboardList}
              label="Pending requests"
              value={`${pendingApps + openRfqs} open`}
              sub={`${pendingApps} seller apps · ${openRfqs} open RFQs`}
            />
            <StatCard
              icon={Users}
              label="Buyers & Inbox"
              value={`${users.length} buyers`}
              sub={`${messages.length} total messages`}
            />
          </section>

          <section className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border bg-card p-5 shadow-card">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Recent orders</h2>
                <button type="button" onClick={() => setTab("orders")} className="text-xs font-semibold text-primary hover:underline">
                  Manage orders
                </button>
              </div>
              {orders.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">No orders placed yet.</p>
              ) : (
                <ul className="mt-4 divide-y">
                  {orders.slice(0, 5).map((order) => (
                    <li key={order.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{order.orderNumber} · {order.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{order.deliveryCity}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-display font-bold">{formatRs(order.total)}</p>
                        <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${statusBadge[order.status] || ""}`}>
                          {order.status}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border bg-card p-5 shadow-card">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Quick actions</h2>
                <span className="text-xs text-muted-foreground">Live sync via store</span>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Button type="button" variant="outline-primary" className="justify-start" onClick={() => setTab("products")}>
                  <Plus /> Add or edit products
                </Button>
                <Button type="button" variant="outline-primary" className="justify-start" onClick={() => setTab("suppliers")}>
                  <BadgeCheck /> Verify suppliers
                </Button>
                <Button type="button" variant="outline-primary" className="justify-start" onClick={() => setTab("applications")}>
                  <Building2 /> Review applications ({pendingApps})
                </Button>
                <Button type="button" variant="outline-primary" className="justify-start" onClick={() => setTab("rfqs")}>
                  <FileText /> Review RFQs ({openRfqs})
                </Button>
              </div>
            </div>
          </section>
        </div>
      )}

      {tab === "orders" && (
        <OrdersTab orders={orders} suppliers={suppliers} onStatusChange={updateOrderStatus} />
      )}

      {tab === "products" && (
        <ProductsTab
          products={products}
          suppliers={suppliers}
          onSave={saveProduct}
          onDelete={deleteProduct}
          notify={notify}
        />
      )}

      {tab === "suppliers" && (
        <SuppliersTab
          suppliers={suppliers}
          products={products}
          onToggleVerified={toggleSupplierVerified}
          onAddSupplier={addSupplier}
          notify={notify}
        />
      )}

      {tab === "applications" && (
        <ApplicationsTab applications={applications} onReview={reviewApplication} />
      )}

      {tab === "rfqs" && (
        <RfqsTab rfqs={rfqs} onStatusChange={updateRfqStatus} />
      )}

      {tab === "messages" && (
        <MessagesTab
          messages={messages}
          users={users}
          suppliers={suppliers}
          products={products}
          onReply={sendMessage}
          notify={notify}
        />
      )}

      {tab === "users" && <UsersTab users={users} orders={orders} />}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-2 font-display text-2xl font-extrabold">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}

function OrdersTab({ orders, suppliers, onStatusChange }) {
  const [filter, setFilter] = useState("all");
  const filtered = filter === "all" ? orders : orders.filter((order) => order.status === filter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {["all", ...ORDER_STATUSES].map((status) => (
          <Button
            key={status}
            type="button"
            size="sm"
            variant={filter === status ? "default" : "outline-primary"}
            className="capitalize"
            onClick={() => setFilter(status)}
          >
            {status}
          </Button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground shadow-card">
          No orders in this status.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => (
            <article key={order.id} className="rounded-xl border bg-card shadow-card">
              <header className="flex flex-wrap items-center justify-between gap-4 border-b px-5 py-3 text-sm">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                  <span className="font-bold">{order.orderNumber}</span>
                  <span>{order.name} · {order.phone}</span>
                  <span className="text-muted-foreground">{order.deliveryCity} ({order.address})</span>
                  <span className="text-muted-foreground">
                    {payments.find((p) => p.id === order.paymentMethod)?.label ?? order.paymentMethod}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-3 py-0.5 text-xs font-semibold capitalize ${statusBadge[order.status] || ""}`}>
                    {order.status}
                  </span>
                  <div className="w-32">
                    <Select
                      value={order.status}
                      onValueChange={(next) => onStatusChange(order.id, next)}
                      options={ORDER_STATUSES.map((s) => ({ value: s, label: s }))}
                    />
                  </div>
                </div>
              </header>
              <ul className="divide-y">
                {order.items.map((item) => {
                  const supplier = item.supplierId ? getSupplier(item.supplierId, suppliers) : null;
                  return (
                    <li key={item.productId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-2.5 text-sm">
                      <div className="min-w-0">
                        <Link to={`/product/${item.productId}`} className="font-medium hover:text-primary hover:underline">
                          {item.title}
                        </Link>
                        {supplier && <p className="text-xs text-muted-foreground">{supplier.name}</p>}
                      </div>
                      <span className="text-muted-foreground">
                        {item.quantity} {item.unit}s × {formatRs(item.unitPrice)} ={" "}
                        <strong className="text-foreground">{formatRs(item.lineTotal)}</strong>
                      </span>
                    </li>
                  );
                })}
              </ul>
              <footer className="flex items-center justify-between border-t px-5 py-2.5 text-sm">
                <span className="text-xs text-muted-foreground">
                  {new Date(order.createdAt).toLocaleString("en-GB")}
                </span>
                <span>
                  Total: <strong className="font-display">{formatRs(order.total)}</strong>
                </span>
              </footer>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function ProductsTab({ products, suppliers, onSave, onDelete, notify }) {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const supplier = getSupplier(p.supplierId, suppliers);
    return `${p.title} ${p.category} ${supplier?.name ?? ""}`.toLowerCase().includes(q);
  });

  function openNew() {
    setEditing({
      id: "",
      title: "",
      category: categories[0].slug,
      image: ASSET_IMAGES[0].value,
      supplierId: suppliers[0]?.id ?? "",
      unit: "piece",
      moq: 50,
      tier1Price: 1500,
      tier2Qty: 250,
      tier2Price: 1350,
      tier3Qty: 1000,
      tier3Price: 1200,
      leadTimeDays: 14,
      description: "",
    });
  }

  function openEdit(product) {
    setEditing({
      id: product.id,
      title: product.title,
      category: product.category,
      image: product.image,
      supplierId: product.supplierId,
      unit: product.unit,
      moq: product.moq,
      tier1Price: product.tiers[0]?.price ?? 1000,
      tier2Qty: product.tiers[1]?.minQty ?? product.moq * 5,
      tier2Price: product.tiers[1]?.price ?? product.tiers[0]?.price ?? 900,
      tier3Qty: product.tiers[2]?.minQty ?? product.moq * 10,
      tier3Price: product.tiers[2]?.price ?? product.tiers[0]?.price ?? 800,
      leadTimeDays: product.leadTimeDays,
      description: product.description,
      sold: product.sold,
      specs: product.specs,
    });
  }

  function handleSave(event) {
    event.preventDefault();
    if (!editing.title.trim() || !editing.supplierId || !editing.category) {
      notify("Missing fields", "Title, category and supplier are required.");
      return;
    }
    const moq = Math.max(1, Number(editing.moq) || 1);
    const id =
      editing.id ||
      `${editing.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${Date.now().toString().slice(-4)}`;
    onSave({
      id,
      title: editing.title.trim(),
      category: editing.category,
      image: editing.image.trim() || ASSET_IMAGES[0].value,
      supplierId: editing.supplierId,
      unit: editing.unit.trim() || "piece",
      moq,
      tiers: [
        { minQty: moq, price: Math.max(1, Number(editing.tier1Price) || 100) },
        { minQty: Math.max(moq + 1, Number(editing.tier2Qty) || moq * 5), price: Math.max(1, Number(editing.tier2Price) || 90) },
        { minQty: Math.max(moq + 2, Number(editing.tier3Qty) || moq * 10), price: Math.max(1, Number(editing.tier3Price) || 80) },
      ],
      sold: editing.sold ?? 0,
      leadTimeDays: Math.max(1, Number(editing.leadTimeDays) || 7),
      specs: editing.specs ?? { Origin: "Pakistan", Packing: "Wholesale standard" },
      description: editing.description.trim() || "Wholesale product supplied directly from manufacturer.",
    });
    setEditing(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search products by title, category or supplier…"
          className="max-w-sm bg-card"
        />
        <Button type="button" variant="cta" onClick={openNew}>
          <Plus /> Add product
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((product) => {
          const supplier = getSupplier(product.supplierId, suppliers);
          const { min, max } = priceRange(product);
          return (
            <div key={product.id} className="flex gap-4 rounded-xl border bg-card p-4 shadow-card">
              <img src={product.image} alt={product.title} className="size-20 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0 flex-1 space-y-1">
                <Link to={`/product/${product.id}`} className="line-clamp-2 text-sm font-semibold hover:text-primary hover:underline">
                  {product.title}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {supplier?.name ?? product.supplierId} · MOQ {product.moq} {product.unit}s
                </p>
                <p className="font-display text-sm font-bold">
                  {formatRs(min)} – {formatRs(max)}
                </p>
                <div className="flex gap-2 pt-1">
                  <Button type="button" size="sm" variant="outline-primary" onClick={() => openEdit(product)}>
                    <Pencil /> Edit
                  </Button>
                  <Button type="button" size="sm" variant="destructive" onClick={() => onDelete(product.id)}>
                    <Trash2 /> Delete
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)}>
        {editing && (
          <form onSubmit={handleSave} className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
            <DialogHeader>
              <DialogTitle>{editing.id ? "Edit product" : "Add new product"}</DialogTitle>
              <DialogDescription>Changes update the live store catalog immediately.</DialogDescription>
            </DialogHeader>
            <Field label="Product title">
              <Input
                value={editing.title}
                onChange={(event) => setEditing({ ...editing, title: event.target.value })}
                placeholder="e.g. Cotton Terry Towels, Export Quality"
                required
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Category">
                <Select
                  value={editing.category}
                  onValueChange={(value) => setEditing({ ...editing, category: value })}
                  options={categories.map((c) => ({ value: c.slug, label: c.name }))}
                />
              </Field>
              <Field label="Supplier">
                <Select
                  value={editing.supplierId}
                  onValueChange={(value) => setEditing({ ...editing, supplierId: value })}
                  options={suppliers.map((s) => ({ value: s.id, label: s.name }))}
                />
              </Field>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Unit">
                <Input
                  value={editing.unit}
                  onChange={(event) => setEditing({ ...editing, unit: event.target.value })}
                  placeholder="piece"
                />
              </Field>
              <Field label="MOQ">
                <Input
                  type="number"
                  min={1}
                  value={editing.moq}
                  onChange={(event) => setEditing({ ...editing, moq: event.target.value })}
                />
              </Field>
              <Field label="Lead days">
                <Input
                  type="number"
                  min={1}
                  value={editing.leadTimeDays}
                  onChange={(event) => setEditing({ ...editing, leadTimeDays: event.target.value })}
                />
              </Field>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Tier 1 Rs (MOQ)">
                <Input
                  type="number"
                  min={1}
                  value={editing.tier1Price}
                  onChange={(event) => setEditing({ ...editing, tier1Price: event.target.value })}
                />
              </Field>
              <Field label="Tier 2 Rs">
                <Input
                  type="number"
                  min={1}
                  value={editing.tier2Price}
                  onChange={(event) => setEditing({ ...editing, tier2Price: event.target.value })}
                />
              </Field>
              <Field label="Tier 3 Rs">
                <Input
                  type="number"
                  min={1}
                  value={editing.tier3Price}
                  onChange={(event) => setEditing({ ...editing, tier3Price: event.target.value })}
                />
              </Field>
            </div>
            <Field label="Product image">
              <Select
                value={editing.image}
                onValueChange={(value) => setEditing({ ...editing, image: value })}
                options={ASSET_IMAGES}
              />
            </Field>
            <Field label="Description">
              <Textarea
                rows={3}
                value={editing.description}
                onChange={(event) => setEditing({ ...editing, description: event.target.value })}
                placeholder="Material, packaging, customisation details…"
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="cta">
                Save product
              </Button>
            </DialogFooter>
          </form>
        )}
      </Dialog>
    </div>
  );
}

function SuppliersTab({ suppliers, products, onToggleVerified, onAddSupplier, notify }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [years, setYears] = useState(5);

  function submit(event) {
    event.preventDefault();
    if (!name.trim() || !city) {
      notify("Missing fields", "Enter supplier name and select a city/district.");
      return;
    }
    const id =
      name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `supplier-${Date.now()}`;
    onAddSupplier({
      id: `${id}-${Date.now().toString().slice(-3)}`,
      name: name.trim(),
      city,
      years: Math.max(1, Number(years) || 1),
      verified: true,
      responseRate: 95,
      rating: 4.8,
    });
    setName("");
    setCity("");
    setYears(5);
    setOpen(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Toggle verification badge or add a new manufacturer.</p>
        <Button type="button" variant="cta" onClick={() => setOpen(true)}>
          <Plus /> Add supplier
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {suppliers.map((supplier) => {
          const count = productsForSupplier(supplier.id, products).length;
          return (
            <div key={supplier.id} className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-5 shadow-card">
              <div>
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-deep font-display font-bold text-primary-foreground">
                    {supplier.name.charAt(0)}
                  </span>
                  <div className="min-w-0">
                    <Link to={`/supplier/${supplier.id}`} className="block truncate text-sm font-semibold hover:text-primary hover:underline">
                      {supplier.name}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">
                      {supplier.city} · {supplier.years} yrs · {count} products
                    </p>
                  </div>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant={supplier.verified ? "default" : "outline-primary"}
                onClick={() => onToggleVerified(supplier.id)}
              >
                <BadgeCheck /> {supplier.verified ? "Verified (click to unverify)" : "Mark as verified"}
              </Button>
            </div>
          );
        })}
      </div>

      <Dialog open={open} onClose={() => setOpen(false)}>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Add supplier</DialogTitle>
            <DialogDescription>New suppliers are added directly to the marketplace catalog.</DialogDescription>
          </DialogHeader>
          <Field label="Company name">
            <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Multan Cotton Mills" required />
          </Field>
          <Field label="City / Tehsil / District">
            <Select
              searchable
              value={city}
              onValueChange={setCity}
              placeholder="Select city, tehsil or district"
              options={cityOptions}
            />
          </Field>
          <Field label="Years in business">
            <Input type="number" min={1} value={years} onChange={(event) => setYears(event.target.value)} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="cta">
              Add supplier
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </div>
  );
}

function ApplicationsTab({ applications, onReview }) {
  if (applications.length === 0) {
    return (
      <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground shadow-card">
        No supplier applications yet. Applications submitted on{" "}
        <Link to="/sell" className="font-semibold text-primary hover:underline">
          Sell on store.pk
        </Link>{" "}
        will appear here.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {applications.map((app) => {
        const status = app.status || "pending";
        return (
          <div key={app.id} className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-card md:flex-row md:items-center md:justify-between">
            <div className="space-y-1 text-sm">
              <div className="flex items-center gap-2">
                <p className="font-bold">{app.company_name}</p>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadge[status] || ""}`}>
                  {status}
                </span>
              </div>
              <p className="text-muted-foreground">
                {app.contact_name} · {app.phone} · {app.email}
              </p>
              <p className="text-xs text-muted-foreground">
                Location: {app.city} · Category: {app.category}
              </p>
              {app.details && <p className="text-xs text-muted-foreground">{app.details}</p>}
            </div>
            {status === "pending" && (
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="cta" onClick={() => onReview(app.id, "approved")}>
                  Approve & add supplier
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => onReview(app.id, "rejected")}>
                  Reject
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function RfqsTab({ rfqs, onStatusChange }) {
  if (rfqs.length === 0) {
    return (
      <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground shadow-card">
        No quotation requests yet. Requests posted on{" "}
        <Link to="/rfq" className="font-semibold text-primary hover:underline">
          Request for Quotation
        </Link>{" "}
        will appear here.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {rfqs.map((rfq) => {
        const status = rfq.status || "open";
        return (
          <div key={rfq.id} className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-card md:flex-row md:items-center md:justify-between">
            <div className="space-y-1 text-sm">
              <div className="flex items-center gap-2">
                <p className="font-bold">{rfq.product}</p>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadge[status] || ""}`}>
                  {status}
                </span>
              </div>
              <p className="text-muted-foreground">
                Qty: {rfq.quantity} · City: {rfq.city} · Phone: {rfq.phone} · Category: {rfq.category}
              </p>
              {rfq.details && <p className="text-xs text-muted-foreground">{rfq.details}</p>}
            </div>
            <div className="w-32">
              <Select
                value={status}
                onValueChange={(next) => onStatusChange(rfq.id, next)}
                options={RFQ_STATUSES.map((s) => ({ value: s, label: s }))}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MessagesTab({ messages, users, suppliers, products, onReply, notify }) {
  const threads = useMemo(() => {
    const map = new Map();
    for (const msg of messages) {
      const key = `${msg.userId}::${msg.supplierId}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(msg);
    }
    return Array.from(map.entries()).map(([key, list]) => ({
      key,
      userId: list[0].userId,
      supplierId: list[0].supplierId,
      list,
    }));
  }, [messages]);

  const [activeKey, setActiveKey] = useState(() => threads[0]?.key ?? "");
  const [reply, setReply] = useState("");
  const current = threads.find((t) => t.key === activeKey) ?? threads[0];

  if (threads.length === 0) {
    return (
      <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground shadow-card">
        <MessageSquare className="mx-auto size-8 text-muted-foreground" />
        <p className="mt-2">No buyer messages yet.</p>
      </div>
    );
  }

  function submit(event) {
    event.preventDefault();
    if (!current) return;
    const res = onReply({
      supplierId: current.supplierId,
      userId: current.userId,
      sender: "supplier",
      body: reply,
    });
    if (!res.ok) {
      notify("Couldn't send reply", res.error);
      return;
    }
    setReply("");
    notify("Reply sent to buyer");
  }

  return (
    <div className="grid min-h-[420px] overflow-hidden rounded-2xl border bg-card shadow-card md:grid-cols-[280px_1fr]">
      <aside className="border-b md:border-b-0 md:border-r">
        {threads.map((thread) => {
          const buyer = users.find((u) => u.id === thread.userId);
          const supplier = getSupplier(thread.supplierId, suppliers);
          const last = thread.list[thread.list.length - 1];
          return (
            <button
              key={thread.key}
              type="button"
              onClick={() => setActiveKey(thread.key)}
              className={`w-full border-b px-4 py-3 text-left text-sm ${
                current?.key === thread.key ? "bg-primary-soft" : "hover:bg-muted"
              }`}
            >
              <p className="truncate font-semibold">{buyer?.fullName || buyer?.email || "Buyer"}</p>
              <p className="truncate text-xs text-primary">To: {supplier?.name ?? thread.supplierId}</p>
              <p className="truncate text-xs text-muted-foreground">{last.body}</p>
            </button>
          );
        })}
      </aside>
      <section className="flex flex-col">
        {current && (
          <>
            <header className="border-b px-5 py-3 text-sm">
              <span className="font-semibold">
                {users.find((u) => u.id === current.userId)?.fullName || "Buyer"}
              </span>{" "}
              <span className="text-muted-foreground">
                ↔ {getSupplier(current.supplierId, suppliers)?.name ?? current.supplierId}
              </span>
            </header>
            <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
              {current.list.map((msg) => {
                const product = msg.productId ? products.find((p) => p.id === msg.productId) : null;
                const isSupplier = msg.sender !== "buyer";
                return (
                  <div
                    key={msg.id}
                    className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                      isSupplier ? "self-end bg-primary text-primary-foreground" : "self-start bg-muted"
                    }`}
                  >
                    {product && <p className="mb-1 text-xs opacity-75">Re: {product.title}</p>}
                    <p className="whitespace-pre-wrap">{msg.body}</p>
                    <p className="mt-1 text-right text-[10px] opacity-60">
                      {isSupplier ? "Admin/Supplier" : "Buyer"} ·{" "}
                      {new Date(msg.createdAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                );
              })}
            </div>
            <form onSubmit={submit} className="flex items-end gap-2 border-t p-3">
              <Textarea
                rows={2}
                value={reply}
                onChange={(event) => setReply(event.target.value)}
                placeholder="Reply to buyer as supplier…"
                className="resize-none"
              />
              <Button type="submit" size="icon" aria-label="Send reply" disabled={!reply.trim()}>
                <Send />
              </Button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}

function UsersTab({ users, orders }) {
  if (users.length === 0) {
    return (
      <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground shadow-card">
        No registered buyer accounts yet.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border bg-card shadow-card">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-muted text-xs uppercase tracking-wider text-muted-foreground">
          <tr>
            <th className="px-4 py-3">Name</th>
            <th className="px-4 py-3">Email</th>
            <th className="px-4 py-3">Phone</th>
            <th className="px-4 py-3">Location</th>
            <th className="px-4 py-3">Orders</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {users.map((u) => {
            const count = orders.filter((o) => o.userId === u.id).length;
            return (
              <tr key={u.id}>
                <td className="px-4 py-3 font-medium">{u.fullName || "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                <td className="px-4 py-3 text-muted-foreground">{u.phone || "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{u.city || "—"}</td>
                <td className="px-4 py-3 font-display font-bold">{count}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
