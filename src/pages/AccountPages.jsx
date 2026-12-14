import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { BadgeCheck, CircleCheck, Clock, FileText, MessageSquare, Package, Send } from "lucide-react";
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
  RadioGroup,
  RadioItem,
  Textarea,
  useDocumentTitle,
} from "../components/ui";
import { PHONE, formatRs, getSlaStatus, payments } from "../lib";
import { useStore } from "../store";

const statusClass = {
  pending: "bg-cta-soft text-cta",
  confirmed: "bg-primary-soft text-primary",
  shipped: "bg-primary-soft text-primary",
  delivered: "bg-primary text-primary-foreground",
  cancelled: "bg-muted text-muted-foreground",
};

const slaToneClass = {
  primary: "bg-primary-soft text-primary",
  cta: "bg-cta-soft text-cta",
  destructive: "bg-cta-soft text-destructive",
};

export function OrdersPage() {
  const { user, orders, rfqs = [], acceptSellerQuote, notify } = useStore();
  const [params] = useSearchParams();
  const placed = params.get("placed");
  const [acceptTarget, setAcceptTarget] = useState(null);
  const [checkoutName, setCheckoutName] = useState("");
  const [checkoutPhone, setCheckoutPhone] = useState("");
  const [checkoutCity, setCheckoutCity] = useState("");
  const [checkoutAddress, setCheckoutAddress] = useState("");
  const [checkoutPayment, setCheckoutPayment] = useState("cod");
  const [acceptError, setAcceptError] = useState("");
  useDocumentTitle("My orders & quotes — store.pk");

  if (!user) {
    const next = placed ? `/orders?placed=${placed}` : "/orders";
    return <Navigate to={`/auth?redirect=${encodeURIComponent(next)}`} replace />;
  }

  const mine = orders.filter((order) => order.userId === user.id);
  const myRfqs = rfqs.filter(
    (rfq) =>
      rfq.buyerUserId === user.id ||
      (user.email && rfq.buyerEmail?.toLowerCase() === user.email.toLowerCase()) ||
      (user.phone && rfq.phone === user.phone)
  );

  function openAcceptModal(rfq, quote) {
    setAcceptTarget({ rfq, quote });
    setCheckoutName(user.fullName || rfq.buyerName || "");
    setCheckoutPhone(user.phone || rfq.phone || "");
    setCheckoutCity(rfq.city || user.city || "");
    setCheckoutAddress(user.address || "");
    setCheckoutPayment("cod");
    setAcceptError("");
  }

  function submitAcceptQuote(event) {
    event.preventDefault();
    if (!acceptTarget) return;
    setAcceptError("");
    if (checkoutName.trim().length < 2) {
      setAcceptError("Enter your name.");
      return;
    }
    if (!PHONE.test(checkoutPhone.trim())) {
      setAcceptError("Enter a Pakistani mobile number, e.g. 0300 1234567.");
      return;
    }
    if (checkoutCity.trim().length < 2) {
      setAcceptError("Enter your delivery city.");
      return;
    }
    if (checkoutAddress.trim().length < 5) {
      setAcceptError("Enter your full delivery address.");
      return;
    }
    const result = acceptSellerQuote(acceptTarget.rfq.id, acceptTarget.quote.id, {
      name: checkoutName.trim(),
      phone: checkoutPhone.trim(),
      city: checkoutCity.trim(),
      address: checkoutAddress.trim(),
      payment: checkoutPayment,
    });
    if (!result.ok) {
      setAcceptError(result.error);
      notify("Couldn't accept quote", result.error);
      return;
    }
    setAcceptTarget(null);
  }

  return (
    <div className="container-page space-y-6 pt-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">My orders & quotes</h1>
          <p className="mt-1 text-sm text-muted-foreground">Signed in as {user.email}</p>
        </div>
        <Button asChild variant="outline-primary">
          <Link to="/rfq">
            <FileText className="size-4" /> Request new quote (24–48h)
          </Link>
        </Button>
      </div>
      {placed && (
        <div className="flex items-center gap-3 rounded-xl border border-primary bg-primary-soft p-4 text-sm">
          <CircleCheck className="size-5 shrink-0 text-primary" />
          <span>Order <strong>{placed}</strong> placed. The seller has 24–48 hours max to confirm and fulfill your order.</span>
        </div>
      )}

      {myRfqs.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold">My Quote Requests ({myRfqs.length})</h2>
            <span className="text-xs text-muted-foreground">Sellers quote within 24–48 hours max</span>
          </div>
          <div className="space-y-4">
            {myRfqs.map((rfq) => {
              const sla = getSlaStatus(rfq.createdAt, rfq.quoteDeadlineAt);
              const quotes = Array.isArray(rfq.quotes) ? rfq.quotes : [];
              return (
                <article key={rfq.id} className="rounded-xl border bg-card shadow-card">
                  <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b px-5 py-3 text-sm">
                    <span className="font-semibold">{rfq.product}</span>
                    <span className="text-muted-foreground">Qty: {rfq.quantity}</span>
                    <span className="text-muted-foreground">{rfq.city}</span>
                    {rfq.targetPrice && (
                      <span className="text-muted-foreground">Target: {formatRs(Number(rfq.targetPrice))}</span>
                    )}
                    <div className="ml-auto flex flex-wrap items-center gap-2">
                      {rfq.status !== "ordered" && rfq.status !== "cancelled" && (
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${slaToneClass[sla.tone]}`}>
                          <Clock className="size-3" /> {sla.label}
                        </span>
                      )}
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold uppercase text-foreground">
                        {rfq.status === "ordered"
                          ? `Ordered (${rfq.orderNumber || ""})`
                          : rfq.status === "cancelled" || rfq.missedSla
                            ? "Cancelled (48h Missed)"
                            : quotes.length > 0
                              ? `${quotes.length} Quote${quotes.length === 1 ? "" : "s"}`
                              : "Awaiting Quote"}
                      </span>
                    </div>
                  </header>
                  {quotes.length === 0 ? (
                    <p className="px-5 py-4 text-xs text-muted-foreground">
                      {rfq.status === "cancelled" || rfq.missedSla || sla.expired
                        ? "This quote request was cancelled because no seller quoted within 48 hours max. Superadmin can follow up with you or you can post a new request."
                        : "Waiting for seller quote(s). Verified sellers respond within 24 to 48 hours max."}
                    </p>
                  ) : (
                    <div className="divide-y">
                      {quotes.map((quote) => (
                        <div key={quote.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 text-sm">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold">{quote.sellerName}</span>
                              <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">
                                Fulfill in {quote.fulfillmentHours}h (24–48h SLA)
                              </span>
                              {quote.status === "accepted" && (
                                <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
                                  Accepted
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Quoted Price: <strong className="text-foreground">{formatRs(quote.unitPrice)}</strong> / unit · Total:{" "}
                              <strong className="text-foreground">{formatRs(quote.totalPrice)}</strong>
                              {quote.sellerPhone ? ` · ${quote.sellerPhone}` : ""}
                              {quote.sellerCity ? ` · ${quote.sellerCity}` : ""}
                            </p>
                            {quote.note && <p className="text-xs text-muted-foreground">Note: {quote.note}</p>}
                          </div>
                          {rfq.status !== "ordered" && (
                            <Button
                              type="button"
                              variant="cta"
                              size="sm"
                              onClick={() => openAcceptModal(rfq, quote)}
                            >
                              Accept Quote & Order
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-xl font-bold">Orders ({mine.length})</h2>
        {mine.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border bg-card py-16 text-center shadow-card">
            <Package className="size-10 text-muted-foreground" />
            <p className="font-display text-lg font-semibold">No orders yet</p>
            <Button asChild variant="cta">
              <Link to="/products">Start sourcing</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {mine.map((order) => {
              const orderSla =
                order.status === "cancelled"
                  ? null
                  : getSlaStatus(
                      order.createdAt,
                      order.quoteDueAt,
                      order.status === "delivered" ? order.fulfilledAt || order.createdAt : null
                    );
              return (
                <article key={order.id} className="rounded-xl border bg-card shadow-card">
                  <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b px-5 py-3 text-sm">
                    <span className="font-semibold">{order.orderNumber}</span>
                    <span className="text-muted-foreground">
                      {new Date(order.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </span>
                    <span className="text-muted-foreground">Deliver to {order.deliveryCity}</span>
                    <span className="text-muted-foreground">
                      {payments.find((method) => method.id === order.paymentMethod)?.label ?? order.paymentMethod}
                    </span>
                    <div className="ml-auto flex flex-wrap items-center gap-2">
                      {orderSla && (
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${slaToneClass[orderSla.tone]}`}>
                          <Clock className="size-3" /> {orderSla.label}
                        </span>
                      )}
                      <span className={`rounded-full px-3 py-0.5 text-xs font-semibold capitalize ${statusClass[order.status] || ""}`}>
                        {order.missedSla && order.status === "cancelled" ? "Cancelled (48h Missed)" : order.status}
                      </span>
                    </div>
                  </header>
                  <ul className="divide-y">
                    {order.items.map((item) => (
                      <li key={item.productId} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                        <Link to={`/product/${item.productId}`} className="min-w-0 truncate hover:text-primary hover:underline">
                          {item.title}
                        </Link>
                        <span className="shrink-0 text-muted-foreground">
                          {item.quantity} {item.unit}s × {formatRs(item.unitPrice)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <footer className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 text-sm">
                    <span className="text-xs text-muted-foreground">
                      {order.status === "cancelled"
                        ? order.autoCancelReason || "Order cancelled."
                        : order.sellerNote
                          ? `Seller update: ${order.sellerNote}`
                          : "24–48h seller fulfillment window"}
                    </span>
                    <div>
                      Total: <span className="ml-2 font-display font-bold">{formatRs(order.total)}</span>
                    </div>
                  </footer>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <Dialog open={Boolean(acceptTarget)} onClose={() => setAcceptTarget(null)}>
        {acceptTarget && (
          <form onSubmit={submitAcceptQuote} className="space-y-4">
            <DialogHeader>
              <DialogTitle className="pr-8">Accept Quote & Place Order</DialogTitle>
              <DialogDescription>
                Order <strong>{acceptTarget.rfq.product}</strong> ({acceptTarget.rfq.quantity} units) from{" "}
                <strong>{acceptTarget.quote.sellerName}</strong> for{" "}
                <strong>{formatRs(acceptTarget.quote.totalPrice)}</strong> ({acceptTarget.quote.fulfillmentHours}h fulfillment).
              </DialogDescription>
            </DialogHeader>
            {acceptError && (
              <p className="rounded-lg border border-destructive/50 bg-muted p-2.5 text-xs text-destructive">
                {acceptError}
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name *">
                <Input value={checkoutName} onChange={(e) => setCheckoutName(e.target.value)} required />
              </Field>
              <Field label="Mobile number *">
                <Input value={checkoutPhone} onChange={(e) => setCheckoutPhone(e.target.value)} required />
              </Field>
            </div>
            <Field label="Delivery city *">
              <Input value={checkoutCity} onChange={(e) => setCheckoutCity(e.target.value)} required />
            </Field>
            <Field label="Delivery address *">
              <Input value={checkoutAddress} onChange={(e) => setCheckoutAddress(e.target.value)} placeholder="Shop / street / area" required />
            </Field>
            <div className="space-y-2">
              <Label>Payment method</Label>
              <RadioGroup value={checkoutPayment} className="grid grid-cols-2 gap-2">
                {payments.map((method) => (
                  <RadioItem
                    key={method.id}
                    checked={checkoutPayment === method.id}
                    onSelect={() => setCheckoutPayment(method.id)}
                  >
                    {method.label}
                  </RadioItem>
                ))}
              </RadioGroup>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAcceptTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="cta">
                Confirm Order ({formatRs(acceptTarget.quote.totalPrice)})
              </Button>
            </DialogFooter>
          </form>
        )}
      </Dialog>
    </div>
  );
}

export function MessagesPage() {
  const { user, messages, allProducts, getSupplierById, sendMessage, notify } = useStore();
  const [params] = useSearchParams();
  const supplierParam = params.get("supplier") || undefined;
  const [draft, setDraft] = useState("");
  useDocumentTitle("Messages — store.pk");

  if (!user) {
    const redirect = supplierParam ? `/messages?supplier=${supplierParam}` : "/messages";
    return <Navigate to={`/auth?redirect=${encodeURIComponent(redirect)}`} replace />;
  }

  const mine = messages.filter((message) => message.userId === user.id);
  const newestFirst = [...mine].reverse();
  const supplierIds = Array.from(new Set(newestFirst.map((message) => message.supplierId)));
  const activeId = supplierParam ?? supplierIds[0];
  const active = activeId ? getSupplierById(activeId) : undefined;
  const thread = mine.filter((message) => message.supplierId === activeId);

  function send(event) {
    event.preventDefault();
    if (!activeId) return;
    const result = sendMessage({ supplierId: activeId, body: draft });
    if (!result.ok) {
      notify("Couldn't send", result.error);
      return;
    }
    setDraft("");
  }

  if (supplierIds.length === 0 && !supplierParam) {
    return (
      <div className="container-page flex flex-col items-center gap-3 py-24 text-center">
        <MessageSquare className="size-12 text-muted-foreground" />
        <h1 className="text-2xl font-bold">No messages yet</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Open any product and tap “Contact supplier” to ask about prices, samples or delivery.
        </p>
        <Button asChild variant="cta" className="mt-2">
          <Link to="/products">Browse products</Link>
        </Button>
      </div>
    );
  }

  const listIds = supplierParam && !supplierIds.includes(supplierParam) ? [supplierParam, ...supplierIds] : supplierIds;

  return (
    <div className="container-page pt-8">
      <h1 className="mb-6 text-3xl font-bold">Messages</h1>
      <div className="grid min-h-[520px] overflow-hidden rounded-2xl border bg-card shadow-card md:grid-cols-[280px_1fr]">
        <aside className="border-b md:border-b-0 md:border-r">
          {listIds.map((id) => {
            const supplier = getSupplierById(id);
            const last = newestFirst.find((message) => message.supplierId === id);
            return (
              <Link
                key={id}
                to={`/messages?supplier=${id}`}
                className={`flex items-center gap-3 border-b px-4 py-3 ${id === activeId ? "bg-primary-soft" : "hover:bg-muted"}`}
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-deep font-display font-bold text-primary-foreground">
                  {supplier?.name.charAt(0) ?? "?"}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{supplier?.name ?? id}</span>
                  <span className="block truncate text-xs text-muted-foreground">{last?.body ?? "New conversation"}</span>
                </span>
              </Link>
            );
          })}
        </aside>
        <section className="flex flex-col">
          {active && (
            <header className="flex items-center gap-2 border-b px-5 py-3">
              <p className="font-semibold">{active.name}</p>
              {active.verified && <BadgeCheck className="size-4 text-verified" />}
              <span className="text-xs text-muted-foreground">· {active.city} · replies within 24 hours</span>
            </header>
          )}
          <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
            {thread.length === 0 && <p className="m-auto text-sm text-muted-foreground">Start the conversation below.</p>}
            {thread.map((message) => {
              const product = message.productId ? allProducts.find((item) => item.id === message.productId) : undefined;
              const mineMessage = message.sender === "buyer";
              return (
                <div
                  key={message.id}
                  className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                    mineMessage ? "self-end bg-primary text-primary-foreground" : "self-start bg-muted"
                  }`}
                >
                  {product && <p className="mb-1 text-xs opacity-75">Re: {product.title}</p>}
                  <p className="whitespace-pre-wrap">{message.body}</p>
                  <p className="mt-1 text-right text-[10px] opacity-60">
                    {new Date(message.createdAt).toLocaleString("en-GB", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              );
            })}
          </div>
          {activeId && (
            <form onSubmit={send} className="flex items-end gap-2 border-t p-3">
              <Textarea
                rows={2}
                value={draft}
                maxLength={2000}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Write a message…"
                className="resize-none"
              />
              <Button type="submit" size="icon" aria-label="Send" disabled={!draft.trim()}>
                <Send />
              </Button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}