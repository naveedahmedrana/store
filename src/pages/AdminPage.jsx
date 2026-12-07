import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Award, Eye, FileText, Package, ShieldCheck, Store, TrendingUp, Users } from "lucide-react";
import { Button, Input, Select, useDocumentTitle } from "../components/ui";
import { categoryBySlug, formatRs, getSupplier, products } from "../lib";
import { useStore } from "../store";

const roleOptions = [
  { value: "buyer", label: "Buyer" },
  { value: "superadmin", label: "Superadmin" },
];

const statusOptions = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

export default function AdminPage() {
  const {
    user,
    users,
    orders,
    rfqs,
    applications,
    productViews = {},
    updateUserRole,
    updateOrderStatus,
    resetPassword,
    notify,
  } = useStore();
  const [tab, setTab] = useState("top10");
  const [editingEmail, setEditingEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  useDocumentTitle("Superadmin — store.pk");

  if (!user) return <Navigate to="/auth?redirect=%2Fadmin" replace />;
  if (user.role !== "superadmin") return <Navigate to="/" replace />;

  const activeOrders = orders.filter((order) => order.status !== "cancelled");

  const orderSalesByProduct = {};
  for (const order of activeOrders) {
    for (const item of order.items || []) {
      const prev = orderSalesByProduct[item.productId] || { units: 0, revenue: 0 };
      orderSalesByProduct[item.productId] = {
        units: prev.units + (item.quantity || 0),
        revenue: prev.revenue + (item.lineTotal || 0),
      };
    }
  }

  const topSellingProducts = products
    .map((product) => {
      const extra = orderSalesByProduct[product.id] || { units: 0, revenue: 0 };
      const totalSold = (product.sold || 0) + extra.units;
      return {
        product,
        totalSold,
        orderUnits: extra.units,
        orderRevenue: extra.revenue,
        supplier: getSupplier(product.supplierId),
        category: categoryBySlug(product.category),
      };
    })
    .sort((a, b) => b.totalSold - a.totalSold || a.product.title.localeCompare(b.product.title))
    .slice(0, 10);

  const productViewList = products
    .map((product) => ({
      product,
      views: productViews[product.id] || 0,
      supplier: getSupplier(product.supplierId),
      category: categoryBySlug(product.category),
    }))
    .sort((a, b) => b.views - a.views || a.product.title.localeCompare(b.product.title));

  const topViewedProducts = productViewList.slice(0, 10);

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
    };
    const orderUnits = (order.items || []).reduce((sum, item) => sum + (item.quantity || 0), 0);
    existing.ordersCount += 1;
    existing.totalUnits += orderUnits;
    existing.totalSpent += order.total || 0;
    customerMap.set(key, existing);
  }

  const topCustomers = Array.from(customerMap.values())
    .sort((a, b) => b.totalSpent - a.totalSpent || b.ordersCount - a.ordersCount)
    .slice(0, 10);

  const totalViews = productViewList.reduce((sum, item) => sum + item.views, 0);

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
        <div className="rounded-xl border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Product Views</span>
            <Eye className="size-4 text-primary" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums">{totalViews}</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Users</span>
            <Users className="size-4 text-primary" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums">{users.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Orders</span>
            <Package className="size-4 text-primary" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums">{orders.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>RFQs</span>
            <FileText className="size-4 text-primary" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums">{rfqs.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Suppliers</span>
            <Store className="size-4 text-primary" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums">{applications.length}</p>
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        {[
          { id: "top10", label: "Top 10 Reports" },
          { id: "views", label: `All Product Views (${totalViews})` },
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

      {tab === "top10" && (
        <section className="grid gap-6 xl:grid-cols-3">
          <article className="rounded-xl border bg-card shadow-card">
            <header className="flex items-center justify-between gap-2 border-b px-5 py-3.5">
              <div className="flex items-center gap-2">
                <TrendingUp className="size-4 text-cta" />
                <h2 className="font-semibold">Top 10 Selling Products</h2>
              </div>
              <span className="text-xs text-muted-foreground">Desc by sold</span>
            </header>
            <div className="divide-y">
              {topSellingProducts.map(({ product, totalSold, orderUnits }, index) => (
                <div key={product.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="w-6 shrink-0 font-display text-xs font-bold text-muted-foreground tabular-nums">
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
                      <Link to={`/product/${product.id}`} className="block truncate text-sm font-semibold hover:text-primary">
                        {product.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {totalSold.toLocaleString("en-PK")} {product.unit}s sold
                        {orderUnits > 0 ? ` (+${orderUnits} orders)` : ""}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-cta-soft px-2.5 py-0.5 text-xs font-semibold text-cta tabular-nums">
                    {totalSold.toLocaleString("en-PK")}
                  </span>
                </div>
              ))}
            </div>
          </article>

          <article className="rounded-xl border bg-card shadow-card">
            <header className="flex items-center justify-between gap-2 border-b px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Eye className="size-4 text-primary" />
                <h2 className="font-semibold">Top 10 Viewed Products</h2>
              </div>
              <span className="text-xs text-muted-foreground">Desc by views</span>
            </header>
            <div className="divide-y">
              {topViewedProducts.map(({ product, views, category }, index) => (
                <div key={product.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="w-6 shrink-0 font-display text-xs font-bold text-muted-foreground tabular-nums">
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
                      <Link to={`/product/${product.id}`} className="block truncate text-sm font-semibold hover:text-primary">
                        {product.title}
                      </Link>
                      <p className="truncate text-xs text-muted-foreground">{category?.name ?? product.category}</p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                      views > 0 ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {views} {views === 1 ? "view" : "views"}
                  </span>
                </div>
              ))}
            </div>
          </article>

          <article className="rounded-xl border bg-card shadow-card">
            <header className="flex items-center justify-between gap-2 border-b px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Award className="size-4 text-cta" />
                <h2 className="font-semibold">Top 10 Customers</h2>
              </div>
              <span className="text-xs text-muted-foreground">Desc by spend</span>
            </header>
            {topCustomers.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                No customer orders yet. Placed orders will rank top customers here.
              </p>
            ) : (
              <div className="divide-y">
                {topCustomers.map((customer, index) => (
                  <div key={customer.key} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="w-6 shrink-0 font-display text-xs font-bold text-muted-foreground tabular-nums">
                        #{index + 1}
                      </span>
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-bold uppercase text-primary">
                        {customer.name.charAt(0)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{customer.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {customer.ordersCount} {customer.ordersCount === 1 ? "order" : "orders"} · {customer.totalUnits} units
                          {customer.city ? ` · ${customer.city}` : ""}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-display text-xs font-bold text-primary tabular-nums">
                      {formatRs(customer.totalSpent)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </article>
        </section>
      )}

      {tab === "views" && (
        <section className="rounded-xl border bg-card shadow-card">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3">
            <h2 className="font-semibold">Product-wise views (highest to lowest)</h2>
            <span className="text-xs text-muted-foreground">Sorted descending by views</span>
          </header>
          <div className="divide-y">
            {productViewList.map(({ product, views, supplier, category }, index) => (
              <div key={product.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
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
                    <Link to={`/product/${product.id}`} className="block truncate font-semibold hover:text-primary">
                      {product.title}
                    </Link>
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
              </div>
            ))}
          </div>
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
                        <p className="font-semibold">{account.fullName || "User"}</p>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            role === "superadmin" ? "bg-cta-soft text-cta" : "bg-primary-soft text-primary"
                          }`}
                        >
                          {role}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {account.email} {account.city ? `· ${account.city}` : ""} {account.phone ? `· ${account.phone}` : ""}
                      </p>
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
                <div key={order.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                  <div>
                    <p className="font-semibold">
                      {order.orderNumber} · {order.name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {order.deliveryCity} · {order.items.length} item(s) · {formatRs(order.total)}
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
    </div>
  );
}
