import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeftRight,
  BadgeCheck,
  ChevronRight,
  Clock,
  FileText,
  FileUp,
  Heart,
  MapPin,
  MessageSquare,
  Package,
  ShieldCheck,
  ShoppingCart,
  Star,
  X,
} from "lucide-react";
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
import { PHONE, categoryBySlug, formatRs, priceForQty, readUploadFile } from "../lib";
import { useStore } from "../store";

export default function ProductPage() {
  const { id } = useParams();
  const {
    user,
    allProducts,
    getSupplierById,
    getProductRating,
    productReviews = [],
    wishlistIds = [],
    compareIds = [],
    toggleWishlist,
    toggleCompare,
    addProductReview,
    addToCart,
    sendMessage,
    postRfq,
    recordProductView,
    notify,
  } = useStore();
  const product = allProducts.find((item) => item.id === id);
  const supplier = product ? getSupplierById(product.supplierId) : null;
  const category = product ? categoryBySlug(product.category) : null;
  const [qty, setQty] = useState(product?.moq ?? 1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState("");
  const [oemNote, setOemNote] = useState("");
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quoteQty, setQuoteQty] = useState(product?.moq ?? 1);
  const [quoteCity, setQuoteCity] = useState(user?.city || "");
  const [quotePhone, setQuotePhone] = useState(user?.phone || "");
  const [quoteTargetPrice, setQuoteTargetPrice] = useState("");
  const [quoteNotes, setQuoteNotes] = useState("");
  const [quoteAttachment, setQuoteAttachment] = useState(null);
  const [quoteError, setQuoteError] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewError, setReviewError] = useState("");
  const navigate = useNavigate();
  const viewedIdRef = useRef(null);
  useDocumentTitle(product ? `${product.seo?.title || product.title} — store.pk` : "Product not found — store.pk");

  useEffect(() => {
    if (!product) return;
    setQty(product.moq);
    setActiveImageIdx(0);
    setSelectedVariant(Array.isArray(product.variants) && product.variants.length > 0 ? product.variants[0] : "");
    setOemNote("");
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
  const sampleUnitPrice = Number(product.samplePrice) || priceForQty(product, 1);
  const belowMoq = qty < product.moq;
  const related = allProducts.filter((item) => item.category === product.category && item.id !== product.id).slice(0, 4);
  const also = related.length ? related : allProducts.filter((item) => item.id !== product.id).slice(0, 4);
  const inWishlist = wishlistIds.includes(product.id);
  const inCompare = compareIds.includes(product.id);
  const reviewsForProduct = productReviews.filter((r) => r.productId === product.id);
  const ratingInfo = getProductRating ? getProductRating(product.id) : null;
  const variantsList = Array.isArray(product.variants) ? product.variants.filter(Boolean) : [];

  function requireUser() {
    if (user) return false;
    notify("Please sign in first", "Create a free account to order and message suppliers.");
    navigate(`/auth?redirect=${encodeURIComponent(`/product/${product.id}`)}`);
    return true;
  }

  function add(goToCart) {
    if (requireUser() || belowMoq) return;
    const result = addToCart(product.id, qty, {
      isSample: false,
      variant: selectedVariant,
      oemNote,
    });
    if (result && !result.ok) {
      notify("Please sign in first", result.error);
      return;
    }
    if (goToCart) navigate("/cart");
    else notify("Added to cart", `${qty} ${product.unit}s${selectedVariant ? ` (${selectedVariant})` : ""}`);
  }

  function orderSample() {
    if (requireUser()) return;
    const result = addToCart(product.id, 1, {
      isSample: true,
      variant: selectedVariant,
      oemNote,
    });
    if (result && !result.ok) {
      notify("Please sign in first", result.error);
      return;
    }
    notify("Sample added to cart", `1 sample (${formatRs(sampleUnitPrice)}) added — MOQ bypassed.`);
    navigate("/cart");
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
    setQuoteNotes(oemNote ? `Custom / OEM: ${oemNote}` : "");
    setQuoteAttachment(null);
    setQuoteError("");
    setQuoteOpen(true);
  }

  async function handleQuoteAttachment(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const uploaded = await readUploadFile(file, 720, 0.68);
      setQuoteAttachment(uploaded);
    } catch {
      notify("Upload failed", "Could not read that file. Please try an image or PDF.");
    }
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
      product: selectedVariant ? `${product.title} (${selectedVariant})` : product.title,
      productId: product.id,
      supplierId: product.supplierId,
      sellerUserId: product.ownerUserId || supplier?.ownerUserId || null,
      category: product.category,
      quantity: String(parsedQty),
      targetPrice: quoteTargetPrice.trim(),
      city: quoteCity.trim(),
      phone: quotePhone.trim(),
      details: quoteNotes.trim(),
      attachment: quoteAttachment,
    });
    setQuoteOpen(false);
    setQuoteAttachment(null);
    notify("Quote request sent", `${supplier?.name || "Seller"} has 24–48 hours max to quote and fulfill.`);
  }

  function submitReview(event) {
    event.preventDefault();
    if (requireUser()) return;
    setReviewError("");
    const result = addProductReview({
      productId: product.id,
      rating: reviewRating,
      comment: reviewComment,
    });
    if (!result.ok) {
      setReviewError(result.error);
      return;
    }
    setReviewRating(5);
    setReviewComment("");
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
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="flex-1 text-2xl font-bold leading-tight md:text-3xl">{product.title}</h1>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={inWishlist ? "cta" : "outline"}
                  onClick={() => toggleWishlist(product.id)}
                >
                  <Heart className={`size-4 ${inWishlist ? "fill-current" : ""}`} />
                  {inWishlist ? "Saved" : "Save"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={inCompare ? "outline-primary" : "outline"}
                  onClick={() => toggleCompare(product.id)}
                >
                  <ArrowLeftRight className="size-4" />
                  {inCompare ? "Comparing" : "Compare"}
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <span>{product.sold.toLocaleString("en-PK")} {product.unit}s sold · Ships in {product.leadTimeDays} days</span>
              {ratingInfo && (
                <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                  <Star className="size-4 fill-current text-cta" />
                  {ratingInfo.average}/5 · {ratingInfo.count} review{ratingInfo.count === 1 ? "" : "s"}
                </span>
              )}
              {product.oemAvailable && (
                <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">
                  OEM / Custom Logo Available
                </span>
              )}
            </div>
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

          {(variantsList.length > 0 || product.oemAvailable) && (
            <div className="space-y-3 rounded-xl border bg-card p-4">
              {variantsList.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Select Variant / Option
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {variantsList.map((variant) => (
                      <Button
                        key={variant}
                        type="button"
                        size="sm"
                        variant={selectedVariant === variant ? "cta" : "outline"}
                        onClick={() => setSelectedVariant(variant)}
                      >
                        {variant}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
              {product.oemAvailable && (
                <Field label="OEM / Customisation Note (logo, packaging, size — optional)">
                  <Input
                    value={oemNote}
                    onChange={(e) => setOemNote(e.target.value)}
                    placeholder="e.g. Print our store logo on box / custom label"
                  />
                </Field>
              )}
            </div>
          )}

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
            {belowMoq && <p className="text-xs text-destructive">Minimum wholesale order is {product.moq} {product.unit}s (or order 1 sample below).</p>}
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="cta" size="xl" disabled={belowMoq} onClick={() => add(true)}>
              Start order
            </Button>
            <Button variant="outline-primary" size="xl" disabled={belowMoq} onClick={() => add(false)}>
              <ShoppingCart /> Add to cart
            </Button>
            <Button variant="outline" size="xl" onClick={orderSample}>
              <Package /> Order 1 Sample ({formatRs(sampleUnitPrice)})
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

          <section className="space-y-4 rounded-xl border bg-card p-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold">Buyer Reviews ({reviewsForProduct.length})</h2>
                <p className="text-xs text-muted-foreground">
                  {ratingInfo
                    ? `Average rating: ${ratingInfo.average} / 5 stars from ${ratingInfo.count} buyer review(s)`
                    : "No buyer reviews yet — be the first to review this wholesale product."}
                </p>
              </div>
              {ratingInfo && (
                <span className="inline-flex items-center gap-1 rounded-full bg-cta-soft px-3 py-1 text-xs font-bold text-cta">
                  <Star className="size-3.5 fill-current" /> {ratingInfo.average} / 5
                </span>
              )}
            </div>

            {user ? (
              <form onSubmit={submitReview} className="space-y-3 rounded-lg border bg-muted p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">Rate this product</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        aria-label={`Rate ${star} stars`}
                        onClick={() => setReviewRating(star)}
                        className="cursor-pointer p-1"
                      >
                        <Star
                          className={`size-5 ${
                            star <= reviewRating ? "fill-current text-cta" : "text-muted-foreground"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                {reviewError && <p className="text-xs text-destructive">{reviewError}</p>}
                <Textarea
                  rows={2}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share product quality, packaging, supplier response, and delivery experience…"
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" variant="cta">
                    Post Review
                  </Button>
                </div>
              </form>
            ) : (
              <p className="rounded-lg border bg-muted p-3 text-xs text-muted-foreground">
                <Link to={`/auth?redirect=${encodeURIComponent(`/product/${product.id}`)}`} className="font-semibold text-primary hover:underline">
                  Sign in
                </Link>{" "}
                to leave a verified buyer review.
              </p>
            )}

            {reviewsForProduct.length > 0 && (
              <div className="divide-y rounded-lg border bg-card">
                {reviewsForProduct.map((rev) => (
                  <div key={rev.id} className="space-y-1.5 p-4 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{rev.authorName}</span>
                        {rev.authorCity && <span className="text-xs text-muted-foreground">· {rev.authorCity}</span>}
                        {rev.verifiedPurchase && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold uppercase text-primary">
                            <BadgeCheck className="size-3" /> Verified Purchase
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-0.5 text-cta">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="size-3.5 fill-current" />
                        ))}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-foreground">{rev.comment}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(rev.createdAt).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
        {supplier && (
          <aside className="h-fit space-y-4 rounded-xl border bg-card p-5 shadow-card">
            <div className="flex items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-lg bg-primary-deep font-display text-xl font-bold text-primary-foreground">
                {supplier.name.charAt(0)}
              </span>
              <div>
                <Link to={`/supplier/${supplier.id}`} className="font-semibold leading-tight hover:text-primary">{supplier.name}</Link>
                {supplier.verified ? (
                  <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-verified">
                    <BadgeCheck className="size-3.5" /> Verified supplier
                  </p>
                ) : (
                  <p className="mt-0.5 text-xs text-muted-foreground">Pending Verification</p>
                )}
              </div>
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2"><MapPin className="size-4" /> {supplier.city}, Pakistan</li>
              <li className="flex items-center gap-2"><Clock className="size-4" /> {supplier.years} years on store.pk</li>
              <li className="flex items-center gap-2">
                <Star className="size-4" />{" "}
                {ratingInfo ? `${ratingInfo.average}/5 (${ratingInfo.count} reviews)` : `${supplier.rating}/5 rating`} · {supplier.responseRate}% response
              </li>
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
          <div className="space-y-1.5">
            <span className="text-sm font-medium">Reference image / spec file (optional)</span>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-input bg-muted px-3 py-2 text-xs font-medium hover:border-primary">
                <FileUp className="size-4 text-primary" />
                <span>{quoteAttachment ? quoteAttachment.name : "Attach logo, sample photo or PDF"}</span>
                <input type="file" accept="image/*,.pdf" className="sr-only" onChange={handleQuoteAttachment} />
              </label>
              {quoteAttachment && (
                <button
                  type="button"
                  onClick={() => setQuoteAttachment(null)}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs text-destructive hover:underline"
                >
                  <X className="size-3.5" /> Remove
                </button>
              )}
            </div>
          </div>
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
