import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeftRight,
  BadgeCheck,
  Banknote,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  FileUp,
  Heart,
  HelpCircle,
  Info,
  MapPin,
  MessageSquare,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Send,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Star,
  Store,
  Truck,
  X,
} from "lucide-react";
import PakistanLocationFields from "../components/PakistanLocationFields";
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
import { ALL_PAKISTAN_CITIES, inferDistrictFromCity } from "../data/pakistanLocations";
import { PHONE, SHIPPING_OPTIONS, categoryBySlug, formatRs, priceForQty, readUploadFile, subcategoryBySlug } from "../lib";
import { useStore } from "../store";

function ProductDetailsContent({ product, compact = false }) {
  return (
    <>
      {compact ? (
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Product details & specifications
        </p>
      ) : (
        <h2 className="text-xl font-bold">Product details & specifications</h2>
      )}
      <p className={compact ? "text-xs leading-relaxed text-muted-foreground" : "text-sm leading-relaxed text-muted-foreground"}>
        {product.description}
      </p>
      <dl className={compact ? "divide-y rounded-lg border bg-card text-xs" : "divide-y rounded-xl border bg-muted text-sm"}>
        {Object.entries(product.specs).map(([key, value]) =>
          compact ? (
            <div key={key} className="flex items-start justify-between gap-2 px-3 py-2">
              <dt className="text-muted-foreground">{key}</dt>
              <dd className="text-right font-medium text-foreground">{value}</dd>
            </div>
          ) : (
            <div key={key} className="grid grid-cols-[140px_1fr] gap-4 px-4 py-2.5">
              <dt className="text-muted-foreground">{key}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          )
        )}
      </dl>
      {product.seo?.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {product.seo.tags.map((tag) => (
            <span
              key={tag}
              className={`rounded-full px-2.5 py-0.5 text-xs text-muted-foreground ${compact ? "border bg-card text-[11px]" : "bg-muted"}`}
            >
              #{tag}
            </span>
          ))}
        </div>
      )}
    </>
  );
}

