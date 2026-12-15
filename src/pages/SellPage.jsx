import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  CheckCircle2,
  CircleCheck,
  Clock,
  ExternalLink,
  FileText,
  FileUp,
  ImagePlus,
  MessageSquare,
  Package,
  PackagePlus,
  Search,
  Send,
  Sparkles,
  Store,
  Trash2,
  TrendingUp,
  Truck,
  Users,
  X,
} from "lucide-react";
import PakistanLocationFields from "../components/PakistanLocationFields";
import { Button, FeatureGrid, Field, Input, Label, PageHero, Textarea, useDocumentTitle } from "../components/ui";
import {
  PHONE,
  categories,
  categoryBySlug,
  evaluateProductListing,
  formatRs,
  getSlaStatus,
  payments,
  priceRange,
  readUploadFile,
} from "../lib";
import { useStore } from "../store";

const initialProductForm = (defaultOrigin = "Pakistan") => ({
  title: "",
  category: "",
  subcategory: "",
  unit: "piece",
  moq: "10",
  price: "",
  salePrice: "",
  leadTimeDays: "7",
  bulkMinQty: "",
  bulkPrice: "",
  variants: "",
  samplePrice: "",
  oemAvailable: false,
  material: "",
  origin: defaultOrigin,
  packaging: "",
  description: "",
  seoKeyword: "",
  seoTitle: "",
  seoDescription: "",
  seoTags: "",
});

