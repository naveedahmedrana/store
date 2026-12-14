import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BadgeCheck, ChevronRight, Clock, FileText, MapPin, MessageSquare, ShieldCheck, ShoppingCart, Star } from "lucide-react";
import ProductCard from "../components/ProductCard";
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  Input,
  Textarea,
  useDocumentTitle,
} from "../components/ui";
import { PHONE, categoryBySlug, formatRs, priceForQty } from "../lib";
import { useStore } from "../store";

export default function ProductPage() {
  const { id } = useParams();
  const { user, allProducts, getSupplierById, addToCart, sendMessage, postRfq, recordProductView, notify } = useStore();
  const product = allProducts.find((item) => item.id === id);
  const supplier = product ? getSupplierById(product.supplierId) : null;
  const category = product ? categoryBySlug(product.category) : null;
  const [qty, setQty] = useState(product?.moq ?? 1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quoteQty, setQuoteQty] = useState(product?.moq ?? 1);
  const [quoteCity, setQuoteCity] = useState(user?.city || "");
  const [quotePhone, setQuotePhone] = useState(user?.phone || "");
  const [quoteTargetPrice, setQuoteTargetPrice] = useState("");
  const [quoteNotes, setQuoteNotes] = useState("");
  const [quoteError, setQuoteError] = useState("");
  const navigate = useNavigate();
  const viewedIdRef = useRef(null);
  useDocumentTitle(product ? `${product.seo?.title || product.title} — store.pk` : "Product not found — store.pk");

  useEffect(() => {
    if (!product) return;
    setQty(product.moq);
    setActiveImageIdx(0);
    if (viewedIdRef.current === product.id) return;
    viewedIdRef.current = product.id;
    recordProductView(product.id);
  }, [product, recordProductView]);

  if (!product) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="text-2xl font-bold">Product not found</h1>
        <Link to="/products" className="mt-4 inline-block text-primary hover:underline">
          Browse all products
        </Link>
      </div>
    );
  }

  const unitPrice = priceForQty(product, qty);
  const belowMoq = qty < product.moq;
  const related = allProducts.filter((item) => item.category === product.category && item.id !== product.id).slice(0, 4);
  const also = related.length ? related : allProducts.filter((item) => item.id !== product.id).slice(0, 4);

  function requireUser() {
    if (user) return false;
    notify("Please sign in first", "Create a free account to order and message suppliers.");
    navigate(`/auth?redirect=${encodeURIComponent(`/product/${product.id}`)}`);
    return true;
  }

  function add(goToCart) {
    if (requireUser() || belowMoq) return;
    const result = addToCart(product.id, qty);
    if (result && !result.ok) {
      notify("Please sign in first", result.error);
      return;
    }
    if (goToCart) navigate("/cart");
    else notify("Added to cart", `${qty} ${product.unit}s`);
  }

  function send() {
    if (requireUser() || !supplier) return;
    const result = sendMessage({ supplierId: supplier.id, productId: product.id, body });
    if (!result.ok) {
      notify("Couldn't send message", result.error);
      return;
    }
    setOpen(false);
    setBody("");
    notify("Message sent", `${supplier.name} usually replies within 24 hours.`);
  }

  function openQuoteModal() {
    if (requireUser()) return;
    setQuoteQty(Math.max(product.moq, qty || product.moq));
    setQuoteCity(user?.city || "");
    setQuotePhone(user?.phone || "");
    setQuoteTargetPrice("");
    setQuoteNotes("");
    setQuoteError("");
    setQuoteOpen(true);
  }

  function submitQuoteRequest(event) {
    event.preventDefault();
    setQuoteError("");
    const parsedQty = Math.floor(Number(quoteQty) || 0);
    if (parsedQty < 1) {
      setQuoteError("Enter a valid quantity.");
      return;
    }
    if (quoteCity.trim().length < 2) {
      setQuoteError("Enter your delivery city.");
      return;
    }
    if (!PHONE.test(quotePhone.trim())) {
      setQuoteError("Enter a Pakistani mobile number, e.g. 0300 1234567.");
      return;
    }
    postRfq({
      product: product.title,
      productId: product.id,
      supplierId: product.supplierId,
      sellerUserId: product.ownerUserId || supplier?.ownerUserId || null,
      category: product.category,
      quantity: String(parsedQty),
      targetPrice: quoteTargetPrice.trim(),
      city: quoteCity.trim(),
      phone: quotePhone.trim(),
      details: quoteNotes.trim(),
    });
    setQuoteOpen(false);
    notify("Quote request sent", `${supplier?.name || "Seller"} has 24–48 hours max to quote and fulfill.`);
  }

  const gallery = Array.isArray(product.images) && product.images.length > 0 ? product.images : [product.image];
  const mainImage = gallery[activeImageIdx] || product.image;
  const hasDiscount = Boolean(product.regularPrice && product.salePrice && product.salePrice < product.regularPrice);

  return (
    <div className="container-page space-y-12 pt-6">
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link to="/" className="hover:text-primary">Home</Link>
        <ChevronRight className="size-3" />
        {category && (
          <>
            <Link to={`/products?category=${category.slug}`} className="hover:text-primary">{category.name}</Link>
            <ChevronRight className="size-3" />
          </>
        )}
        <span className="truncate text-foreground">{product.title}</span>
      </nav>

      <section className="grid gap-8 lg:grid-cols-[1fr_1fr_300px]">
        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl border bg-card">
            <img src={mainImage} alt={product.title} width="816" height="816" className="aspect-square size-full object-cover" />
          </div>
          {gallery.length > 1 && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {gallery.map((src, idx) => (
                <button
                  key={`${src.slice(0, 32)}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`cursor-pointer overflow-hidden rounded-lg border-2 bg-card ${
                    idx === activeImageIdx ? "border-primary" : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                >
                  <img src={src} alt={`${product.title} view ${idx + 1}`} className="aspect-square size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="space-y-6">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold leading-tight md:text-3xl">{product.title}</h1>
            <p className="text-sm text-muted-foreground">
              {product.sold.toLocaleString("en-PK")} {product.unit}s sold · Ships in {product.leadTimeDays} days
            </p>
            {hasDiscount && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="rounded-full bg-cta px-2.5 py-0.5 text-xs font-semibold text-cta-foreground">
                  Sale Price
                </span>
                <span className="font-display font-bold text-foreground">{formatRs(product.salePrice)}</span>
                <del className="text-muted-foreground">{formatRs(product.regularPrice)}</del>
              </div>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-cta-soft p-4">
            {product.tiers.map((tier, index) => {
              const next = product.tiers[index + 1];
              const active = unitPrice === tier.price && !belowMoq;
              return (
                <div key={tier.minQty} className={`rounded-lg p-2 ${active ? "bg-card shadow-card" : ""}`}>
                  <p className="font-display text-xl font-bold">{formatRs(tier.price)}</p>
                  <p className="text-xs text-muted-foreground">
                    {next ? `${tier.minQty} – ${next.minQty - 1}` : `≥ ${tier.minQty}`} {product.unit}s
                  </p>
                </div>
              );
            })}
          </div>
          <div className="space-y-3">
            <label htmlFor="qty" className="text-sm font-semibold">Quantity ({product.unit}s)</label>
            <div className="flex items-center gap-3">
              <input
                id="qty"
                type="number"
                min="1"
                value={qty}
                onChange={(event) => setQty(Math.max(0, Number(event.target.value) || 0))}
                className="h-11 w-32 rounded-full border bg-card px-4 text-sm outline-none focus:border-primary"
              />
              <p className="text-sm">
                Total: <span className="font-display text-lg font-bold">{formatRs(unitPrice * qty)}</span>
              </p>
            </div>
            {belowMoq && <p className="text-xs text-destructive">Minimum order is {product.moq} {product.unit}s.</p>}
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="cta" size="xl" disabled={belowMoq} onClick={() => add(true)}>
              Start order
            </Button>
            <Button variant="outline-primary" size="xl" disabled={belowMoq} onClick={() => add(false)}>
              <ShoppingCart /> Add to cart
            </Button>
            <Button variant="outline" size="xl" onClick={openQuoteModal}>
              <FileText /> Request Quote (24–48h)
            </Button>
            <Button
              variant="ghost"
              size="xl"
              className="text-primary"
              onClick={() => (requireUser() ? null : setOpen(true))}
            >
              <MessageSquare /> Contact supplier
            </Button>
          </div>
          <div className="flex items-center gap-2 rounded-xl border bg-card p-4 text-sm">
            <ShieldCheck className="size-5 shrink-0 text-primary" />
            <span>
              <Link to="/trade-assurance" className="font-semibold hover:underline">Trade Assurance</Link>
              {" "}— your payment is protected until you receive your order.
            </span>
          </div>
          <div className="space-y-3">
            <h2 className="text-lg font-bold">Product details</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">{product.description}</p>
            <dl className="divide-y rounded-xl border bg-card text-sm">
              {Object.entries(product.specs).map(([key, value]) => (
                <div key={key} className="grid grid-cols-[140px_1fr] gap-4 px-4 py-2.5">
                  <dt className="text-muted-foreground">{key}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            {product.seo?.tags?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {product.seo.tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        {supplier && (
          <aside className="h-fit space-y-4 rounded-xl border bg-card p-5 shadow-card">
            <div className="flex items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-lg bg-primary-deep font-display text-xl font-bold text-primary-foreground">
                {supplier.name.charAt(0)}
              </span>
              <div>
                <Link to={`/supplier/${supplier.id}`} className="font-semibold leading-tight hover:text-primary">{supplier.name}</Link>
                {supplier.verified && (
                  <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-verified">
                    <BadgeCheck className="size-3.5" /> Verified supplier
                  </p>
                )}
              </div>
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2"><MapPin className="size-4" /> {supplier.city}, Pakistan</li>
              <li className="flex items-center gap-2"><Clock className="size-4" /> {supplier.years} years on store.pk</li>
              <li className="flex items-center gap-2"><Star className="size-4" /> {supplier.rating}/5 rating · {supplier.responseRate}% response</li>
            </ul>
            <Button asChild variant="outline-primary" className="w-full">
              <Link to={`/supplier/${supplier.id}`}>View supplier profile</Link>
            </Button>
          </aside>
        )}
      </section>

      <section className="space-y-5">
        <h2 className="text-2xl font-bold">You may also like</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {also.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>

      {supplier && (
        <Dialog open={open} onClose={() => setOpen(false)}>
          <DialogHeader>
            <DialogTitle>Message {supplier.name}</DialogTitle>
            <DialogDescription>Ask about pricing, samples, customisation or delivery.</DialogDescription>
          </DialogHeader>
          <Textarea
            rows={5}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder={`Hi, I'm interested in ${qty} ${product.unit}s. Could you share your best price and delivery time to Lahore?`}
          />
          <DialogFooter>
            <Button disabled={!body.trim()} onClick={send}>
              Send message
            </Button>
          </DialogFooter>
        </Dialog>
      )}

      <Dialog open={quoteOpen} onClose={() => setQuoteOpen(false)}>
        <form onSubmit={submitQuoteRequest} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="pr-8">Request Quote (24–48h Max SLA)</DialogTitle>
            <DialogDescription>
              Ask {supplier?.name || "this seller"} for a wholesale quote on <strong>{product.title}</strong>. Seller must respond within 24 to 48 hours max.
            </DialogDescription>
          </DialogHeader>
          {quoteError && (
            <p className="rounded-lg border border-destructive/50 bg-muted p-2.5 text-xs text-destructive">
              {quoteError}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={`Quantity (${product.unit}s) *`}>
              <Input
                type="number"
                min="1"
                value={quoteQty}
                onChange={(e) => setQuoteQty(e.target.value)}
                required
              />
            </Field>
            <Field label="Target Price / unit (optional PKR)">
              <Input
                type="number"
                min="1"
                value={quoteTargetPrice}
                onChange={(e) => setQuoteTargetPrice(e.target.value)}
                placeholder={`Current: ${unitPrice}`}
              />
            </Field>
            <Field label="Delivery city *">
              <Input
                value={quoteCity}
                onChange={(e) => setQuoteCity(e.target.value)}
                placeholder="Lahore"
                required
              />
            </Field>
            <Field label="Mobile number *">
              <Input
                value={quotePhone}
                onChange={(e) => setQuotePhone(e.target.value)}
                placeholder="0300 1234567"
                required
              />
            </Field>
          </div>
          <Field label="Quote details (optional)">
            <Textarea
              rows={3}
              value={quoteNotes}
              onChange={(e) => setQuoteNotes(e.target.value)}
              placeholder="Packaging, customization, or delivery timeline requirements…"
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setQuoteOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="cta">
              Send Quote Request
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </div>
  );
}