export default function ProductPage() {
  const { id } = useParams();
  const {
    user,
    allProducts,
    getSupplierById,
    getProductRating,
    productReviews = [],
    productQuestions = [],
    messages = [],
    wishlistIds = [],
    compareIds = [],
    preferredShippingMethod = "standard",
    preferredLocation = null,
    toggleWishlist,
    toggleCompare,
    addProductReview,
    addProductQuestion,
    answerProductQuestion,
    setPreferredDelivery,
    addToCart,
    sendMessage,
    postRfq,
    recordProductView,
    notify,
  } = useStore();
  const product = allProducts.find((item) => item.id === id);
  const supplier = product ? getSupplierById(product.supplierId) : null;
  const category = product ? categoryBySlug(product.category) : null;
  const subcategory = product && product.subcategory ? subcategoryBySlug(product.category, product.subcategory) : null;

  const [qtyInput, setQtyInput] = useState("1");
  const qty = Math.max(1, Number.parseInt(qtyInput, 10) || 1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState("");
  const [oemNote, setOemNote] = useState("");

  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");

  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quoteQty, setQuoteQty] = useState("1");
  const [quoteCity, setQuoteCity] = useState(user?.city || "");
  const [quotePhone, setQuotePhone] = useState(user?.phone || "");
  const [quoteTargetPrice, setQuoteTargetPrice] = useState("");
  const [quoteNotes, setQuoteNotes] = useState("");
  const [quoteAttachment, setQuoteAttachment] = useState(null);
  const [quoteError, setQuoteError] = useState("");

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewError, setReviewError] = useState("");

  const [questionDraft, setQuestionDraft] = useState("");
  const [questionError, setQuestionError] = useState("");
  const [answerDrafts, setAnswerDrafts] = useState({});

  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [locDistrict, setLocDistrict] = useState("");
  const [locTehsil, setLocTehsil] = useState("");
  const [locCity, setLocCity] = useState("");
  const [locAddress, setLocAddress] = useState("");

  const navigate = useNavigate();
  const viewedIdRef = useRef(null);
  useDocumentTitle(product ? `${product.seo?.title || product.title} — store.pk` : "Product not found — store.pk");

  useEffect(() => {
    if (!product) return;
    setQtyInput("1");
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
  const regularPrice = Number(product.regularPrice) || 0;
  const hasDiscount = regularPrice > unitPrice;
  const discountPct = hasDiscount ? Math.round(((regularPrice - unitPrice) / regularPrice) * 100) : 0;

  const related = allProducts.filter((item) => item.category === product.category && item.id !== product.id).slice(0, 4);
  const also = related.length ? related : allProducts.filter((item) => item.id !== product.id).slice(0, 4);

  const inWishlist = wishlistIds.includes(product.id);
  const inCompare = compareIds.includes(product.id);
  const reviewsForProduct = productReviews.filter((r) => r.productId === product.id);
  const questionsForProduct = productQuestions.filter((q) => q.productId === product.id);
  const answeredQuestionsCount = questionsForProduct.filter((q) => Boolean(q.answer)).length;
  const ratingInfo = getProductRating ? getProductRating(product.id) : null;
  const variantsList = Array.isArray(product.variants) ? product.variants.filter(Boolean) : [];

  const gallery = Array.isArray(product.images) && product.images.length > 0 ? product.images : [product.image];
  const mainImage = gallery[activeImageIdx] || product.image;

  const currentCity = preferredLocation?.city || user?.city || "Lahore";
  const currentTehsil = preferredLocation?.tehsil || user?.tehsil || "";
  const currentDistrict = preferredLocation?.district || user?.district || inferDistrictFromCity(currentCity) || "";
  const locationDisplay = [currentDistrict, currentTehsil, currentCity].filter(Boolean).join(", ");

  const canAnswerQuestions =
    user &&
    (user.role === "superadmin" ||
      (user.role === "seller" &&
        ((product.ownerUserId && product.ownerUserId === user.id) ||
          (user.supplierId && product.supplierId === user.supplierId))));

  function requireUser() {
    if (user) return false;
    notify("Please sign in first", "Create a free account to order and message suppliers.");
    navigate(`/auth?redirect=${encodeURIComponent(`/product/${product.id}`)}`);
    return true;
  }

  function handleQtyChange(event) {
    const digitsOnly = event.target.value.replace(/[^0-9]/g, "");
    if (digitsOnly === "") {
      setQtyInput("");
      return;
    }
    const parsed = Number.parseInt(digitsOnly, 10);
    setQtyInput(String(parsed < 1 ? 1 : parsed));
  }

  function stepQty(delta) {
    const next = Math.max(1, qty + delta);
    setQtyInput(String(next));
  }

  function add(goToCart) {
    if (requireUser()) return;
    const safeQty = Math.max(1, Number.parseInt(qtyInput, 10) || 1);
    setQtyInput(String(safeQty));
    const result = addToCart(product.id, safeQty, {
      isSample: false,
      variant: selectedVariant,
      oemNote,
    });
    if (result && !result.ok) {
      notify("Please sign in first", result.error);
      return;
    }
    if (goToCart) navigate("/cart");
    else notify("Added to cart", `${safeQty} ${product.unit}s${selectedVariant ? ` (${selectedVariant})` : ""}`);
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
    notify("Sample added to cart", `1 sample (${formatRs(sampleUnitPrice)}) added.`);
    navigate("/cart");
  }

  function handleShare() {
    const url = window.location.href;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(
        () => notify("Link copied", "Product link copied to your clipboard."),
        () => notify("Share link", url)
      );
    } else {
      notify("Share link", url);
    }
  }

  function openLocationPicker() {
    setLocDistrict(currentDistrict);
    setLocTehsil(currentTehsil);
    setLocCity(currentCity);
    setLocAddress(preferredLocation?.address || user?.address || "");
    setLocationModalOpen(true);
  }

  function saveLocationPicker(event) {
    event.preventDefault();
    if (!locDistrict || !locTehsil || !locCity) {
      notify("Location required", "Please select your District, Tehsil, and City.");
      return;
    }
    setPreferredDelivery({
      shippingMethod: preferredShippingMethod,
      location: {
        district: locDistrict,
        tehsil: locTehsil,
        city: locCity,
        address: locAddress.trim(),
      },
    });
    setLocationModalOpen(false);
    notify("Delivery location updated", `${locCity}, ${locTehsil}, ${locDistrict}`);
  }

  function send(event) {
    if (event) event.preventDefault();
    if (requireUser() || !supplier) return;
    const result = sendMessage({ supplierId: supplier.id, productId: product.id, body });
    if (!result.ok) {
      notify("Couldn't send message", result.error);
      return;
    }
    setBody("");
    notify("Message sent", `Delivered to ${supplier.name}'s Seller Inbox.`);
  }

  function openQuoteModal() {
    if (requireUser()) return;
    setQuoteQty(String(Math.max(1, qty)));
    setQuoteCity(currentCity || "");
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
      setQuoteError("Select your delivery city.");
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

  function submitQuestion(event) {
    event.preventDefault();
    if (requireUser()) return;
    setQuestionError("");
    const result = addProductQuestion({ productId: product.id, question: questionDraft });
    if (!result.ok) {
      setQuestionError(result.error);
      return;
    }
    setQuestionDraft("");
  }

  function submitAnswer(event, questionId) {
    event.preventDefault();
    const text = answerDrafts[questionId] || "";
    const result = answerProductQuestion({ questionId, answer: text });
    if (!result.ok) {
      notify("Couldn't post answer", result.error);
      return;
    }
    setAnswerDrafts((prev) => ({ ...prev, [questionId]: "" }));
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

  return (
    <div className="container-page space-y-6 pt-6">
      <nav className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
        <Link to="/" className="hover:text-primary">Home</Link>
        <ChevronRight className="size-3" />
        {category && (
          <>
            <Link to={`/products?category=${category.slug}`} className="hover:text-primary">{category.name}</Link>
            <ChevronRight className="size-3" />
          </>
        )}
        {category && subcategory && (
          <>
            <Link to={`/products?category=${category.slug}&sub=${subcategory.slug}`} className="hover:text-primary">
              {subcategory.name}
            </Link>
            <ChevronRight className="size-3" />
          </>
        )}
        <span className="truncate text-foreground">{product.title}</span>
      </nav>

      {/* Daraz-style 3-column Product Showcase Card */}
      <section className="grid gap-6 rounded-2xl border bg-card p-5 shadow-card md:grid-cols-[280px_1fr] lg:grid-cols-[280px_1fr_300px]">
        {/* Left: Compact Product Gallery with Thumbnails & Arrows */}
        <div className="mx-auto w-full max-w-xs space-y-3">
          <div className="relative aspect-square overflow-hidden rounded-xl border bg-card">
            <img
              src={mainImage}
              alt={product.title}
              width="320"
              height="320"
              className="size-full object-cover"
            />
            {hasDiscount && (
              <div className="absolute left-0 top-0 p-2">
                <span className="rounded-full bg-cta px-2.5 py-0.5 text-xs font-bold text-cta-foreground">
                  -{discountPct}%
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center justify-center gap-2">
            {gallery.length > 1 && (
              <button
                type="button"
                aria-label="Previous image"
                onClick={() => setActiveImageIdx((prev) => (prev - 1 + gallery.length) % gallery.length)}
                className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border bg-card text-muted-foreground hover:text-primary"
              >
                <ChevronLeft className="size-4" />
              </button>
            )}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {gallery.slice(0, 8).map((src, idx) => (
                <button
                  key={`${src.slice(0, 28)}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`size-12 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 bg-card ${
                    idx === activeImageIdx ? "border-primary" : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                >
                  <img src={src} alt={`${product.title} view ${idx + 1}`} className="size-full object-cover" />
                </button>
              ))}
            </div>
            {gallery.length > 1 && (
              <button
                type="button"
                aria-label="Next image"
                onClick={() => setActiveImageIdx((prev) => (prev + 1) % gallery.length)}
                className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border bg-card text-muted-foreground hover:text-primary"
              >
                <ChevronRight className="size-4" />
              </button>
            )}
          </div>
        </div>

        {/* Middle: Title, Ratings, Share/Heart, Price, Variants, Quantity, Buy Now / Add to Cart */}
        <div className="flex min-w-0 flex-col space-y-4">
          <div className="space-y-2">
            <h1 className="text-xl font-bold leading-snug md:text-2xl">{product.title}</h1>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
                <a href="#reviews" className="inline-flex items-center gap-1 hover:text-primary">
                  <span className="inline-flex items-center text-cta">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`size-3.5 ${
                          ratingInfo
                            ? star <= Math.round(ratingInfo.average)
                              ? "fill-current"
                              : "text-muted-foreground"
                            : "fill-current"
                        }`}
                      />
                    ))}
                  </span>
                  <span className="font-medium text-primary">
                    {ratingInfo ? `${ratingInfo.count} Rating${ratingInfo.count === 1 ? "" : "s"}` : "No Ratings yet"}
                  </span>
                </a>
                <span>|</span>
                <a href="#questions" className="font-medium text-primary hover:underline">
                  {answeredQuestionsCount} Answered Question{answeredQuestionsCount === 1 ? "" : "s"}
                </a>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Share product"
                  onClick={handleShare}
                  className="flex size-8 cursor-pointer items-center justify-center rounded-full border text-muted-foreground hover:text-primary"
                >
                  <Share2 className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
                  onClick={() => toggleWishlist(product.id)}
                  className={`flex size-8 cursor-pointer items-center justify-center rounded-full border ${
                    inWishlist ? "border-primary bg-primary-soft text-cta" : "text-muted-foreground hover:text-cta"
                  }`}
                >
                  <Heart className={`size-4 ${inWishlist ? "fill-current" : ""}`} />
                </button>
                <button
                  type="button"
                  aria-label={inCompare ? "Remove from compare" : "Add to compare"}
                  onClick={() => toggleCompare(product.id)}
                  className={`flex size-8 cursor-pointer items-center justify-center rounded-full border ${
                    inCompare ? "border-primary bg-primary-soft text-primary" : "text-muted-foreground hover:text-primary"
                  }`}
                >
                  <ArrowLeftRight className="size-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>Supplier:</span>
              {supplier ? (
                <Link to={`/supplier/${supplier.id}`} className="font-medium text-primary hover:underline">
                  {supplier.name}
                </Link>
              ) : (
                <span>Verified Wholesale</span>
              )}
              {category && (
                <>
                  <span>|</span>
                  <Link to={`/products?category=${category.slug}`} className="text-primary hover:underline">
                    More {category.name}
                  </Link>
                </>
              )}
              {product.oemAvailable && (
                <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold uppercase text-primary">
                  OEM Available
                </span>
              )}
            </div>
          </div>

          {/* Price & Wholesale Tier Breakdown */}
          <div className="space-y-3 border-y py-4">
            <div className="flex flex-wrap items-baseline gap-3">
              <p className="font-display text-3xl font-extrabold text-cta">{formatRs(unitPrice)}</p>
              <span className="text-xs text-muted-foreground">/ {product.unit}</span>
              {hasDiscount && (
                <div className="flex items-center gap-2 text-sm">
                  <del className="text-muted-foreground">{formatRs(regularPrice)}</del>
                  <span className="rounded-full bg-cta-soft px-2 py-0.5 text-xs font-bold text-cta">
                    -{discountPct}%
                  </span>
                </div>
              )}
            </div>

            {product.tiers?.length > 1 && (
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-cta-soft p-2.5">
                {product.tiers.map((tier, index) => {
                  const next = product.tiers[index + 1];
                  const active = unitPrice === tier.price;
                  return (
                    <button
                      key={tier.minQty}
                      type="button"
                      onClick={() => setQtyInput(String(Math.max(1, tier.minQty)))}
                      className={`cursor-pointer rounded-lg p-2 text-left transition-colors ${
                        active ? "bg-card shadow-card" : "hover:bg-card/60"
                      }`}
                    >
                      <p className="font-display text-sm font-bold text-foreground">{formatRs(tier.price)}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {next ? `${tier.minQty} – ${next.minQty - 1}` : `≥ ${tier.minQty}`} {product.unit}s
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Variant / Color / Option Selector + OEM Note */}
          {(variantsList.length > 0 || product.oemAvailable) && (
            <div className="space-y-3">
              {variantsList.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Option / Variant: <strong className="text-foreground">{selectedVariant || variantsList[0]}</strong>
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

          {/* Quantity Stepper (- 1 +) */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-4">
              <label htmlFor="qty" className="text-sm font-medium text-muted-foreground">
                Quantity
              </label>
              <div className="flex items-center rounded-md border bg-card">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={qty <= 1}
                  onClick={() => stepQty(-1)}
                  className="flex size-8 cursor-pointer items-center justify-center text-muted-foreground hover:text-primary disabled:opacity-40"
                >
                  <Minus className="size-4" />
                </button>
                <input
                  id="qty"
                  type="number"
                  min={1}
                  step={1}
                  value={qtyInput}
                  onKeyDown={(event) => {
                    if (["-", "+", "e", "E", "."].includes(event.key)) event.preventDefault();
                  }}
                  onChange={handleQtyChange}
                  onBlur={() => {
                    if (!qtyInput || Number(qtyInput) < 1) setQtyInput("1");
                  }}
                  className="h-8 w-20 bg-transparent text-center text-sm font-semibold outline-none"
                />
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => stepQty(1)}
                  className="flex size-8 cursor-pointer items-center justify-center text-muted-foreground hover:text-primary"
                >
                  <Plus className="size-4" />
                </button>
              </div>
              <p className="text-sm">
                Total: <span className="font-display text-lg font-bold">{formatRs(unitPrice * qty)}</span>
              </p>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {product.tiers?.length > 1
                ? `Available from 1 ${product.unit}. Bulk discounts apply automatically on larger quantities.`
                : `Available from 1 ${product.unit} — single and bulk orders are ready to ship.`}
            </p>
          </div>

          {/* Primary Buy Now + Add to Cart Buttons (Daraz style) */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <Button
              type="button"
              variant="default"
              size="lg"
              className="h-12 rounded-md text-sm font-semibold"
              onClick={() => add(true)}
            >
              Buy Now
            </Button>
            <Button
              type="button"
              variant="cta"
              size="lg"
              className="h-12 rounded-md text-sm font-semibold"
              onClick={() => add(false)}
            >
              <ShoppingCart className="size-4" /> Add to Cart
            </Button>
          </div>

          {/* Secondary B2B Wholesale Options */}
          <div className="flex flex-wrap gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={orderSample}>
              <Package className="size-3.5" /> Order 1 Sample ({formatRs(sampleUnitPrice)})
            </Button>
            <Button type="button" variant="outline-primary" size="sm" onClick={openQuoteModal}>
              <FileText className="size-3.5" /> Request Quote (24–48h)
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-primary"
              onClick={() => (requireUser() ? null : setOpen(true))}
            >
              <MessageSquare className="size-3.5" /> Chat with Supplier
            </Button>
          </div>
        </div>

        {/* Right Column: Daraz-style Delivery Options, Return & Warranty, Sold By */}
        <aside className="h-fit w-full overflow-hidden rounded-xl border bg-muted text-sm md:col-span-2 md:grid md:grid-cols-3 lg:col-span-1 lg:block">
          {/* Delivery Options (Last / 3rd column on medium screens, top on mobile & desktop sidebar) */}
          <div className="space-y-3 border-b p-4 md:order-3 md:border-b-0 lg:border-b">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Delivery Options</p>
              <Info className="size-3.5 shrink-0 text-muted-foreground" />
            </div>

            <div className="flex items-start justify-between gap-2 border-b pb-3">
              <div className="flex min-w-0 items-start gap-2 text-xs">
                <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <p className="font-medium leading-snug text-foreground">{locationDisplay || "Lahore, Pakistan"}</p>
                  <p className="text-[11px] text-muted-foreground">Pakistan District & Tehsil</p>
                </div>
              </div>
              <button
                type="button"
                onClick={openLocationPicker}
                className="shrink-0 cursor-pointer text-xs font-semibold uppercase text-primary hover:underline"
              >
                CHANGE
              </button>
            </div>

            <div className="divide-y overflow-hidden rounded-lg border bg-card">
              {SHIPPING_OPTIONS.map((option) => {
                const selected = preferredShippingMethod === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => {
                      setPreferredDelivery({ shippingMethod: option.id });
                      notify(
                        "Shipping option selected",
                        `${option.label} (${option.fee === 0 ? "Rs 0" : formatRs(option.fee)})`
                      );
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-left text-xs transition-colors ${
                      selected ? "bg-primary-soft" : "hover:bg-muted"
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-2">
                      <Truck className={`mt-0.5 size-4 shrink-0 ${selected ? "text-primary" : "text-muted-foreground"}`} />
                      <div className="min-w-0">
                        <p className="font-semibold leading-snug text-foreground">{option.label}</p>
                        <p className="text-[11px] text-muted-foreground">{option.note}</p>
                      </div>
                    </div>
                    <span className={`shrink-0 font-display font-bold ${option.fee === 0 ? "text-primary" : "text-foreground"}`}>
                      {option.fee === 0 ? "Rs 0" : formatRs(option.fee)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-start gap-2 pt-1 text-xs">
              <Banknote className="mt-0.5 size-4 shrink-0 text-primary" />
              <div>
                <p className="font-medium text-foreground">Cash on Delivery Available</p>
                <p className="text-[11px] text-muted-foreground">Bank Transfer, JazzCash & Easypaisa</p>
              </div>
            </div>
          </div>

          {/* Column 2: Return & Warranty + Sold By combined into 1 column */}
          <div className="divide-y md:order-2 md:border-r lg:border-r-0">
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Return & Warranty</p>
                <Info className="size-3.5 shrink-0 text-muted-foreground" />
              </div>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-start gap-2">
                  <RotateCcw className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div>
                    <p className="font-medium text-foreground">Change of Mind</p>
                    <p className="text-[11px] text-muted-foreground">Supported before factory dispatch</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                  <div>
                    <p className="font-medium text-foreground">14 Days Easy Return</p>
                    <p className="text-[11px] text-muted-foreground">
                      Protected by{" "}
                      <Link to="/trade-assurance" className="text-primary hover:underline">
                        Trade Assurance
                      </Link>
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div>
                    <p className="font-medium text-foreground">24–48h Dispatch Guarantee</p>
                    <p className="text-[11px] text-muted-foreground">Ships within {product.leadTimeDays} day(s)</p>
                  </div>
                </div>
              </div>
            </div>

            {supplier && (
              <div className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] text-muted-foreground">Sold by</p>
                    <Link to={`/supplier/${supplier.id}`} className="font-semibold text-foreground hover:text-primary">
                      {supplier.name}
                    </Link>
                  </div>
                  {supplier.verified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold text-verified">
                      <BadgeCheck className="size-3.5" /> Verified
                    </span>
                  ) : (
                    <span className="rounded-full bg-cta-soft px-2 py-0.5 text-[10px] font-semibold text-cta">
                      Pending
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 rounded-lg border bg-card text-center text-xs">
                  <div className="border-r p-2">
                    <p className="text-[11px] text-muted-foreground">Seller Rating</p>
                    <p className="font-display text-sm font-bold">
                      {ratingInfo ? `${ratingInfo.average}/5` : `${supplier.rating}/5`}
                    </p>
                  </div>
                  <div className="p-2">
                    <p className="text-[11px] text-muted-foreground">Chat Response</p>
                    <p className="font-display text-sm font-bold">{supplier.responseRate}%</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Button asChild variant="outline-primary" size="sm">
                    <Link to={`/supplier/${supplier.id}`}>
                      <Store className="size-3.5" /> Visit Store
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    variant="cta"
                    size="sm"
                    onClick={() => (requireUser() ? null : setOpen(true))}
                  >
                    <MessageSquare className="size-3.5" /> Chat Now
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Column 1 on medium viewports: Product Details & Specifications */}
          <div className="hidden space-y-3 p-4 md:order-1 md:block md:border-r lg:hidden">
            <ProductDetailsContent product={product} compact />
          </div>
        </aside>
      </section>

      {/* Product Details & Specifications (Mobile & Wide Desktop) */}
      <section className="space-y-4 rounded-2xl border bg-card p-6 shadow-card md:hidden lg:block">
        <ProductDetailsContent product={product} />
      </section>

      {/* Questions About This Product (Answered Questions) */}
      <section id="questions" className="space-y-4 rounded-2xl border bg-card p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold">
              Questions About This Product ({questionsForProduct.length})
            </h2>
            <p className="text-xs text-muted-foreground">
              Ask about bulk rates, sizes, packaging, or delivery across Pakistan.
            </p>
          </div>
        </div>

        {user ? (
          <form onSubmit={submitQuestion} className="flex flex-wrap gap-2">
            <Input
              value={questionDraft}
              onChange={(e) => {
                setQuestionDraft(e.target.value);
                if (questionError) setQuestionError("");
              }}
              placeholder="Ask the supplier a question about this product…"
              className="flex-1"
            />
            <Button type="submit" variant="cta">
              <HelpCircle className="size-4" /> Ask Question
            </Button>
            {questionError && <p className="w-full text-xs text-destructive">{questionError}</p>}
          </form>
        ) : (
          <p className="rounded-lg border bg-muted p-3 text-xs text-muted-foreground">
            <Link to={`/auth?redirect=${encodeURIComponent(`/product/${product.id}`)}`} className="font-semibold text-primary hover:underline">
              Sign in
            </Link>{" "}
            to ask a question about this product.
          </p>
        )}

        {questionsForProduct.length === 0 ? (
          <p className="text-sm text-muted-foreground">No questions yet. Be the first to ask the supplier.</p>
        ) : (
          <div className="divide-y rounded-xl border bg-muted">
            {questionsForProduct.map((q) => (
              <div key={q.id} className="space-y-2 p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-foreground">Q: {q.question}</p>
                  <span className="text-[11px] text-muted-foreground">
                    {q.authorName} · {new Date(q.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                  </span>
                </div>
                {q.answer ? (
                  <p className="rounded-lg bg-card p-3 text-xs text-foreground">
                    <strong className="text-primary">A ({q.answeredBy}):</strong> {q.answer}
                  </p>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">Awaiting supplier answer…</p>
                    {canAnswerQuestions && (
                      <form onSubmit={(e) => submitAnswer(e, q.id)} className="flex flex-wrap gap-2">
                        <Input
                          value={answerDrafts[q.id] || ""}
                          onChange={(e) => setAnswerDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))}
                          placeholder="Write your official supplier reply…"
                          className="flex-1 bg-card"
                        />
                        <Button type="submit" size="sm" variant="outline-primary">
                          Post Answer
                        </Button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Buyer Ratings & Reviews */}
      <section id="reviews" className="space-y-4 rounded-2xl border bg-card p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold">Buyer Reviews ({reviewsForProduct.length})</h2>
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

      {/* Related Products */}
      <section className="space-y-5">
        <h2 className="text-2xl font-bold">You may also like</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {also.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>

      {/* Change Delivery Location Modal */}
      <Dialog open={locationModalOpen} onClose={() => setLocationModalOpen(false)}>
        <form onSubmit={saveLocationPicker} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="pr-8">Select Delivery Location (Pakistan)</DialogTitle>
            <DialogDescription>
              Choose your District, Tehsil, and City — this will pre-fill your checkout automatically.
            </DialogDescription>
          </DialogHeader>
          <PakistanLocationFields
            idPrefix="pdp-loc"
            district={locDistrict}
            tehsil={locTehsil}
            city={locCity}
            address={locAddress}
            addressRequired={false}
            addressPlaceholder="Optional — Shop / Street / Area"
            onDistrictChange={setLocDistrict}
            onTehsilChange={setLocTehsil}
            onCityChange={setLocCity}
            onAddressChange={setLocAddress}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setLocationModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="cta">
              Save Location
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      {/* Live Chat with Supplier Modal */}
      {supplier && (
        <Dialog open={open} onClose={() => setOpen(false)} className="max-w-xl">
          <DialogHeader className="pr-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <DialogTitle className="flex items-center gap-1.5">
                  <span>Chat with {supplier.name}</span>
                  {supplier.verified && <BadgeCheck className="size-4 text-verified" />}
                </DialogTitle>
                <DialogDescription>
                  {supplier.city} · {supplier.responseRate}% chat response rate
                </DialogDescription>
              </div>
              <Link
                to={`/messages?supplier=${supplier.id}`}
                onClick={() => setOpen(false)}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Open Full Inbox →
              </Link>
            </div>
          </DialogHeader>

          <div className="rounded-lg border bg-muted p-2.5 text-xs">
            <span className="text-muted-foreground">Product: </span>
            <span className="font-medium text-foreground">{product.title}</span>
          </div>

          <div className="flex max-h-[300px] min-h-[60px] flex-col gap-2.5 overflow-y-auto rounded-xl border bg-muted p-3">
            {(() => {
              const thread = user
                ? messages.filter((msg) => msg.userId === user.id && msg.supplierId === supplier.id)
                : [];
              if (thread.length === 0) {
                return (
                  <div className="space-y-2 py-4 text-center">
                    <p className="text-xs text-muted-foreground">
                      Start chatting with {supplier.name}. Ask about wholesale pricing, samples, or delivery.
                    </p>
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {[
                        `Best price for ${qty} ${product.unit}s?`,
                        `Delivery charges & time to ${currentCity}?`,
                        "Is 1 sample available first?",
                      ].map((quick) => (
                        <button
                          key={quick}
                          type="button"
                          onClick={() => setBody(quick)}
                          className="cursor-pointer rounded-full border bg-card px-2.5 py-1 text-[11px] text-foreground transition-colors hover:border-primary hover:text-primary"
                        >
                          {quick}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              }
              return thread.map((msg) => {
                const isBuyer = msg.sender === "buyer";
                const refProd = msg.productId ? allProducts.find((p) => p.id === msg.productId) : null;
                return (
                  <div
                    key={msg.id}
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs ${
                      isBuyer ? "self-end bg-primary text-primary-foreground" : "self-start border bg-card text-foreground"
                    }`}
                  >
                    {!isBuyer && (
                      <p className="mb-1 text-[10px] font-semibold uppercase text-primary">
                        {msg.senderName || supplier.name}
                      </p>
                    )}
                    {refProd && <p className="mb-1 text-[10px] opacity-75">Re: {refProd.title}</p>}
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.body}</p>
                    <p className="mt-1 text-right text-[10px] opacity-60">
                      {new Date(msg.createdAt).toLocaleString("en-GB", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                );
              });
            })()}
          </div>

          <form onSubmit={send} className="space-y-2">
            <div className="flex items-end gap-2">
              <Textarea
                rows={2}
                value={body}
                maxLength={2000}
                onChange={(event) => setBody(event.target.value)}
                placeholder={`Write a message to ${supplier.name}…`}
                className="resize-none"
              />
              <Button type="submit" variant="cta" disabled={!body.trim()}>
                <Send className="size-4" /> Send
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Messages go to the seller&apos;s inbox &amp; Superadmin panel. Replies appear right here and in your{" "}
              <Link to={`/messages?supplier=${supplier.id}`} onClick={() => setOpen(false)} className="text-primary hover:underline">
                Messages
              </Link>{" "}
              tab.
            </p>
          </form>
        </Dialog>
      )}

      {/* Request Quote Modal */}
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
                min={1}
                step={1}
                value={quoteQty}
                onKeyDown={(e) => {
                  if (["-", "+", "e", "E", "."].includes(e.key)) e.preventDefault();
                }}
                onChange={(e) => {
                  const digits = e.target.value.replace(/[^0-9]/g, "");
                  if (!digits) {
                    setQuoteQty("");
                    return;
                  }
                  const n = Number.parseInt(digits, 10);
                  setQuoteQty(String(n < 1 ? 1 : n));
                }}
                onBlur={() => {
                  if (!quoteQty || Number(quoteQty) < 1) setQuoteQty("1");
                }}
                required
              />
            </Field>
            <Field label="Target Price / unit (optional PKR)">
              <Input
                type="number"
                min={1}
                value={quoteTargetPrice}
                onChange={(e) => setQuoteTargetPrice(e.target.value)}
                placeholder={`Current: ${unitPrice}`}
              />
            </Field>
            <Field label="Delivery city *">
              <select
                value={quoteCity}
                onChange={(e) => setQuoteCity(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                required
              >
                <option value="">Select City</option>
                {ALL_PAKISTAN_CITIES.map((cityName) => (
                  <option key={cityName} value={cityName}>
                    {cityName}
                  </option>
                ))}
              </select>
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