function UpgradeDocBox({ id, label, hint, doc, onChange }) {
  const isImage = doc?.dataUrl?.startsWith("data:image/");
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <label
        htmlFor={id}
        className={`flex cursor-pointer items-center gap-3 rounded-xl border border-dashed p-3 text-sm transition-colors hover:border-primary ${
          doc ? "border-primary bg-primary-soft" : "border-input bg-muted"
        }`}
      >
        {isImage ? (
          <img src={doc.dataUrl} alt={doc.name} className="size-12 shrink-0 rounded-lg border object-cover" />
        ) : (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-card text-primary">
            {doc ? <CheckCircle2 className="size-5" /> : <FileUp className="size-5" />}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-foreground">{doc ? doc.name : "Choose file to upload"}</p>
          <p className="text-xs text-muted-foreground">{doc ? "Uploaded · Click to replace" : hint}</p>
        </div>
        <input id={id} type="file" accept="image/*,.pdf" className="sr-only" onChange={onChange} />
      </label>
    </div>
  );
}

export default function SellPage() {
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  const {
    user,
    users = [],
    orders = [],
    rfqs = [],
    messages = [],
    productViews = {},
    allProducts,
    getSupplierById,
    applySupplier,
    upgradeToSeller,
    addSellerProduct,
    deleteSellerProduct,
    submitSellerQuote,
    sellerUpdateOrderStatus,
    sendMessage,
    notify,
  } = useStore();
  const isSeller = user && (user.role === "seller" || user.role === "superadmin");

  const tabParam = searchParams.get("tab");
  const activeTab =
    tabParam === "quotes" ||
    tabParam === "orders" ||
    tabParam === "messages" ||
    tabParam === "analytics" ||
    tabParam === "products"
      ? tabParam
      : "products";

  const [quoteDrafts, setQuoteDrafts] = useState({});
  const [orderStatusFilter, setOrderStatusFilter] = useState("");
  const [orderNoteDrafts, setOrderNoteDrafts] = useState({});
  const [activeThreadKey, setActiveThreadKey] = useState("");
  const [inboxDraft, setInboxDraft] = useState("");

  const [productForm, setProductForm] = useState(() => initialProductForm(user?.city || "Pakistan"));
  const [productImages, setProductImages] = useState([]);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [showUpgradeForm, setShowUpgradeForm] = useState(true);
  const [upgradeError, setUpgradeError] = useState("");
  const [upgradeDistrict, setUpgradeDistrict] = useState("");
  const [upgradeTehsil, setUpgradeTehsil] = useState("");
  const [upgradeCity, setUpgradeCity] = useState(user?.city || "");
  const [upgradeAddress, setUpgradeAddress] = useState(user?.address || "");
  const [idCardDoc, setIdCardDoc] = useState(null);
  const [visitingCardDoc, setVisitingCardDoc] = useState(null);

  useDocumentTitle(
    isSeller
      ? "Seller Product Dashboard — store.pk"
      : user?.role === "buyer"
        ? "Become a Seller — store.pk"
        : "Become a supplier — store.pk"
  );

  const evaluation = useMemo(
    () =>
      evaluateProductListing({
        ...productForm,
        images: productImages,
      }),
    [productForm, productImages]
  );

  function updateField(name, value) {
    setProductForm((prev) => ({ ...prev, [name]: value }));
    if (submitError) setSubmitError("");
  }

  async function handleProductPhotos(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;

    const remaining = 8 - productImages.length;
    if (remaining <= 0) {
      notify("Maximum 8 images allowed", "Remove an image before adding another.");
      return;
    }

    const picked = files.slice(0, remaining);
    if (files.length > remaining) {
      notify("Image limit is 8", `Only the first ${remaining} image(s) were added.`);
    }

    try {
      const uploaded = await Promise.all(picked.map((file) => readUploadFile(file, 720, 0.68)));
      setProductImages((prev) => [...prev, ...uploaded].slice(0, 8));
      if (submitError) setSubmitError("");
    } catch {
      notify("Upload failed", "Could not read one of the selected images. Please try JPG or PNG.");
    }
  }

  function removeProductImage(index) {
    setProductImages((prev) => prev.filter((_, idx) => idx !== index));
  }

  function submitProduct(event) {
    event.preventDefault();
    setSubmitAttempted(true);

    if (evaluation.missingRequired.length > 0) {
      const first = evaluation.missingRequired[0];
      const msg = `Still missing: ${first.label} (${first.detail})`;
      setSubmitError(msg);
      notify("Complete all required fields", msg);
      return;
    }

    if (!evaluation.seoPassed) {
      const msg = `SEO score is ${evaluation.score}/100. Improve SEO fields to score at least 70/100 before publishing.`;
      setSubmitError(msg);
      notify("SEO score below 70", msg);
      return;
    }

    const result = addSellerProduct({
      ...productForm,
      images: productImages,
    });

    if (!result.ok) {
      setSubmitError(result.error);
      notify("Couldn't list product", result.error);
      return;
    }

    setProductForm(initialProductForm(user?.city || "Pakistan"));
    setProductImages([]);
    setSubmitAttempted(false);
    setSubmitError("");
  }

  function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const next = {};
    if (!data.company_name || data.company_name.trim().length < 2) next.company_name = "Enter your company name";
    if (!data.contact_name || data.contact_name.trim().length < 2) next.contact_name = "Enter your name";
    if (!PHONE.test(String(data.phone).trim())) next.phone = "Enter a Pakistani mobile number, e.g. 0300 1234567";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email || "")) next.email = "Enter a valid email";
    if (!data.city || data.city.trim().length < 2) next.city = "Enter your city";
    if (!data.category) next.category = "Choose what you sell";
    setErrors(next);
    if (Object.keys(next).length) return;
    setSending(true);
    applySupplier(data);
    setSending(false);
    setDone(true);
    notify("Application received", "Our team will call you within 2 working days.");
  }

  async function handleUpgradeDoc(event, setter) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await readUploadFile(file);
      setter(uploaded);
      if (upgradeError) setUpgradeError("");
    } catch {
      notify("Upload failed", "Could not read that file. Please try another image or PDF.");
    }
  }

  function submitUpgrade(event) {
    event.preventDefault();
    setUpgradeError("");
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const companyName = String(data.companyName ?? "").trim();
    const phone = String(data.phone ?? "").trim();
    const trimmedCity = upgradeCity.trim();
    const trimmedAddress = upgradeAddress.trim();

    if (companyName.length < 2) {
      const msg = "Enter your company name.";
      setUpgradeError(msg);
      notify(msg);
      return;
    }
    if (!PHONE.test(phone)) {
      const msg = "Enter a Pakistani mobile number, e.g. 0300 1234567";
      setUpgradeError(msg);
      notify(msg);
      return;
    }
    if (!upgradeDistrict) {
      const msg = "Select your district in Pakistan.";
      setUpgradeError(msg);
      notify("District required", msg);
      return;
    }
    if (!upgradeTehsil) {
      const msg = "Select your tehsil.";
      setUpgradeError(msg);
      notify("Tehsil required", msg);
      return;
    }
    if (trimmedCity.length < 2) {
      const msg = "Enter your city name.";
      setUpgradeError(msg);
      notify("City required", msg);
      return;
    }
    if (trimmedAddress.length < 5) {
      const msg = "Enter your full address.";
      setUpgradeError(msg);
      notify("Address required", msg);
      return;
    }
    if (!idCardDoc) {
      const msg = "Please upload your ID card (CNIC) to activate your Seller Account.";
      setUpgradeError(msg);
      notify("ID card required", msg);
      return;
    }
    if (!visitingCardDoc) {
      const msg = "Please upload your company visiting card to activate your Seller Account.";
      setUpgradeError(msg);
      notify("Visiting card required", msg);
      return;
    }

    const result = upgradeToSeller({
      companyName,
      phone,
      district: upgradeDistrict,
      tehsil: upgradeTehsil,
      city: trimmedCity,
      address: trimmedAddress,
      idCardDoc,
      visitingCardDoc,
    });
    if (!result.ok) {
      setUpgradeError(result.error);
      notify("Couldn't upgrade account", result.error);
    }
  }

  if (isSeller) {
    const myProducts =
      user.role === "superadmin"
        ? allProducts.filter((item) => Boolean(item.ownerUserId))
        : allProducts.filter((item) => item.ownerUserId === user.id);

    const sellerQuotes = rfqs.filter((rfq) => {
      if (user.role === "superadmin") return true;
      const isDirectToMe =
        (user.supplierId && rfq.supplierId === user.supplierId) || rfq.sellerUserId === user.id;
      const isOpenMarketplace = !rfq.supplierId && !rfq.sellerUserId;
      return isDirectToMe || isOpenMarketplace;
    });

    const openQuotesCount = sellerQuotes.filter((rfq) => {
      const sla = getSlaStatus(rfq.createdAt, rfq.quoteDeadlineAt);
      const alreadyQuoted = (rfq.quotes || []).some((q) => q.sellerUserId === user.id);
      return rfq.status === "open" && !rfq.missedSla && !sla.expired && !alreadyQuoted;
    }).length;

    const sellerOrders = orders
      .map((order) => {
        const matchingItems = (order.items || []).filter((item) => {
          if (user.role === "superadmin") return true;
          const prod = allProducts.find((p) => p.id === item.productId);
          const sup = getSupplierById(item.supplierId || prod?.supplierId);
          return (
            (user.supplierId && item.supplierId === user.supplierId) ||
            prod?.ownerUserId === user.id ||
            sup?.ownerUserId === user.id
          );
        });
        if (matchingItems.length === 0) return null;
        const sellerTotal = matchingItems.reduce((sum, i) => sum + (i.lineTotal || 0), 0);
        return { ...order, matchingItems, sellerTotal };
      })
      .filter(Boolean);

    const pendingOrdersCount = sellerOrders.filter(
      (o) => o.status === "pending" || o.status === "confirmed" || o.status === "shipped"
    ).length;

    const filteredSellerOrders = orderStatusFilter
      ? sellerOrders.filter((o) => o.status === orderStatusFilter)
      : sellerOrders;

    const slaToneClass = {
      primary: "bg-primary-soft text-primary",
      cta: "bg-cta-soft text-cta",
      destructive: "bg-cta-soft text-destructive",
    };

    const orderBadgeClass = {
      pending: "bg-cta-soft text-cta",
      confirmed: "bg-primary-soft text-primary",
      shipped: "bg-primary-soft text-primary",
      delivered: "bg-primary text-primary-foreground",
      cancelled: "bg-muted text-muted-foreground",
    };

    function setSellerTab(nextTab) {
      setSearchParams(nextTab === "products" ? {} : { tab: nextTab });
    }

    function updateQuoteDraft(rfqId, patch) {
      setQuoteDrafts((prev) => ({
        ...prev,
        [rfqId]: {
          unitPrice: "",
          fulfillmentHours: "24",
          note: "",
          ...(prev[rfqId] || {}),
          ...patch,
        },
      }));
    }

    function handleSubmitQuote(event, rfq) {
      event.preventDefault();
      const draft = quoteDrafts[rfq.id] || { unitPrice: "", fulfillmentHours: "24", note: "" };
      const result = submitSellerQuote(rfq.id, {
        unitPrice: draft.unitPrice,
        fulfillmentHours: draft.fulfillmentHours || 24,
        note: draft.note,
      });
      if (!result.ok) {
        notify("Couldn't send quote", result.error);
        return;
      }
      setQuoteDrafts((prev) => {
        const next = { ...prev };
        delete next[rfq.id];
        return next;
      });
    }

    const sellerSupplier = user.supplierId ? getSupplierById(user.supplierId) : null;
    const isVerifiedSeller =
      user.role === "superadmin" || user.verificationStatus === "approved" || sellerSupplier?.verified;
    const verificationStatus = isVerifiedSeller
      ? "approved"
      : user.verificationStatus || sellerSupplier?.verificationStatus || "pending";

    const myMessages = messages.filter((msg) => {
      if (user.role === "superadmin") return true;
      return user.supplierId && msg.supplierId === user.supplierId;
    });

    const threadMap = new Map();
    for (const msg of myMessages) {
      const key = `${msg.userId}::${msg.supplierId}`;
      const existing = threadMap.get(key);
      const buyerAcc = users.find((u) => u.id === msg.userId);
      const sup = getSupplierById(msg.supplierId);
      if (!existing) {
        threadMap.set(key, {
          key,
          userId: msg.userId,
          supplierId: msg.supplierId,
          buyerName: buyerAcc?.companyName || buyerAcc?.fullName || buyerAcc?.email || "Buyer",
          buyerEmail: buyerAcc?.email || "",
          buyerPhone: buyerAcc?.phone || "",
          buyerCity: buyerAcc?.city || "",
          supplierName: sup?.name || msg.supplierId,
          messages: [msg],
          lastMessage: msg,
        });
      } else {
        existing.messages.push(msg);
        existing.lastMessage = msg;
      }
    }
    const inboxThreads = Array.from(threadMap.values()).sort(
      (a, b) => new Date(b.lastMessage.createdAt).getTime() - new Date(a.lastMessage.createdAt).getTime()
    );
    const currentThread =
      inboxThreads.find((t) => t.key === activeThreadKey) || inboxThreads[0] || null;

    const myProductStats = myProducts.map((p) => {
      let orderCount = 0;
      let unitsSold = 0;
      let revenue = 0;
      for (const ord of sellerOrders) {
        if (ord.status === "cancelled") continue;
        for (const item of ord.matchingItems || []) {
          if (item.productId === p.id) {
            orderCount += 1;
            unitsSold += item.quantity || 0;
            revenue += item.lineTotal || 0;
          }
        }
      }
      return {
        product: p,
        views: productViews[p.id] || 0,
        orderCount,
        unitsSold,
        revenue,
      };
    });
    const totalSellerViews = myProductStats.reduce((s, x) => s + x.views, 0);
    const activeSellerOrders = sellerOrders.filter((o) => o.status !== "cancelled");
    const totalSellerRevenue = activeSellerOrders.reduce((s, o) => s + (o.sellerTotal || 0), 0);
    const totalSellerUnits = activeSellerOrders.reduce(
      (s, o) => s + (o.matchingItems || []).reduce((m, i) => m + (i.quantity || 0), 0),
      0
    );
    const quotedRfqsCount = sellerQuotes.filter((r) =>
      (r.quotes || []).some((q) => user.role === "superadmin" || q.sellerUserId === user.id)
    ).length;

    function handleSellerReply(event) {
      event.preventDefault();
      if (!currentThread || !inboxDraft.trim()) return;
      const result = sendMessage({
        supplierId: currentThread.supplierId,
        userId: currentThread.userId,
        sender: "seller",
        body: inboxDraft,
      });
      if (!result.ok) {
        notify("Couldn't send reply", result.error);
        return;
      }
      setInboxDraft("");
      notify("Reply sent", `Message sent to ${currentThread.buyerName}.`);
    }

    const scoreBarColor = evaluation.seoPassed ? "bg-primary" : "bg-cta";
    const missingLineItems = evaluation.checks.filter((c) => !c.requiredOk || !c.idealOk);

    return (
      <div className="container-page space-y-6 pt-8">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-6 shadow-card">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold md:text-3xl">{user.companyName || user.fullName || "Seller Store"}</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-0.5 text-xs font-semibold text-primary">
                <BadgeCheck className="size-3.5" /> Seller Account
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-semibold ${
                  verificationStatus === "approved"
                    ? "bg-primary text-primary-foreground"
                    : verificationStatus === "rejected"
                      ? "bg-cta-soft text-destructive"
                      : "bg-cta-soft text-cta"
                }`}
              >
                {verificationStatus === "approved"
                  ? "Verified Supplier"
                  : verificationStatus === "rejected"
                    ? "Verification Rejected"
                    : "Pending Verification"}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              {user.email} {user.phone ? `· ${user.phone}` : ""} {user.city ? `· ${user.city}` : ""}
            </p>
            {verificationStatus === "rejected" && user.verificationNote && (
              <p className="text-xs text-destructive">Admin note: {user.verificationNote}</p>
            )}
            {(user.idCardDoc || user.visitingCardDoc) && (
              <div className="flex flex-wrap gap-2 pt-1 text-xs">
                {user.idCardDoc && (
                  <span className="rounded-full bg-muted px-2.5 py-0.5 font-medium text-foreground">
                    CNIC: {user.idCardDoc.name}
                  </span>
                )}
                {user.visitingCardDoc && (
                  <span className="rounded-full bg-muted px-2.5 py-0.5 font-medium text-foreground">
                    Visiting Card: {user.visitingCardDoc.name}
                  </span>
                )}
              </div>
            )}
          </div>
          {user.supplierId && (
            <Button asChild variant="outline-primary">
              <Link to={`/supplier/${user.supplierId}`}>
                View my store page <ExternalLink className="size-4" />
              </Link>
            </Button>
          )}
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div
            role="button"
            tabIndex={0}
            onClick={() => setSellerTab("orders")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSellerTab("orders");
              }
            }}
            className={`cursor-pointer rounded-xl border bg-card p-4 shadow-card transition-all hover:border-primary ${
              activeTab === "orders" ? "border-primary" : ""
            }`}
          >
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Orders to Fulfill (24–48h)</span>
              <Truck className="size-4 text-cta" />
            </div>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums">
              {pendingOrdersCount} <span className="text-xs font-normal text-muted-foreground">active / {sellerOrders.length} total</span>
            </p>
          </div>
          <div
            role="button"
            tabIndex={0}
            onClick={() => setSellerTab("quotes")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSellerTab("quotes");
              }
            }}
            className={`cursor-pointer rounded-xl border bg-card p-4 shadow-card transition-all hover:border-primary ${
              activeTab === "quotes" ? "border-primary" : ""
            }`}
          >
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Quote Requests (24–48h Max)</span>
              <FileText className="size-4 text-primary" />
            </div>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums">
              {openQuotesCount} <span className="text-xs font-normal text-muted-foreground">awaiting quote / {sellerQuotes.length} total</span>
            </p>
          </div>
          <div
            role="button"
            tabIndex={0}
            onClick={() => setSellerTab("messages")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSellerTab("messages");
              }
            }}
            className={`cursor-pointer rounded-xl border bg-card p-4 shadow-card transition-all hover:border-primary ${
              activeTab === "messages" ? "border-primary" : ""
            }`}
          >
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Buyer Messages Inbox</span>
              <MessageSquare className="size-4 text-primary" />
            </div>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums">
              {inboxThreads.length} <span className="text-xs font-normal text-muted-foreground">conversations</span>
            </p>
          </div>
          <div
            role="button"
            tabIndex={0}
            onClick={() => setSellerTab("analytics")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSellerTab("analytics");
              }
            }}
            className={`cursor-pointer rounded-xl border bg-card p-4 shadow-card transition-all hover:border-primary ${
              activeTab === "analytics" ? "border-primary" : ""
            }`}
          >
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Store Revenue & Views</span>
              <TrendingUp className="size-4 text-cta" />
            </div>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums">
              {formatRs(totalSellerRevenue)}
            </p>
          </div>
        </section>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={activeTab === "orders" ? "cta" : "outline"}
            onClick={() => setSellerTab("orders")}
          >
            <Truck className="size-4" /> Orders to Fulfill ({sellerOrders.length})
          </Button>
          <Button
            type="button"
            variant={activeTab === "quotes" ? "cta" : "outline"}
            onClick={() => setSellerTab("quotes")}
          >
            <FileText className="size-4" /> Quote Requests · 24–48h ({sellerQuotes.length})
          </Button>
          <Button
            type="button"
            variant={activeTab === "messages" ? "cta" : "outline"}
            onClick={() => setSellerTab("messages")}
          >
            <MessageSquare className="size-4" /> Messages Inbox ({inboxThreads.length})
          </Button>
          <Button
            type="button"
            variant={activeTab === "analytics" ? "cta" : "outline"}
            onClick={() => setSellerTab("analytics")}
          >
            <TrendingUp className="size-4" /> Analytics
          </Button>
          <Button
            type="button"
            variant={activeTab === "products" ? "cta" : "outline"}
            onClick={() => setSellerTab("products")}
          >
            <PackagePlus className="size-4" /> List & My Products ({myProducts.length})
          </Button>
        </div>

        {activeTab === "orders" && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 shadow-card">
              <div>
                <h2 className="text-lg font-bold">Incoming Orders & Fulfillment (24–48h Max SLA)</h2>
                <p className="text-xs text-muted-foreground">
                  Confirm, dispatch, and fulfill buyer orders within 24 to 48 hours maximum.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: "", label: `All (${sellerOrders.length})` },
                  { value: "pending", label: "Pending" },
                  { value: "confirmed", label: "Confirmed" },
                  { value: "shipped", label: "Shipped" },
                  { value: "delivered", label: "Fulfilled" },
                  { value: "cancelled", label: "Cancelled / Locked" },
                ].map((opt) => (
                  <Button
                    key={opt.value || "all"}
                    type="button"
                    size="sm"
                    variant={orderStatusFilter === opt.value ? "cta" : "outline"}
                    onClick={() => setOrderStatusFilter(opt.value)}
                  >
                    {opt.label}
                  </Button>
                ))}
              </div>
            </div>

            {filteredSellerOrders.length === 0 ? (
              <div className="rounded-2xl border bg-card p-8 text-center shadow-card">
                <Package className="mx-auto size-10 text-muted-foreground" />
                <p className="mt-2 font-semibold">No orders in this view</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  When buyers place orders for your products or accept your quotes, they appear here for 24–48h fulfillment.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredSellerOrders.map((order) => {
                  const isLocked = order.status === "cancelled" || Boolean(order.missedSla);
                  const sla =
                    isLocked
                      ? null
                      : getSlaStatus(
                          order.createdAt,
                          order.quoteDueAt,
                          order.status === "delivered" ? order.fulfilledAt || order.createdAt : null
                        );
                  const noteValue =
                    orderNoteDrafts[order.id] !== undefined ? orderNoteDrafts[order.id] : order.sellerNote || "";
                  return (
                    <article key={order.id} className="rounded-xl border bg-card p-5 shadow-card space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold">{order.orderNumber}</span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                orderBadgeClass[order.status] || "bg-muted text-foreground"
                              }`}
                            >
                              {order.status === "delivered"
                                ? "Fulfilled & Delivered"
                                : order.missedSla
                                  ? "Cancelled (48h SLA Missed)"
                                  : order.status}
                            </span>
                            {sla && (
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  slaToneClass[sla.tone]
                                }`}
                              >
                                <Clock className="size-3" /> {sla.label}
                              </span>
                            )}
                            {order.sourceQuoteId && (
                              <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold uppercase text-primary">
                                From Accepted Quote
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Placed {new Date(order.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                            {" · "}
                            Payment: {payments.find((p) => p.id === order.paymentMethod)?.label || order.paymentMethod}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">Your Order Subtotal</p>
                          <p className="font-display text-xl font-bold text-foreground">{formatRs(order.sellerTotal)}</p>
                        </div>
                      </div>

                      <div className="grid gap-3 rounded-lg border bg-muted p-3 text-xs sm:grid-cols-2">
                        <div>
                          <p className="font-semibold text-foreground">Buyer Details</p>
                          <p className="mt-0.5 text-muted-foreground">
                            <strong className="text-foreground">{order.name}</strong> · {order.phone}
                            {order.email ? ` · ${order.email}` : ""}
                          </p>
                        </div>
                        <div>
                          <p className="font-semibold text-foreground">Delivery Destination & Shipping</p>
                          <p className="mt-0.5 text-muted-foreground">
                            {[order.deliveryCity, order.tehsil, order.district].filter(Boolean).join(", ")}
                            {order.address ? ` — ${order.address}` : ""}
                            {order.shippingLabel
                              ? ` · ${order.shippingLabel} (${Number(order.shippingFee) === 0 ? "Rs 0" : formatRs(order.shippingFee)})`
                              : ""}
                          </p>
                        </div>
                      </div>

                      <ul className="divide-y rounded-lg border bg-card text-xs">
                        {order.matchingItems.map((item, idx) => (
                          <li key={`${item.productId}-${item.variant || ""}-${idx}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <Link to={`/product/${item.productId}`} className="font-medium text-foreground hover:text-primary hover:underline">
                                  {item.title}
                                </Link>
                                {item.isSample && (
                                  <span className="rounded-full bg-cta-soft px-2 py-0.5 text-[10px] font-semibold uppercase text-cta">
                                    Sample
                                  </span>
                                )}
                                {item.variant && (
                                  <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold text-primary">
                                    {item.variant}
                                  </span>
                                )}
                              </div>
                              {item.oemNote && (
                                <p className="text-[11px] text-muted-foreground">OEM / Custom note: {item.oemNote}</p>
                              )}
                            </div>
                            <span className="font-semibold tabular-nums">
                              {item.quantity} {item.isSample ? "sample" : `${item.unit}s`} × {formatRs(item.unitPrice)} = {formatRs(item.lineTotal)}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {isLocked ? (
                        <div className="rounded-lg border border-destructive/50 bg-muted p-3 text-xs text-destructive">
                          <p className="font-semibold">
                            Order Cancelled & Locked — Seller cannot process or fulfill this order
                          </p>
                          <p className="mt-1 text-muted-foreground">
                            {order.autoCancelReason || "Order was cancelled and escalated to Superadmin."}
                          </p>
                        </div>
                      ) : order.status !== "delivered" && (
                        <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
                          <div className="min-w-0 flex-1">
                            <Input
                              value={noteValue}
                              onChange={(e) => setOrderNoteDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))}
                              placeholder="Dispatch / courier / bilty note for buyer (optional)…"
                            />
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {order.status === "pending" && (
                              <>
                                <Button
                                  type="button"
                                  variant="outline-primary"
                                  size="sm"
                                  onClick={() => sellerUpdateOrderStatus(order.id, "confirmed", noteValue)}
                                >
                                  Confirm (24–48h)
                                </Button>
                                <Button
                                  type="button"
                                  variant="cta"
                                  size="sm"
                                  onClick={() => sellerUpdateOrderStatus(order.id, "shipped", noteValue)}
                                >
                                  <Truck className="size-3.5" /> Dispatch Order
                                </Button>
                              </>
                            )}
                            {order.status === "confirmed" && (
                              <Button
                                type="button"
                                variant="cta"
                                size="sm"
                                onClick={() => sellerUpdateOrderStatus(order.id, "shipped", noteValue)}
                              >
                                <Truck className="size-3.5" /> Mark Shipped
                              </Button>
                            )}
                            {(order.status === "confirmed" || order.status === "shipped") && (
                              <Button
                                type="button"
                                variant="default"
                                size="sm"
                                onClick={() => sellerUpdateOrderStatus(order.id, "delivered", noteValue)}
                              >
                                <CheckCircle2 className="size-3.5" /> Mark Fulfilled
                              </Button>
                            )}
                            {order.status === "pending" && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="text-destructive"
                                onClick={() => sellerUpdateOrderStatus(order.id, "cancelled", noteValue)}
                              >
                                Cancel
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                      {order.sellerNote && (order.status === "delivered" || isLocked) && (
                        <p className="text-xs text-muted-foreground">Fulfillment note: {order.sellerNote}</p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeTab === "quotes" && (
          <section className="space-y-4">
            <div className="rounded-xl border bg-card p-4 shadow-card">
              <h2 className="text-lg font-bold">Buyer Quote Requests (Respond within 24–48 Hours Max)</h2>
              <p className="text-xs text-muted-foreground">
                Submit your wholesale quote within 24 to 48 hours maximum. Once accepted by the buyer, it converts directly into a seller order to fulfill.
              </p>
            </div>

            {sellerQuotes.length === 0 ? (
              <div className="rounded-2xl border bg-card p-8 text-center shadow-card">
                <FileText className="mx-auto size-10 text-muted-foreground" />
                <p className="mt-2 font-semibold">No quote requests yet</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  When buyers request a quote on your products or post a wholesale RFQ, it appears here with a 24–48h deadline.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {sellerQuotes.map((rfq) => {
                  const sla = getSlaStatus(rfq.createdAt, rfq.quoteDeadlineAt);
                  const quotes = Array.isArray(rfq.quotes) ? rfq.quotes : [];
                  const myQuote = quotes.find((q) => q.sellerUserId === user.id);
                  const isDirect =
                    (user.supplierId && rfq.supplierId === user.supplierId) || rfq.sellerUserId === user.id;
                  const draft = quoteDrafts[rfq.id] || {
                    unitPrice: myQuote ? String(myQuote.unitPrice) : rfq.targetPrice || "",
                    fulfillmentHours: myQuote ? String(myQuote.fulfillmentHours) : "24",
                    note: myQuote?.note || "",
                  };
                  const cat = categoryBySlug(rfq.category);

                  return (
                    <article key={rfq.id} className="rounded-xl border bg-card p-5 shadow-card space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-base font-bold">{rfq.product}</span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                                isDirect ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground"
                              }`}
                            >
                              {isDirect ? "Direct Product Quote" : "Marketplace RFQ"}
                            </span>
                            {rfq.status === "ordered" ? (
                              <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
                                Ordered ({rfq.orderNumber})
                              </span>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  slaToneClass[sla.tone]
                                }`}
                              >
                                <Clock className="size-3" /> {sla.label}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Qty: <strong className="text-foreground">{rfq.quantity}</strong>
                            {cat ? ` · ${cat.name}` : ""}
                            {rfq.city ? ` · Deliver to ${rfq.city}` : ""}
                            {rfq.targetPrice ? ` · Target: ${formatRs(Number(rfq.targetPrice))}/unit` : ""}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Buyer: <strong className="text-foreground">{rfq.buyerName || "Buyer"}</strong>
                            {rfq.phone ? ` · ${rfq.phone}` : ""}
                            {rfq.buyerEmail ? ` · ${rfq.buyerEmail}` : ""}
                          </p>
                          {rfq.details && <p className="text-xs text-foreground">Notes: {rfq.details}</p>}
                          {rfq.attachment && (
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              {rfq.attachment.dataUrl?.startsWith("data:image/") && (
                                <img
                                  src={rfq.attachment.dataUrl}
                                  alt={rfq.attachment.name}
                                  className="size-12 rounded-lg border object-cover"
                                />
                              )}
                              <a
                                href={rfq.attachment.dataUrl}
                                download={rfq.attachment.name || "attachment"}
                                className="inline-flex items-center gap-1 rounded-full border bg-muted px-2.5 py-1 text-xs font-medium text-primary hover:underline"
                              >
                                <FileText className="size-3.5" /> {rfq.attachment.name || "Attached spec"}
                              </a>
                            </div>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {new Date(rfq.createdAt).toLocaleString("en-GB", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      {myQuote && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-primary-soft p-3 text-xs">
                          <div>
                            <p className="font-semibold text-primary">
                              Your Quote Sent: {formatRs(myQuote.unitPrice)} / unit · Total {formatRs(myQuote.totalPrice)}
                            </p>
                            <p className="text-muted-foreground">
                              Promised fulfillment: {myQuote.fulfillmentHours} hours (within 24–48h max)
                              {myQuote.note ? ` · "${myQuote.note}"` : ""}
                            </p>
                          </div>
                          <span className="rounded-full bg-card px-2.5 py-0.5 font-semibold uppercase text-primary">
                            {myQuote.status}
                          </span>
                        </div>
                      )}

                      {rfq.status === "ordered" ? null : rfq.status === "cancelled" || rfq.missedSla || sla.expired ? (
                        <div className="rounded-lg border border-destructive/50 bg-muted p-3 text-xs text-destructive">
                          <p className="font-semibold">
                            Quote Request Cancelled & Locked — Seller can no longer quote or process
                          </p>
                          <p className="mt-1 text-muted-foreground">
                            {rfq.autoCancelReason || "The 48-hour max quote window expired and this request was escalated to Superadmin."}
                          </p>
                        </div>
                      ) : (
                        <form onSubmit={(e) => handleSubmitQuote(e, rfq)} className="grid gap-3 rounded-lg border bg-muted p-4 md:grid-cols-4">
                          <Field label="Unit Price (PKR) *">
                            <Input
                              type="number"
                              min="1"
                              value={draft.unitPrice}
                              onChange={(e) => updateQuoteDraft(rfq.id, { unitPrice: e.target.value })}
                              placeholder="e.g. 1450"
                              required
                            />
                          </Field>
                          <Field label="Fulfill Window (24–48h max) *">
                            <select
                              value={draft.fulfillmentHours}
                              onChange={(e) => updateQuoteDraft(rfq.id, { fulfillmentHours: e.target.value })}
                              className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-primary"
                            >
                              <option value="24">24 hours (Priority)</option>
                              <option value="36">36 hours</option>
                              <option value="48">48 hours (Max SLA)</option>
                            </select>
                          </Field>
                          <Field label="Quote Note (optional)">
                            <Input
                              value={draft.note}
                              onChange={(e) => updateQuoteDraft(rfq.id, { note: e.target.value })}
                              placeholder="Stock ready, dispatch details…"
                            />
                          </Field>
                          <div className="flex items-end">
                            <Button type="submit" variant="cta" className="w-full">
                              {myQuote ? "Update Quote" : "Send Quote"}
                            </Button>
                          </div>
                        </form>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeTab === "messages" && (
          <section className="space-y-4">
            <div className="rounded-xl border bg-card p-4 shadow-card">
              <h2 className="text-lg font-bold">Seller Messages Inbox</h2>
              <p className="text-xs text-muted-foreground">
                Reply directly to buyer inquiries about your products, MOQ, samples, and delivery timelines.
              </p>
            </div>

            {inboxThreads.length === 0 ? (
              <div className="rounded-2xl border bg-card p-8 text-center shadow-card">
                <MessageSquare className="mx-auto size-10 text-muted-foreground" />
                <p className="mt-2 font-semibold">No buyer messages yet</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  When buyers click "Contact supplier" on your products or store page, their inquiries appear here.
                </p>
              </div>
            ) : (
              <div className="grid min-h-[520px] overflow-hidden rounded-2xl border bg-card shadow-card md:grid-cols-[280px_1fr]">
                <aside className="border-b md:border-b-0 md:border-r">
                  {inboxThreads.map((thread) => (
                    <button
                      key={thread.key}
                      type="button"
                      onClick={() => setActiveThreadKey(thread.key)}
                      className={`flex w-full cursor-pointer items-center gap-3 border-b px-4 py-3 text-left ${
                        currentThread?.key === thread.key ? "bg-primary-soft" : "hover:bg-muted"
                      }`}
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-deep font-display font-bold text-primary-foreground">
                        {thread.buyerName.charAt(0).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{thread.buyerName}</span>
                        <span className="block truncate text-xs text-muted-foreground">{thread.lastMessage.body}</span>
                      </span>
                    </button>
                  ))}
                </aside>
                <div className="flex flex-col">
                  {currentThread && (
                    <header className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3">
                      <div>
                        <p className="font-semibold">{currentThread.buyerName}</p>
                        <p className="text-xs text-muted-foreground">
                          {currentThread.buyerEmail}
                          {currentThread.buyerPhone ? ` · ${currentThread.buyerPhone}` : ""}
                          {currentThread.buyerCity ? ` · ${currentThread.buyerCity}` : ""}
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground">{currentThread.messages.length} message(s)</span>
                    </header>
                  )}
                  <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
                    {currentThread?.messages.map((msg) => {
                      const fromSeller = msg.sender === "seller" || msg.sender === "superadmin";
                      const prod = msg.productId ? allProducts.find((p) => p.id === msg.productId) : null;
                      return (
                        <div
                          key={msg.id}
                          className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                            fromSeller ? "self-end bg-primary text-primary-foreground" : "self-start bg-muted"
                          }`}
                        >
                          {msg.sender === "superadmin" && (
                            <p className="mb-1 text-[10px] font-semibold uppercase">Superadmin</p>
                          )}
                          {prod && <p className="mb-1 text-xs opacity-75">Re: {prod.title}</p>}
                          <p className="whitespace-pre-wrap">{msg.body}</p>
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
                    })}
                  </div>
                  {currentThread && (
                    <form onSubmit={handleSellerReply} className="flex items-end gap-2 border-t p-3">
                      <Textarea
                        rows={2}
                        value={inboxDraft}
                        maxLength={2000}
                        onChange={(e) => setInboxDraft(e.target.value)}
                        placeholder={`Reply to ${currentThread.buyerName}…`}
                        className="resize-none"
                      />
                      <Button type="submit" size="icon" aria-label="Send reply" disabled={!inboxDraft.trim()}>
                        <Send />
                      </Button>
                    </form>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {activeTab === "analytics" && (
          <section className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border bg-card p-5 shadow-card">
                <p className="text-xs font-medium text-muted-foreground">Total Product Views</p>
                <p className="mt-1 font-display text-3xl font-bold tabular-nums">{totalSellerViews}</p>
              </div>
              <div className="rounded-xl border bg-card p-5 shadow-card">
                <p className="text-xs font-medium text-muted-foreground">Orders Received</p>
                <p className="mt-1 font-display text-3xl font-bold tabular-nums">{activeSellerOrders.length}</p>
              </div>
              <div className="rounded-xl border bg-card p-5 shadow-card">
                <p className="text-xs font-medium text-muted-foreground">Units Sold</p>
                <p className="mt-1 font-display text-3xl font-bold tabular-nums">{totalSellerUnits.toLocaleString("en-PK")}</p>
              </div>
              <div className="rounded-xl border bg-card p-5 shadow-card">
                <p className="text-xs font-medium text-muted-foreground">Quotes Submitted</p>
                <p className="mt-1 font-display text-3xl font-bold tabular-nums">
                  {quotedRfqsCount} <span className="text-xs font-normal text-muted-foreground">/ {sellerQuotes.length} RFQs</span>
                </p>
              </div>
            </div>

            <div className="rounded-2xl border bg-card shadow-card">
              <header className="flex items-center justify-between border-b px-5 py-3">
                <h2 className="font-semibold">Product Performance Breakdown ({myProductStats.length})</h2>
                <span className="text-xs text-muted-foreground">Total Revenue: {formatRs(totalSellerRevenue)}</span>
              </header>
              {myProductStats.length === 0 ? (
                <p className="p-8 text-center text-sm text-muted-foreground">
                  List wholesale products to track views, orders, units sold, and revenue.
                </p>
              ) : (
                <div className="divide-y">
                  {myProductStats.map(({ product, views, orderCount, unitsSold, revenue }) => (
                    <div key={product.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 text-sm">
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <img src={product.image} alt={product.title} className="size-12 shrink-0 rounded-lg border object-cover" />
                        <div className="min-w-0">
                          <Link to={`/product/${product.id}`} className="block truncate font-semibold hover:text-primary hover:underline">
                            {product.title}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            MOQ {product.moq} {product.unit}s {product.seoScore != null ? `· SEO ${product.seoScore}/100` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
                        <span><strong>{views}</strong> views</span>
                        <span><strong>{orderCount}</strong> orders</span>
                        <span><strong>{unitsSold}</strong> units</span>
                        <span className="font-display text-sm font-bold text-primary">{formatRs(revenue)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === "products" && (
        <div className="grid gap-8 lg:grid-cols-2">
          <section className="rounded-2xl border bg-card p-6 shadow-card">
            <form onSubmit={submitProduct} className="space-y-5" noValidate>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PackagePlus className="size-5 text-cta" />
                  <h2 className="text-xl font-bold">List a wholesale product</h2>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold tabular-nums ${
                    evaluation.seoPassed ? "bg-primary-soft text-primary" : "bg-cta-soft text-cta"
                  }`}
                >
                  SEO Score: {evaluation.score}/100
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                Complete all required fields (<span className="text-destructive">*</span>), upload 1–8 images, and reach an SEO score of <strong>70+</strong> to publish.
              </p>

              {submitError && (
                <div className="rounded-xl border border-destructive/50 bg-muted p-3 text-sm text-destructive">
                  {submitError}
                </div>
              )}

              <Field
                label="Product name *"
                error={submitAttempted && productForm.title.trim().length < 5 ? "Enter at least 5 characters" : ""}
              >
                <Input
                  name="title"
                  value={productForm.title}
                  onChange={(e) => updateField("title", e.target.value)}
                  placeholder="e.g. Export Quality Cotton Bedsheet Set Wholesale"
                  required
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-3">
                <Field
                  label="Category *"
                  error={submitAttempted && !productForm.category ? "Select a category" : ""}
                >
                  <select
                    name="category"
                    value={productForm.category}
                    onChange={(e) => {
                      updateField("category", e.target.value);
                      updateField("subcategory", "");
                    }}
                    className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:border-primary"
                    required
                  >
                    <option value="">Select category</option>
                    {categories.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>{cat.name}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Subcategory (optional)">
                  <select
                    name="subcategory"
                    value={productForm.subcategory || ""}
                    onChange={(e) => updateField("subcategory", e.target.value)}
                    disabled={!productForm.category}
                    className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:border-primary disabled:opacity-50"
                  >
                    <option value="">All / General</option>
                    {(categoryBySlug(productForm.category)?.subcategories || []).map((sub) => (
                      <option key={sub.slug} value={sub.slug}>{sub.name}</option>
                    ))}
                  </select>
                </Field>
                <Field
                  label="Unit *"
                  error={submitAttempted && !productForm.unit.trim() ? "Enter unit (e.g. piece, set, kg)" : ""}
                >
                  <Input
                    name="unit"
                    value={productForm.unit}
                    onChange={(e) => updateField("unit", e.target.value)}
                    placeholder="piece"
                    required
                  />
                </Field>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <Field
                  label="Regular Price (PKR) *"
                  error={submitAttempted && Number(productForm.price) <= 0 ? "Enter regular price" : ""}
                >
                  <Input
                    name="price"
                    type="number"
                    min="1"
                    value={productForm.price}
                    onChange={(e) => updateField("price", e.target.value)}
                    placeholder="2500"
                    required
                  />
                </Field>
                <Field
                  label="Sale Price (PKR) *"
                  error={
                    submitAttempted && Number(productForm.salePrice) <= 0
                      ? "Enter sale price"
                      : Number(productForm.price) > 0 && Number(productForm.salePrice) > Number(productForm.price)
                        ? "Must be <= regular price"
                        : ""
                  }
                >
                  <Input
                    name="salePrice"
                    type="number"
                    min="1"
                    value={productForm.salePrice}
                    onChange={(e) => updateField("salePrice", e.target.value)}
                    placeholder="2150"
                    required
                  />
                </Field>
                <Field
                  label="MOQ *"
                  error={submitAttempted && Number(productForm.moq) < 1 ? "Min 1" : ""}
                >
                  <Input
                    name="moq"
                    type="number"
                    min="1"
                    value={productForm.moq}
                    onChange={(e) => updateField("moq", e.target.value)}
                    required
                  />
                </Field>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <Field label="Lead time (days)">
                  <Input
                    name="leadTimeDays"
                    type="number"
                    min="1"
                    value={productForm.leadTimeDays}
                    onChange={(e) => updateField("leadTimeDays", e.target.value)}
                  />
                </Field>
                <Field label="Bulk tier qty (optional)">
                  <Input
                    name="bulkMinQty"
                    type="number"
                    min="2"
                    value={productForm.bulkMinQty}
                    onChange={(e) => updateField("bulkMinQty", e.target.value)}
                    placeholder="e.g. 100"
                  />
                </Field>
                <Field label="Bulk tier price (optional)">
                  <Input
                    name="bulkPrice"
                    type="number"
                    min="1"
                    value={productForm.bulkPrice}
                    onChange={(e) => updateField("bulkPrice", e.target.value)}
                    placeholder="e.g. 1950"
                  />
                </Field>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="seller-product-photos" className="text-sm font-medium leading-none">
                    Product Images * <span className="text-xs text-muted-foreground">(min 1, max 8)</span>
                  </label>
                  <span className="text-xs font-semibold tabular-nums text-primary">
                    {productImages.length} / 8 uploaded
                  </span>
                </div>

                {productImages.length < 8 && (
                  <label
                    htmlFor="seller-product-photos"
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border border-dashed p-3 text-sm transition-colors hover:border-primary ${
                      productImages.length > 0 ? "border-primary bg-primary-soft" : "border-input bg-muted"
                    }`}
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-card text-primary">
                      <ImagePlus className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground">
                        {productImages.length === 0 ? "Upload product photos (1 to 8)" : `Add more photos (${8 - productImages.length} left)`}
                      </p>
                      <p className="text-xs text-muted-foreground">Select one or multiple JPG / PNG images</p>
                    </div>
                    <input
                      id="seller-product-photos"
                      type="file"
                      accept="image/*"
                      multiple
                      className="sr-only"
                      onChange={handleProductPhotos}
                    />
                  </label>
                )}

                {productImages.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {productImages.map((img, idx) => (
                      <div key={`${img.name}-${idx}`} className="relative overflow-hidden rounded-lg border bg-muted">
                        <img src={img.dataUrl} alt={img.name} className="aspect-square size-full object-cover" />
                        {idx === 0 && (
                          <span className="absolute left-1 top-1 rounded bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                            Main
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeProductImage(idx)}
                          aria-label={`Remove image ${idx + 1}`}
                          className="absolute right-1 top-1 flex size-5 cursor-pointer items-center justify-center rounded-full bg-card text-foreground shadow hover:text-destructive"
                        >
                          <X className="size-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {submitAttempted && productImages.length === 0 && (
                  <p className="text-xs text-destructive">Upload at least 1 product image (up to 8 max).</p>
                )}
              </div>

              <Field
                label="Product description * (min 30 chars, 140+ recommended)"
                error={submitAttempted && productForm.description.trim().length < 30 ? "Write at least 30 characters describing the product" : ""}
              >
                <Textarea
                  name="description"
                  rows={3}
                  value={productForm.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  placeholder="Material, GSM/size, quality grade, wholesale packaging, minimum order & delivery details across Pakistan…"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  {productForm.description.trim().length} characters
                </p>
              </Field>

              <div className="grid gap-4 md:grid-cols-3">
                <Field label="Material (optional)">
                  <Input
                    name="material"
                    value={productForm.material}
                    onChange={(e) => updateField("material", e.target.value)}
                    placeholder="e.g. 100% Cotton"
                  />
                </Field>
                <Field label="Origin (optional)">
                  <Input
                    name="origin"
                    value={productForm.origin}
                    onChange={(e) => updateField("origin", e.target.value)}
                    placeholder="Faisalabad"
                  />
                </Field>
                <Field label="Packaging (optional)">
                  <Input
                    name="packaging"
                    value={productForm.packaging}
                    onChange={(e) => updateField("packaging", e.target.value)}
                    placeholder="Export cartons"
                  />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 rounded-xl border bg-muted p-4">
                <Field label="Product Variants (optional, comma-separated)">
                  <Input
                    name="variants"
                    value={productForm.variants}
                    onChange={(e) => updateField("variants", e.target.value)}
                    placeholder="e.g. Size 4, Size 5, White/Black"
                  />
                </Field>
                <Field label="Sample Price (PKR, optional)">
                  <Input
                    name="samplePrice"
                    type="number"
                    min="1"
                    value={productForm.samplePrice}
                    onChange={(e) => updateField("samplePrice", e.target.value)}
                    placeholder="e.g. 2800 for 1 sample"
                  />
                </Field>
                <div className="sm:col-span-2">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-foreground">
                    <input
                      type="checkbox"
                      checked={Boolean(productForm.oemAvailable)}
                      onChange={(e) => updateField("oemAvailable", e.target.checked)}
                      className="size-4"
                    />
                    OEM / Custom Logo & Packaging Available for Buyers
                  </label>
                </div>
              </div>

              <div className="space-y-4 rounded-xl border bg-muted p-4">
                <div className="flex items-center gap-2">
                  <Search className="size-4 text-primary" />
                  <h3 className="text-sm font-bold">Required SEO Fields (Must score 70+)</h3>
                </div>

                <Field
                  label="Focus Keyword * (include in title, description & meta)"
                  error={submitAttempted && productForm.seoKeyword.trim().length < 3 ? "Enter a focus keyword (min 3 chars)" : ""}
                >
                  <Input
                    name="seoKeyword"
                    value={productForm.seoKeyword}
                    onChange={(e) => updateField("seoKeyword", e.target.value)}
                    placeholder="e.g. cotton bedsheet"
                    required
                  />
                </Field>

                <Field
                  label={`SEO Meta Title * (${productForm.seoTitle.trim().length}/65 chars — 25–65 ideal)`}
                  error={submitAttempted && productForm.seoTitle.trim().length < 15 ? "Enter SEO title (min 15 chars)" : ""}
                >
                  <Input
                    name="seoTitle"
                    value={productForm.seoTitle}
                    onChange={(e) => updateField("seoTitle", e.target.value)}
                    placeholder="e.g. Cotton Bedsheet Wholesale Price in Pakistan | Store.pk"
                    required
                  />
                </Field>

                <Field
                  label={`SEO Meta Description * (${productForm.seoDescription.trim().length}/160 chars — 70–160 ideal)`}
                  error={submitAttempted && productForm.seoDescription.trim().length < 40 ? "Enter SEO meta description (min 40 chars)" : ""}
                >
                  <Textarea
                    name="seoDescription"
                    rows={2}
                    value={productForm.seoDescription}
                    onChange={(e) => updateField("seoDescription", e.target.value)}
                    placeholder="e.g. Buy export quality cotton bedsheet sets wholesale in Pakistan direct from factory. Fast delivery & low MOQ."
                    required
                  />
                </Field>

                <Field
                  label="SEO Search Tags * (comma-separated, 3+ recommended)"
                  error={submitAttempted && !productForm.seoTags.trim() ? "Enter at least 1 search tag" : ""}
                >
                  <Input
                    name="seoTags"
                    value={productForm.seoTags}
                    onChange={(e) => updateField("seoTags", e.target.value)}
                    placeholder="cotton bedsheet, wholesale bedding, faisalabad textiles"
                    required
                  />
                </Field>
              </div>

              {!evaluation.canPublish && (
                <div className="rounded-xl border border-destructive/50 bg-muted p-3 text-xs text-foreground">
                  <p className="font-semibold text-destructive">
                    {evaluation.missingRequired.length > 0
                      ? `${evaluation.missingRequired.length} required item(s) still missing`
                      : `SEO score is ${evaluation.score}/100 — need ${70 - evaluation.score} more point(s) to reach 70+`}
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    Check the live line-by-line guide on the right to see everything needed before publishing.
                  </p>
                </div>
              )}

              <Button type="submit" variant="cta" size="xl" className="w-full">
                {evaluation.canPublish
                  ? `Publish product (SEO ${evaluation.score}/100)`
                  : `Publish product (Requires all fields & SEO 70+)`}
              </Button>
            </form>
          </section>

          <section className="space-y-6">
            <div className="rounded-2xl border bg-card p-6 shadow-card space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-5 text-primary" />
                  <h2 className="text-lg font-bold">Live SEO Score & Missing Line-by-Line</h2>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold tabular-nums ${
                    evaluation.seoPassed ? "bg-primary-soft text-primary" : "bg-cta-soft text-cta"
                  }`}
                >
                  {evaluation.score} / 100
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full transition-all ${scoreBarColor}`}
                    style={{ width: `${evaluation.score}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {evaluation.seoPassed
                    ? "SEO threshold passed (70+). Great job!"
                    : `Minimum 70 required to publish — ${70 - evaluation.score} more SEO points needed.`}
                </p>
              </div>

              <div className="rounded-xl border bg-muted p-3.5 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Search Preview
                </p>
                <p className="truncate text-sm font-semibold text-primary">
                  {productForm.seoTitle.trim() || productForm.title.trim() || "Your SEO Meta Title appears here"}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  store.pk/product/{evaluation.seoSlug || "your-product-slug"}
                </p>
                <p className="line-clamp-2 text-xs text-foreground">
                  {productForm.seoDescription.trim() ||
                    "Your SEO meta description preview will appear here once entered."}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Live Requirements & SEO Checklist</span>
                  <span className="text-muted-foreground">
                    {evaluation.checks.length - missingLineItems.length}/{evaluation.checks.length} optimal
                  </span>
                </div>
                <ul className="divide-y rounded-xl border bg-card">
                  {evaluation.checks.map((item) => (
                    <li key={item.key} className="flex items-start gap-2.5 px-3.5 py-2.5 text-xs">
                      {item.requiredOk && item.idealOk ? (
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                      ) : item.requiredOk ? (
                        <AlertCircle className="mt-0.5 size-4 shrink-0 text-cta" />
                      ) : (
                        <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="font-semibold text-foreground">{item.label}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              !item.requiredOk
                                ? "bg-cta-soft text-destructive"
                                : !item.idealOk
                                  ? "bg-cta-soft text-cta"
                                  : "bg-primary-soft text-primary"
                            }`}
                          >
                            {!item.requiredOk ? "Missing" : !item.idealOk ? "Boost SEO" : "OK"}
                          </span>
                        </div>
                        <p className="mt-0.5 text-muted-foreground">{item.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-xl font-bold">My listed products ({myProducts.length})</h2>
              {myProducts.length === 0 ? (
                <div className="rounded-2xl border bg-card p-8 text-center shadow-card">
                  <Store className="mx-auto size-10 text-muted-foreground" />
                  <p className="mt-3 font-semibold">No products listed yet</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Fill in all required details and score 70+ SEO to publish your first product.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {myProducts.map((item) => {
                    const range = priceRange(item);
                    const cat = categoryBySlug(item.category);
                    const imgCount = Array.isArray(item.images) ? item.images.length : 1;
                    return (
                      <div key={item.id} className="flex items-center gap-4 rounded-xl border bg-card p-4 shadow-card">
                        <img
                          src={item.image}
                          alt={item.title}
                          width="64"
                          height="64"
                          className="size-14 shrink-0 rounded-lg border object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <Link to={`/product/${item.id}`} className="block truncate font-semibold hover:text-primary hover:underline">
                            {item.title}
                          </Link>
                          <p className="truncate text-xs text-muted-foreground">
                            {cat?.name ?? item.category} · MOQ {item.moq} {item.unit}s · {imgCount} photo{imgCount === 1 ? "" : "s"}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <span className="font-display text-sm font-bold text-foreground">
                              {range.min === range.max ? formatRs(range.min) : `${formatRs(range.min)} – ${formatRs(range.max)}`} / {item.unit}
                            </span>
                            {item.regularPrice && item.salePrice && item.salePrice < item.regularPrice && (
                              <del className="text-xs text-muted-foreground">{formatRs(item.regularPrice)}</del>
                            )}
                            {item.seoScore != null && (
                              <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold text-primary">
                                SEO {item.seoScore}/100
                              </span>
                            )}
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Delete product"
                          onClick={() => deleteSellerProduct(item.id)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
        )}
      </div>
    );
  }

  return (
    <div className="container-page space-y-14 pt-8">
      <PageHero
        tag="Sell on store.pk"
        title="Sell wholesale to buyers across Pakistan"
        text={
          user?.role === "buyer"
            ? "Switch your Buyer account to a Seller Account by completing your remaining company and verification details below."
            : "Create a Seller Account with your company details, CNIC and visiting card to list your products immediately."
        }
      >
        {user?.role === "buyer" ? (
          <Button
            type="button"
            variant="cta"
            size="xl"
            onClick={() => {
              setShowUpgradeForm(true);
              document.getElementById("become-seller")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            <Building2 /> Become a Seller
          </Button>
        ) : (
          <Button asChild variant="cta" size="xl">
            <Link to="/auth?mode=signup&role=seller">
              <Building2 /> Create Seller Account
            </Link>
          </Button>
        )}
        <Button asChild variant="on-dark" size="xl">
          <Link to="/seller-verification">How verification works</Link>
        </Button>
      </PageHero>

      {user?.role === "buyer" && showUpgradeForm && (
        <section id="become-seller" className="mx-auto max-w-2xl rounded-2xl border bg-card p-6 shadow-card md:p-8">
          <form onSubmit={submitUpgrade} className="space-y-5" noValidate>
            <div>
              <span className="inline-block rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
                Buyer → Seller Account Upgrade
              </span>
              <h2 className="mt-2 text-2xl font-bold">Become a Seller</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Your email (<strong>{user.email}</strong>) is already verified. Complete the remaining seller fields to start listing products.
              </p>
            </div>

            {upgradeError && (
              <div className="rounded-lg border border-destructive/50 bg-muted p-3 text-sm text-destructive">
                {upgradeError}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Company name *">
                <Input
                  name="companyName"
                  placeholder="e.g. Al-Noor Textiles"
                  onChange={() => upgradeError && setUpgradeError("")}
                  required
                />
              </Field>
              <Field label="Mobile number *">
                <Input
                  name="phone"
                  type="tel"
                  defaultValue={user.phone || ""}
                  placeholder="0300 1234567"
                  onChange={() => upgradeError && setUpgradeError("")}
                  required
                />
              </Field>
            </div>

            <PakistanLocationFields
              idPrefix="upgrade"
              district={upgradeDistrict}
              tehsil={upgradeTehsil}
              city={upgradeCity}
              address={upgradeAddress}
              onDistrictChange={(val) => {
                setUpgradeDistrict(val);
                if (upgradeError) setUpgradeError("");
              }}
              onTehsilChange={(val) => {
                setUpgradeTehsil(val);
                if (upgradeError) setUpgradeError("");
              }}
              onCityChange={(val) => {
                setUpgradeCity(val);
                if (upgradeError) setUpgradeError("");
              }}
              onAddressChange={(val) => {
                setUpgradeAddress(val);
                if (upgradeError) setUpgradeError("");
              }}
            />

            <div className="space-y-3">
              <UpgradeDocBox
                id="upgrade-id-card"
                label="ID Card (CNIC) upload *"
                hint="Upload front/back CNIC photo or PDF"
                doc={idCardDoc}
                onChange={(event) => handleUpgradeDoc(event, setIdCardDoc)}
              />
              <UpgradeDocBox
                id="upgrade-visiting-card"
                label="Company / Visiting Card upload *"
                hint="Upload business visiting card photo or PDF"
                doc={visitingCardDoc}
                onChange={(event) => handleUpgradeDoc(event, setVisitingCardDoc)}
              />
            </div>

            <Button type="submit" variant="cta" size="xl" className="w-full">
              Complete & Switch to Seller Account
            </Button>
          </form>
        </section>
      )}

      <FeatureGrid
        items={[
          { icon: <Users className="size-5" />, title: "Nationwide buyers", text: "Reach retailers and distributors from Karachi to Gilgit." },
          { icon: <MessageSquare className="size-5" />, title: "Direct enquiries", text: "Buyers message you and send quotation requests." },
          { icon: <BadgeCheck className="size-5" />, title: "Verified badge", text: "Stand out with a badge buyers trust." },
          { icon: <Store className="size-5" />, title: "Your own profile", text: "A supplier page showing all your products and ratings." },
        ]}
      />
      <section id="apply" className="mx-auto max-w-3xl rounded-2xl border bg-card p-6 shadow-card md:p-8">
        {done ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <CircleCheck className="size-12 text-primary" />
            <h2 className="text-2xl font-bold">Application received</h2>
            <p className="max-w-sm text-sm text-muted-foreground">Thank you! Our team will call you on your mobile number within 2 working days.</p>
            <Button asChild variant="outline-primary" className="mt-2">
              <Link to="/">Back to home</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5" noValidate>
            <div>
              <h2 className="text-2xl font-bold">Or submit a supplier enquiry</h2>
              <p className="mt-1 text-sm text-muted-foreground">Want our onboarding team to call you? Fill in this quick form.</p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Company name" error={errors.company_name}><Input name="company_name" placeholder="e.g. Sialkot Sports Works" /></Field>
              <Field label="Your name" error={errors.contact_name}><Input name="contact_name" placeholder="Full name" /></Field>
              <Field label="Mobile number" error={errors.phone}><Input name="phone" placeholder="0300 1234567" /></Field>
              <Field label="Email" error={errors.email}><Input name="email" type="email" placeholder="you@company.pk" /></Field>
              <Field label="City" error={errors.city}><Input name="city" placeholder="Sialkot" /></Field>
              <Field label="What do you sell?" error={errors.category}>
                <select
                  name="category"
                  defaultValue=""
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:border-primary"
                >
                  <option value="" disabled>Select category</option>
                  {categories.map((category) => (
                    <option key={category.slug} value={category.slug}>{category.name}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="About your business (optional)">
              <Textarea name="details" rows={4} placeholder="Products, production capacity, years in business…" />
            </Field>
            <Button type="submit" variant="cta" size="xl" className="w-full" disabled={sending}>
              {sending ? "Sending…" : "Submit application"}
            </Button>
          </form>
        )}
      </section>
    </div>
  );
}
