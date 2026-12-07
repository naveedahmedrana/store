import { useState } from "react";
import { Navigate } from "react-router-dom";
import { FileText, Package, ShieldCheck, Store, Users } from "lucide-react";
import { Button, Input, Select, useDocumentTitle } from "../components/ui";
import { formatRs } from "../lib";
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
  const { user, users, orders, rfqs, applications, updateUserRole, updateOrderStatus, resetPassword, notify } = useStore();
  const [tab, setTab] = useState("users");
  const [editingEmail, setEditingEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  useDocumentTitle("Superadmin — store.pk");

  if (!user) return <Navigate to="/auth?redirect=%2Fadmin" replace />;
  if (user.role !== "superadmin") return <Navigate to="/" replace />;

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

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Users</span>
            <Users className="size-4 text-primary" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold">{users.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Orders</span>
            <Package className="size-4 text-primary" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold">{orders.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>RFQs</span>
            <FileText className="size-4 text-primary" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold">{rfqs.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-card">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Supplier Applications</span>
            <Store className="size-4 text-primary" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold">{applications.length}</p>
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        {[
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
