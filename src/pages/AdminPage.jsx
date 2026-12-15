import { useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  AlertTriangle,
  Award,
  BadgeCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  ImagePlus,
  Mail,
  MessageSquare,
  Package,
  Pencil,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  Store,
  Trash2,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import {
  Button,
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Field,
  Input,
  Select,
  Textarea,
  useDocumentTitle,
} from "../components/ui";
import { categories, categoryBySlug, formatRs, getSlaStatus, payments, priceRange, readUploadFile } from "../lib";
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

const orderStatusFilterOptions = [
  { value: "", label: "All statuses" },
  ...statusOptions,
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
    messages = [],
    escalations = {},
    applications,
    allProducts,
    allSuppliers,
    getSupplierById,
    productViews = {},
    productViewLogs = [],
    updateUserRole,
    updateSellerVerification,
    deleteUserAccount,
    updateOrderStatus,
    resetPassword,
    adminUpdateProduct,
    adminDeleteProduct,
    updateEscalation,
    logEscalationContact,
    reopenWillingBuyerRfq,
    sendMessage,
    notify,
  } = useStore();
  const [tab, setTab] = useState("top100");
  const [editingEmail, setEditingEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState(null);
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("");
  const [accountOrdersUserId, setAccountOrdersUserId] = useState(null);
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState(null);
  const [editingProductForm, setEditingProductForm] = useState(null);
  const [editProductError, setEditProductError] = useState("");
  const [previewDoc, setPreviewDoc] = useState(null);
  const [expandedBuyerKey, setExpandedBuyerKey] = useState(null);
  const [supplierFilter, setSupplierFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [catalogSearch, setCatalogSearch] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderRoleFilter, setOrderRoleFilter] = useState("all");
  const [orderStatusFilter, setOrderStatusFilter] = useState("");
  const [unfulfilledTypeFilter, setUnfulfilledTypeFilter] = useState("all");
  const [unfulfilledSearch, setUnfulfilledSearch] = useState("");
  const [willingFilter, setWillingFilter] = useState("willing");
  const [contactModal, setContactModal] = useState(null);
  const [onlyRegisteredViewers, setOnlyRegisteredViewers] = useState(false);
  const [adminThreadKey, setAdminThreadKey] = useState("");
  const [adminReplyDraft, setAdminReplyDraft] = useState("");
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

  function openEditProduct(product) {
    const range = priceRange(product);
    const images = Array.isArray(product.images) && product.images.length > 0 ? product.images : [product.image];
    setEditProductError("");
    setEditingProductForm({
      id: product.id,
      title: product.title || "",
      category: product.category || "",
      unit: product.unit || "piece",
      moq: String(product.moq ?? 1),
      regularPrice: String(product.regularPrice ?? range.max ?? 1),
      salePrice: String(product.salePrice ?? range.min ?? 1),
      leadTimeDays: String(product.leadTimeDays ?? 7),
      description: product.description || "",
      images,
      seoKeyword: product.seo?.keyword || "",
      seoTitle: product.seo?.title || "",
      seoDescription: product.seo?.description || "",
      seoTags: Array.isArray(product.seo?.tags) ? product.seo.tags.join(", ") : "",
    });
  }

  async function handleEditProductImages(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length || !editingProductForm) return;
    const remaining = 8 - editingProductForm.images.length;
    if (remaining <= 0) {
      notify("Maximum 8 images allowed", "Remove an image before adding another.");
      return;
    }
    try {
      const uploaded = await Promise.all(
        files.slice(0, remaining).map((file) => readUploadFile(file, 720, 0.68))
      );
      setEditingProductForm((prev) =>
        prev ? { ...prev, images: [...prev.images, ...uploaded.map((u) => u.dataUrl)].slice(0, 8) } : prev
      );
    } catch {
      notify("Upload failed", "Could not read one of the selected images.");
    }
  }

  function submitEditProduct(event) {
    event.preventDefault();
    if (!editingProductForm) return;
    const result = adminUpdateProduct(editingProductForm.id, editingProductForm);
    if (!result.ok) {
      setEditProductError(result.error);
      notify("Couldn't update product", result.error);
      return;
    }
    setEditingProductForm(null);
    setEditProductError("");
  }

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

  const enrichedOrders = orders.map((order) => {
    const buyerAccount = users.find((u) => u.id === order.userId) || null;
    const items = (order.items || []).map((item) => {
      const prod = allProducts.find((p) => p.id === item.productId);
      const supplierId = item.supplierId || prod?.supplierId;
      const supplier = supplierId ? getSupplierById(supplierId) : null;
      const sellerAccount =
        users.find(
          (u) =>
            (supplier?.ownerUserId && u.id === supplier.ownerUserId) ||
            (prod?.ownerUserId && u.id === prod.ownerUserId) ||
            (u.supplierId && supplierId && u.supplierId === supplierId)
        ) || null;
      return {
        ...item,
        supplierId,
        supplier,
        sellerAccount,
      };
    });
    return {
      ...order,
      buyerAccount,
      buyerRole: buyerAccount?.role || "buyer",
      items,
      hasSellerAccountItem: items.some((i) => Boolean(i.sellerAccount)),
    };
  });

  const filteredOrders = enrichedOrders.filter((order) => {
    if (orderStatusFilter && order.status !== orderStatusFilter) return false;
    if (orderRoleFilter === "buyer" && order.buyerRole !== "buyer") return false;
    if (orderRoleFilter === "seller" && !order.hasSellerAccountItem && order.buyerRole !== "seller") return false;
    const query = orderSearch.trim().toLowerCase();
    if (query) {
      const itemText = order.items
        .map(
          (i) =>
            `${i.title} ${i.supplier?.name ?? ""} ${i.sellerAccount?.companyName ?? ""} ${i.sellerAccount?.email ?? ""} ${i.sellerAccount?.phone ?? ""}`
        )
        .join(" ");
      const haystack = `${order.orderNumber} ${order.name} ${order.phone} ${order.deliveryCity} ${order.address} ${order.buyerAccount?.email ?? ""} ${order.buyerAccount?.fullName ?? ""} ${itemText}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const filteredUsers = users.filter((account) => {
    const role = account.role || "buyer";
    if (userRoleFilter === "pending_verification") {
      if (role !== "seller" || (account.verificationStatus || "pending") !== "pending") return false;
    } else if (userRoleFilter && role !== userRoleFilter) {
      return false;
    }
    const query = userSearch.trim().toLowerCase();
    if (query) {
      const haystack = `${account.companyName ?? ""} ${account.fullName ?? ""} ${account.email ?? ""} ${account.phone ?? ""} ${account.city ?? ""} ${account.district ?? ""} ${account.tehsil ?? ""}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const inspectedUser = accountOrdersUserId ? users.find((u) => u.id === accountOrdersUserId) : null;
  const inspectedBuyerOrders = inspectedUser
    ? enrichedOrders.filter((o) => o.userId === inspectedUser.id)
    : [];
  const inspectedSellerOrders = inspectedUser
    ? enrichedOrders.filter((o) =>
        o.items.some(
          (item) =>
            item.sellerAccount?.id === inspectedUser.id ||
            (inspectedUser.supplierId && item.supplierId === inspectedUser.supplierId)
        )
      )
    : [];

  const unfulfilledOrderCases = enrichedOrders
    .filter((order) => {
      if (order.status === "cancelled" || order.missedSla) return true;
      if (order.status !== "delivered") {
        const sla = getSlaStatus(order.createdAt, order.quoteDueAt);
        return sla.expired;
      }
      return false;
    })
    .map((order) => {
      const key = `order:${order.id}`;
      const esc = escalations[key] || {};
      const sellerMap = new Map();
      for (const item of order.items || []) {
        const sid = item.supplierId || item.sellerAccount?.id || item.supplier?.name || "store";
        if (!sellerMap.has(sid)) {
          sellerMap.set(sid, {
            supplierId: item.supplierId || null,
            name: item.sellerAccount?.companyName || item.supplier?.name || item.supplierId || "Store Supplier",
            email: item.sellerAccount?.email || item.supplier?.email || "",
            phone: item.sellerAccount?.phone || item.supplier?.phone || "",
            city: item.sellerAccount?.city || item.supplier?.city || "",
            address: item.sellerAccount?.address || item.supplier?.address || "",
          });
        }
      }
      const firstItem = order.items[0];
      const firstProd = firstItem ? allProducts.find((p) => p.id === firstItem.productId) : null;
      return {
        key,
        sourceType: "order",
        sourceId: order.id,
        reference: order.orderNumber,
        title: order.items.map((i) => `${i.title} × ${i.quantity}`).join(", ") || "Order",
        productTitle: firstItem?.title || "Wholesale Order",
        productId: firstItem?.productId || null,
        category: firstProd?.category || "",
        quantity: order.items.reduce((s, i) => s + (i.quantity || 0), 0) || 1,
        amountLabel: formatRs(order.total),
        createdAt: order.createdAt,
        deadlineAt: order.quoteDueAt,
        reason:
          order.autoCancelReason ||
          (order.status === "cancelled"
            ? "Order cancelled before fulfillment"
            : "Order exceeded 48h max fulfillment deadline"),
        buyer: {
          userId: order.userId || null,
          name: order.buyerAccount?.fullName || order.name || "Buyer",
          email: order.buyerAccount?.email || "",
          phone: order.phone || order.buyerAccount?.phone || "",
          city: order.deliveryCity || order.buyerAccount?.city || "",
          address: order.address || order.buyerAccount?.address || "",
        },
        sellers: Array.from(sellerMap.values()),
        esc,
        buyerWillingStatus: esc.buyerWillingStatus || "pending",
      };
    });

  const unfulfilledRfqCases = rfqs
    .filter((rfq) => {
      if (rfq.status === "cancelled" || rfq.missedSla) return true;
      const quotes = Array.isArray(rfq.quotes) ? rfq.quotes : [];
      if (rfq.status === "open" && quotes.length === 0) {
        return getSlaStatus(rfq.createdAt, rfq.quoteDeadlineAt).expired;
      }
      return false;
    })
    .map((rfq) => {
      const key = `rfq:${rfq.id}`;
      const esc = escalations[key] || {};
      const buyerAccount = rfq.buyerUserId ? users.find((u) => u.id === rfq.buyerUserId) : null;
      const targetSupplier = rfq.supplierId ? getSupplierById(rfq.supplierId) : null;
      const targetSeller =
        users.find(
          (u) =>
            (rfq.sellerUserId && u.id === rfq.sellerUserId) ||
            (targetSupplier?.ownerUserId && u.id === targetSupplier.ownerUserId) ||
            (rfq.supplierId && u.supplierId === rfq.supplierId)
        ) || null;
      const sellers =
        targetSeller || targetSupplier
          ? [
              {
                supplierId: rfq.supplierId || targetSeller?.supplierId || null,
                name: targetSeller?.companyName || targetSupplier?.name || "Assigned Seller",
                email: targetSeller?.email || targetSupplier?.email || "",
                phone: targetSeller?.phone || targetSupplier?.phone || "",
                city: targetSeller?.city || targetSupplier?.city || "",
                address: targetSeller?.address || targetSupplier?.address || "",
              },
            ]
          : [
              {
                supplierId: null,
                name: "Marketplace Sellers (No seller quoted in 48h)",
                email: "",
                phone: "",
                city: rfq.city || "Pakistan",
                address: "",
              },
            ];
      return {
        key,
        sourceType: "rfq",
        sourceId: rfq.id,
        reference: `QUOTE-${rfq.id.slice(0, 6).toUpperCase()}`,
        title: `${rfq.product || "Quotation Request"} (Qty: ${rfq.quantity})`,
        productTitle: rfq.product || "Quotation Request",
        productId: rfq.productId || null,
        category: rfq.category || "",
        quantity: rfq.quantity || "1",
        amountLabel: rfq.targetPrice ? `Target ${formatRs(Number(rfq.targetPrice))}/unit` : `Qty ${rfq.quantity}`,
        createdAt: rfq.createdAt,
        deadlineAt: rfq.quoteDeadlineAt,
        reason: rfq.autoCancelReason || "No seller submitted a quote within 48h max.",
        buyer: {
          userId: rfq.buyerUserId || buyerAccount?.id || null,
          name: buyerAccount?.fullName || rfq.buyerName || "Buyer",
          email: rfq.buyerEmail || buyerAccount?.email || "",
          phone: rfq.phone || buyerAccount?.phone || "",
          city: rfq.city || buyerAccount?.city || "",
          address: buyerAccount?.address || "",
        },
        sellers,
        esc,
        buyerWillingStatus: esc.buyerWillingStatus || "pending",
      };
    });

  const allUnfulfilledCases = [...unfulfilledOrderCases, ...unfulfilledRfqCases].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const filteredUnfulfilledCases = allUnfulfilledCases.filter((item) => {
    if (unfulfilledTypeFilter !== "all" && item.sourceType !== unfulfilledTypeFilter) return false;
    const query = unfulfilledSearch.trim().toLowerCase();
    if (query) {
      const sellerText = item.sellers.map((s) => `${s.name} ${s.email} ${s.phone} ${s.city}`).join(" ");
      const haystack = `${item.reference} ${item.title} ${item.reason} ${item.buyer.name} ${item.buyer.email} ${item.buyer.phone} ${item.buyer.city} ${sellerText}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const willingCases = allUnfulfilledCases.filter((item) => {
    if (willingFilter === "all") return true;
    return item.buyerWillingStatus === willingFilter;
  });
  const confirmedWillingCount = allUnfulfilledCases.filter((i) => i.buyerWillingStatus === "willing").length;

  function openContactModal(item, targetRole) {
    const primarySeller = item.sellers[0] || {};
    setContactModal({
      item,
      targetRole,
      channel: "in_app",
      message:
        targetRole === "seller"
          ? `Assalam-o-Alaikum ${primarySeller.name || "Seller"}, regarding ${item.reference} (${item.productTitle}), why was this quote/order not fulfilled within the 48-hour max window?`
          : `Assalam-o-Alaikum ${item.buyer.name}, regarding ${item.reference} (${item.productTitle}), the previous seller did not fulfill within 48h. Are you still willing to purchase this product so we can arrange another verified seller?`,
      sellerReason: item.esc.sellerReason || "",
      buyerWillingStatus: item.buyerWillingStatus || "pending",
      buyerNote: item.esc.buyerNote || "",
    });
  }

  function submitContactFollowUp(event) {
    event.preventDefault();
    if (!contactModal) return;
    const { item, targetRole, channel, message, sellerReason, buyerWillingStatus, buyerNote } = contactModal;
    const primarySeller = item.sellers[0] || {};
    logEscalationContact({
      key: item.key,
      targetRole,
      channel,
      message,
      buyerUserId: item.buyer.userId,
      supplierId: primarySeller.supplierId,
      ...(targetRole === "seller" ? { sellerReason } : { buyerWillingStatus, buyerNote }),
    });
    setContactModal(null);
  }

  const statCards = [
    { id: "views", label: "Product Views", value: totalViews, icon: Eye },
    { id: "users", label: "Users", value: users.length, icon: Users },
    { id: "orders", label: "Orders", value: orders.length, icon: Package },
    { id: "unfulfilled", label: "Unfulfilled (48h)", value: allUnfulfilledCases.length, icon: AlertTriangle },
    { id: "willing", label: "Willing Buyers", value: confirmedWillingCount, icon: CheckCircle2 },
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
              <Icon className={`size-4 ${id === "unfulfilled" ? "text-destructive" : "text-primary"}`} />
            </div>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums">{value}</p>
          </div>
        ))}
      </section>

      <div ref={detailsRef} className="flex flex-wrap gap-2">
        {[
          { id: "top100", label: "Top 100 Reports & Buyers" },
          { id: "unfulfilled", label: `Unfulfilled Quotes & Orders (${allUnfulfilledCases.length})` },
          { id: "willing", label: `Willing Buyers (${confirmedWillingCount})` },
          { id: "catalog", label: `All Products & Services (${allProducts.length})` },
          { id: "views", label: `All Views & Viewers (${totalViews})` },
          { id: "users", label: `Users (${users.length})` },
          { id: "orders", label: `Orders (${orders.length})` },
          { id: "messages", label: `Messages (${messages.length})` },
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
            <header className="flex items-center justify-between gap-2 border-b px-5 py-3">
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
            <header className="flex items-center justify-between gap-2 border-b px-5 py-3">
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
            <header className="flex items-center justify-between gap-2 border-b px-5 py-3">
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
                          <span className="w-7 shrink-0 font-display text-xs font-bold text-muted-foreground tabular-nums">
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
                  const isConfirmingDelete = confirmDeleteProductId === product.id;
                  return (
                    <div
                      key={product.id}
                      className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-muted/50"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedProductId(product.id)}
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                      >
                        <img
                          src={product.image}
                          alt={product.title}
                          width="56"
                          height="56"
                          className="size-14 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 space-y-1">
                          <p className="truncate font-semibold">{product.title}</p>
                          <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                            <span>{supplier?.name ?? product.supplierId}</span>
                            {supplier?.verified && <BadgeCheck className="size-3.5 text-verified" />}
                            <span>· {supplier?.city ?? ""}</span>
                            <span>· {category?.name ?? product.category}</span>
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {range.min === range.max ? formatRs(range.min) : `${formatRs(range.min)} – ${formatRs(range.max)}`} / {product.unit} · MOQ {product.moq} · Lead {product.leadTimeDays}d
                          </p>
                        </div>
                      </button>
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
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openEditProduct(product)}
                        >
                          <Pencil className="size-3.5" /> Edit
                        </Button>
                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              onClick={() => {
                                adminDeleteProduct(product.id);
                                setConfirmDeleteProductId(null);
                              }}
                            >
                              Confirm
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setConfirmDeleteProductId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="text-destructive"
                            onClick={() => setConfirmDeleteProductId(product.id)}
                          >
                            <Trash2 className="size-3.5" /> Delete
                          </Button>
                        )}
                      </div>
                    </div>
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
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-3 text-left transition-colors hover:bg-muted/50"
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
                  <div key={log.id} className="space-y-1 px-5 py-3 text-sm">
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
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 shadow-card">
            <Input
              value={userSearch}
              onChange={(event) => setUserSearch(event.target.value)}
              placeholder="Search accounts by name, company, email, phone or city…"
              className="max-w-md"
            />
            <div className="flex flex-wrap gap-2">
              {[
                { value: "", label: `All (${users.length})` },
                { value: "buyer", label: `Buyers (${users.filter((u) => (u.role || "buyer") === "buyer").length})` },
                { value: "seller", label: `Sellers (${users.filter((u) => u.role === "seller").length})` },
                {
                  value: "pending_verification",
                  label: `Pending Verification (${users.filter((u) => u.role === "seller" && (u.verificationStatus || "pending") === "pending").length})`,
                },
                { value: "superadmin", label: `Superadmins (${users.filter((u) => u.role === "superadmin").length})` },
              ].map((opt) => (
                <Button
                  key={opt.value || "all"}
                  type="button"
                  size="sm"
                  variant={userRoleFilter === opt.value ? "cta" : "outline"}
                  onClick={() => setUserRoleFilter(opt.value)}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border bg-card shadow-card">
            {filteredUsers.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">No accounts match your search or filter.</p>
            ) : (
              <div className="divide-y">
                {filteredUsers.map((account) => {
                  const role = account.role || "buyer";
                  const isEditing = editingEmail === account.email;
                  const isConfirmingDelete = confirmDeleteUserId === account.id;
                  const canDelete =
                    account.id !== user.id && account.email?.trim().toLowerCase() !== "naveedahmed.rana@gmail.com";
                  const buyerOrdersCount = orders.filter((o) => o.userId === account.id).length;
                  const sellerOrdersCount = enrichedOrders.filter((o) =>
                    o.items.some(
                      (item) =>
                        item.sellerAccount?.id === account.id ||
                        (account.supplierId && item.supplierId === account.supplierId)
                    )
                  ).length;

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
                            {role === "seller" && (
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  account.verificationStatus === "approved"
                                    ? "bg-primary text-primary-foreground"
                                    : account.verificationStatus === "rejected"
                                      ? "bg-cta-soft text-destructive"
                                      : "bg-cta-soft text-cta"
                                }`}
                              >
                                {account.verificationStatus === "approved"
                                  ? "Verified Seller"
                                  : account.verificationStatus === "rejected"
                                    ? "Rejected"
                                    : "Pending Verification"}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {account.email} {account.phone ? `· ${account.phone}` : ""}
                            {account.city ? ` · ${account.city}` : ""}
                            {account.tehsil ? ` · Tehsil ${account.tehsil}` : ""}
                            {account.district ? ` · District ${account.district}` : ""}
                          </p>
                          {account.address && (
                            <p className="text-xs text-muted-foreground">Address: {account.address}</p>
                          )}
                          {(account.idCardDoc || account.visitingCardDoc || role === "seller") && (
                            <div className="mt-2 flex flex-wrap items-center gap-2">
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
                              {role === "seller" && account.verificationStatus !== "approved" && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="default"
                                  onClick={() => updateSellerVerification(account.id, "approved", "CNIC & Visiting Card verified by Superadmin.")}
                                >
                                  <BadgeCheck className="size-3.5" /> Approve Verification
                                </Button>
                              )}
                              {role === "seller" && account.verificationStatus !== "rejected" && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="text-destructive"
                                  onClick={() => updateSellerVerification(account.id, "rejected", "Please re-upload clear CNIC & Visiting Card.")}
                                >
                                  Reject Verification
                                </Button>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setAccountOrdersUserId(account.id)}
                          >
                            <Package className="size-3.5" /> Orders ({role === "seller" ? `${sellerOrdersCount} sold / ${buyerOrdersCount} bought` : buyerOrdersCount})
                          </Button>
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
                          {canDelete && (
                            isConfirmingDelete ? (
                              <div className="flex items-center gap-1">
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => {
                                    deleteUserAccount(account.id);
                                    setConfirmDeleteUserId(null);
                                  }}
                                >
                                  Confirm delete
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setConfirmDeleteUserId(null)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="text-destructive"
                                onClick={() => setConfirmDeleteUserId(account.id)}
                              >
                                <Trash2 className="size-3.5" /> Delete
                              </Button>
                            )
                          )}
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
            )}
          </div>
        </section>
      )}

      {tab === "orders" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 shadow-card">
            <Input
              value={orderSearch}
              onChange={(event) => setOrderSearch(event.target.value)}
              placeholder="Search by Order #, buyer name/email/phone, seller or product…"
              className="max-w-md"
            />
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "all", label: `All Orders (${enrichedOrders.length})` },
                { id: "buyer", label: "Buyer Account Orders" },
                { id: "seller", label: "Seller Account Orders" },
              ].map((opt) => (
                <Button
                  key={opt.id}
                  type="button"
                  size="sm"
                  variant={orderRoleFilter === opt.id ? "cta" : "outline"}
                  onClick={() => setOrderRoleFilter(opt.id)}
                >
                  {opt.label}
                </Button>
              ))}
              <div className="w-32">
                <Select
                  value={orderStatusFilter}
                  onValueChange={setOrderStatusFilter}
                  placeholder="All statuses"
                  options={orderStatusFilterOptions}
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card shadow-card">
            {filteredOrders.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                {orders.length === 0 ? "No orders placed yet." : "No orders match the selected filters."}
              </p>
            ) : (
              <div className="divide-y">
                {filteredOrders.map((order) => (
                  <div key={order.id} className="space-y-3 px-5 py-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold">
                            {order.orderNumber} · {order.name}
                          </p>
                          <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold uppercase text-primary">
                            Buyer ({order.buyerRole})
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(order.createdAt).toLocaleString("en-GB", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {(order.email || order.buyerAccount?.email) ? `Account: ${order.email || order.buyerAccount.email} · ` : ""}
                          {order.phone ? `Phone: ${order.phone} · ` : ""}
                          {[order.deliveryCity, order.tehsil, order.district].filter(Boolean).join(", ")}
                          {order.address ? ` · ${order.address}` : ""}
                          {order.shippingLabel
                            ? ` · Shipping: ${order.shippingLabel} (${Number(order.shippingFee) === 0 ? "Rs 0" : formatRs(order.shippingFee)})`
                            : ""}
                          {` · Payment: ${payments.find((m) => m.id === order.paymentMethod)?.label ?? order.paymentMethod}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-display text-base font-bold text-foreground">
                          {formatRs(order.total)}
                        </span>
                        <div className="w-32">
                          <Select
                            value={order.status}
                            onValueChange={(status) => updateOrderStatus(order.id, status)}
                            placeholder="Status"
                            options={statusOptions}
                          />
                        </div>
                      </div>
                    </div>
                    {order.items?.length > 0 && (
                      <ul className="divide-y rounded-lg border bg-muted text-xs">
                        {order.items.map((item) => (
                          <li key={item.productId} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5">
                            <div className="min-w-0 flex-1">
                              <Link to={`/product/${item.productId}`} className="block truncate font-medium text-foreground hover:text-primary hover:underline">
                                {item.title}
                              </Link>
                              <p className="text-[11px] text-muted-foreground">
                                Seller: <strong className="text-foreground">{item.sellerAccount?.companyName || item.supplier?.name || item.supplierId || "Store Supplier"}</strong>
                                {item.sellerAccount
                                  ? ` (Seller Account · ${item.sellerAccount.email}${item.sellerAccount.phone ? ` · ${item.sellerAccount.phone}` : ""})`
                                  : item.supplier?.city
                                    ? ` (${item.supplier.city})`
                                    : ""}
                              </p>
                            </div>
                            <span className="shrink-0 font-semibold text-foreground tabular-nums">
                              {item.quantity} {item.unit}s × {formatRs(item.unitPrice)} = {formatRs(item.lineTotal)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {tab === "unfulfilled" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 shadow-card">
            <Input
              value={unfulfilledSearch}
              onChange={(event) => setUnfulfilledSearch(event.target.value)}
              placeholder="Search unfulfilled order/quote, seller, buyer, city or phone…"
              className="max-w-md"
            />
            <div className="flex flex-wrap gap-2">
              {[
                { id: "all", label: `All Unfulfilled (${allUnfulfilledCases.length})` },
                { id: "order", label: `Orders (${unfulfilledOrderCases.length})` },
                { id: "rfq", label: `Quote Requests (${unfulfilledRfqCases.length})` },
              ].map((opt) => (
                <Button
                  key={opt.id}
                  type="button"
                  size="sm"
                  variant={unfulfilledTypeFilter === opt.id ? "cta" : "outline"}
                  onClick={() => setUnfulfilledTypeFilter(opt.id)}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </div>

          {filteredUnfulfilledCases.length === 0 ? (
            <div className="rounded-xl border bg-card p-8 text-center shadow-card">
              <CheckCircle2 className="mx-auto size-10 text-primary" />
              <p className="mt-2 font-semibold">No unfulfilled orders or expired quotes</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Orders or quote requests cancelled or missed past the 48-hour max window appear here with full seller & buyer details.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredUnfulfilledCases.map((item) => {
                const logs = Array.isArray(item.esc.contactLogs) ? item.esc.contactLogs : [];
                return (
                  <article key={item.key} className="space-y-4 rounded-xl border bg-card p-5 shadow-card">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold">{item.reference}</span>
                          <span className="rounded-full bg-cta-soft px-2.5 py-0.5 text-xs font-semibold uppercase text-destructive">
                            {item.sourceType === "order" ? "Unfulfilled Order" : "Unquoted / Cancelled Quote"}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              item.buyerWillingStatus === "willing"
                                ? "bg-primary-soft text-primary"
                                : item.buyerWillingStatus === "not_willing"
                                  ? "bg-muted text-muted-foreground"
                                  : "bg-cta-soft text-cta"
                            }`}
                          >
                            {item.buyerWillingStatus === "willing"
                              ? "Buyer Still Willing"
                              : item.buyerWillingStatus === "not_willing"
                                ? "Buyer Not Interested"
                                : "Buyer Follow-Up Pending"}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-foreground">{item.title}</p>
                        <p className="text-xs text-destructive">{item.reason}</p>
                        <p className="text-xs text-muted-foreground">
                          Created:{" "}
                          {new Date(item.createdAt).toLocaleString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          {item.deadlineAt
                            ? ` · 48h Deadline: ${new Date(item.deadlineAt).toLocaleString("en-GB", {
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}`
                            : ""}
                        </p>
                      </div>
                      <span className="font-display text-lg font-bold text-foreground">{item.amountLabel}</span>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2 rounded-lg border bg-muted p-4 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold text-foreground">Seller Details (Did Not Fulfill / Quote)</p>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openContactModal(item, "seller")}
                          >
                            <MessageSquare className="size-3.5" /> Contact Seller
                          </Button>
                        </div>
                        {item.sellers.map((s, idx) => (
                          <div key={`${s.supplierId || s.name}-${idx}`} className="space-y-1">
                            <p className="font-semibold text-foreground">{s.name}</p>
                            <p className="text-muted-foreground">
                              {s.email || "No email"} {s.city ? `· ${s.city}` : ""}
                            </p>
                            {s.address && <p className="text-muted-foreground">Address: {s.address}</p>}
                            <div className="flex flex-wrap gap-2 pt-1">
                              {s.phone && (
                                <a
                                  href={`tel:${s.phone}`}
                                  className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-1 font-semibold text-primary hover:underline"
                                >
                                  <Phone className="size-3" /> {s.phone}
                                </a>
                              )}
                              {s.email && (
                                <a
                                  href={`mailto:${s.email}?subject=${encodeURIComponent(`Follow-up: Why ${item.reference} was not fulfilled`)}`}
                                  className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-1 font-semibold text-foreground hover:text-primary"
                                >
                                  <Mail className="size-3" /> Email Seller
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                        {item.esc.sellerReason && (
                          <p className="rounded-md bg-card p-2 text-foreground">
                            <strong>Seller Reason:</strong> {item.esc.sellerReason}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2 rounded-lg border bg-muted p-4 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold text-foreground">Buyer Details (Check Willingness)</p>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline-primary"
                            onClick={() => openContactModal(item, "buyer")}
                          >
                            <MessageSquare className="size-3.5" /> Contact Buyer
                          </Button>
                        </div>
                        <p className="font-semibold text-foreground">{item.buyer.name}</p>
                        <p className="text-muted-foreground">
                          {item.buyer.email || "No email"} {item.buyer.city ? `· ${item.buyer.city}` : ""}
                        </p>
                        {item.buyer.address && <p className="text-muted-foreground">Address: {item.buyer.address}</p>}
                        <div className="flex flex-wrap gap-2 pt-1">
                          {item.buyer.phone && (
                            <a
                              href={`tel:${item.buyer.phone}`}
                              className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-1 font-semibold text-primary hover:underline"
                            >
                              <Phone className="size-3" /> {item.buyer.phone}
                            </a>
                          )}
                          {item.buyer.email && (
                            <a
                              href={`mailto:${item.buyer.email}?subject=${encodeURIComponent(`Regarding your ${item.reference} on store.pk`)}`}
                              className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-1 font-semibold text-foreground hover:text-primary"
                            >
                              <Mail className="size-3" /> Email Buyer
                            </a>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2 pt-2">
                          <Button
                            type="button"
                            size="sm"
                            variant={item.buyerWillingStatus === "willing" ? "default" : "outline"}
                            onClick={() => {
                              updateEscalation(item.key, { buyerWillingStatus: "willing" });
                              notify("Marked Buyer Still Willing", "Moved to the Willing Buyers section.");
                            }}
                          >
                            <CheckCircle2 className="size-3.5" /> Buyer Still Willing
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={item.buyerWillingStatus === "not_willing" ? "destructive" : "outline"}
                            onClick={() => {
                              updateEscalation(item.key, { buyerWillingStatus: "not_willing" });
                              notify("Marked Not Interested", "Buyer follow-up updated.");
                            }}
                          >
                            Not Interested
                          </Button>
                        </div>
                        {item.esc.buyerNote && (
                          <p className="rounded-md bg-card p-2 text-foreground">
                            <strong>Buyer Follow-Up Note:</strong> {item.esc.buyerNote}
                          </p>
                        )}
                      </div>
                    </div>

                    {logs.length > 0 && (
                      <div className="space-y-1 rounded-lg border bg-card p-3 text-xs">
                        <p className="font-semibold text-foreground">Superadmin Contact History ({logs.length})</p>
                        <div className="divide-y">
                          {logs.map((log) => (
                            <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                              <span>
                                <strong className="uppercase">{log.targetRole}</strong> ({log.channel}): {log.message}
                              </span>
                              <span className="text-muted-foreground">
                                {new Date(log.createdAt).toLocaleString("en-GB", {
                                  day: "numeric",
                                  month: "short",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {tab === "willing" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 shadow-card">
            <div>
              <h2 className="text-lg font-bold">Willing Buyers (Follow-Up & Reassign Section)</h2>
              <p className="text-xs text-muted-foreground">
                Track buyers whose orders or quotes were cancelled/unfulfilled by a seller, and who are still willing to buy the product.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: "willing", label: `Still Willing (${confirmedWillingCount})` },
                {
                  id: "pending",
                  label: `Needs Willingness Check (${allUnfulfilledCases.filter((i) => i.buyerWillingStatus === "pending").length})`,
                },
                { id: "all", label: `All (${allUnfulfilledCases.length})` },
              ].map((opt) => (
                <Button
                  key={opt.id}
                  type="button"
                  size="sm"
                  variant={willingFilter === opt.id ? "cta" : "outline"}
                  onClick={() => setWillingFilter(opt.id)}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </div>

          {willingCases.length === 0 ? (
            <div className="rounded-xl border bg-card p-8 text-center shadow-card">
              <Users className="mx-auto size-10 text-muted-foreground" />
              <p className="mt-2 font-semibold">No buyers in this willingness filter</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Contact buyers from Unfulfilled Quotes & Orders and mark them "Buyer Still Willing" to manage and re-open their demand here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {willingCases.map((item) => {
                const primarySeller = item.sellers[0] || {};
                return (
                  <article key={`willing-${item.key}`} className="space-y-3 rounded-xl border bg-card p-5 shadow-card">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold">{item.buyer.name}</span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              item.buyerWillingStatus === "willing"
                                ? "bg-primary-soft text-primary"
                                : item.buyerWillingStatus === "not_willing"
                                  ? "bg-muted text-muted-foreground"
                                  : "bg-cta-soft text-cta"
                            }`}
                          >
                            {item.buyerWillingStatus === "willing"
                              ? "Buyer Still Willing"
                              : item.buyerWillingStatus === "not_willing"
                                ? "Not Interested"
                                : "Needs Check"}
                          </span>
                          {item.esc.reopenedRfqId && (
                            <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
                              Re-opened for 48h Quotes
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-foreground">
                          Wants: {item.productTitle} (Qty: {item.quantity}) · {item.amountLabel}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Buyer Contact: {item.buyer.phone || "No phone"}
                          {item.buyer.email ? ` · ${item.buyer.email}` : ""}
                          {item.buyer.city ? ` · ${item.buyer.city}` : ""}
                          {item.buyer.address ? ` · ${item.buyer.address}` : ""}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Previous Seller ({item.reference}): <strong className="text-foreground">{primarySeller.name}</strong>
                          {primarySeller.phone ? ` · ${primarySeller.phone}` : ""}
                          {item.esc.sellerReason ? ` · Reason: "${item.esc.sellerReason}"` : ""}
                        </p>
                        {item.esc.buyerNote && (
                          <p className="text-xs text-foreground">Buyer Note: {item.esc.buyerNote}</p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {item.buyer.phone && (
                          <Button asChild size="sm" variant="outline">
                            <a href={`tel:${item.buyer.phone}`}>
                              <Phone className="size-3.5" /> Call Buyer
                            </a>
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline-primary"
                          onClick={() => openContactModal(item, "buyer")}
                        >
                          <MessageSquare className="size-3.5" /> Follow Up
                        </Button>
                        {!item.esc.reopenedRfqId && (
                          <Button
                            type="button"
                            size="sm"
                            variant="cta"
                            onClick={() =>
                              reopenWillingBuyerRfq({
                                key: item.key,
                                product: item.productTitle,
                                productId: item.productId,
                                category: item.category,
                                quantity: item.quantity,
                                city: item.buyer.city || "Pakistan",
                                phone: item.buyer.phone || "",
                                buyerUserId: item.buyer.userId,
                                buyerName: item.buyer.name,
                                buyerEmail: item.buyer.email,
                                details: `Re-opened by Superadmin from ${item.reference}. Buyer still willing.`,
                              })
                            }
                          >
                            <RefreshCw className="size-3.5" /> Re-open 48h Quote for All Sellers
                          </Button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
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
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{rfq.product || rfq.productName || "Quotation Request"}</p>
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold uppercase">
                      {rfq.missedSla && rfq.status === "cancelled" ? "Cancelled (48h Missed)" : rfq.status || "open"}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {rfq.quantity ? `Qty: ${rfq.quantity}` : ""} {rfq.city ? `· ${rfq.city}` : ""} {rfq.phone ? `· ${rfq.phone}` : ""}
                    {Array.isArray(rfq.quotes) ? ` · ${rfq.quotes.length} seller quote(s)` : ""}
                  </p>
                  {rfq.details && <p className="text-sm">{rfq.details}</p>}
                  {rfq.attachment && (
                    <button
                      type="button"
                      onClick={() => setPreviewDoc({ title: `${rfq.product || "RFQ"} — Buyer Attachment`, doc: rfq.attachment })}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border bg-muted px-3 py-1 text-xs font-medium text-primary hover:border-primary"
                    >
                      <FileText className="size-3.5" /> Attachment: {rfq.attachment.name}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "messages" && (() => {
        const threadMap = new Map();
        for (const msg of messages) {
          const key = `${msg.userId}::${msg.supplierId}`;
          const buyerAcc = users.find((u) => u.id === msg.userId);
          const sup = getSupplierById(msg.supplierId);
          const existing = threadMap.get(key);
          if (!existing) {
            threadMap.set(key, {
              key,
              userId: msg.userId,
              supplierId: msg.supplierId,
              buyerName: buyerAcc?.companyName || buyerAcc?.fullName || buyerAcc?.email || "Buyer",
              buyerEmail: buyerAcc?.email || "",
              supplierName: sup?.name || msg.supplierId,
              messages: [msg],
              lastMessage: msg,
            });
          } else {
            existing.messages.push(msg);
            existing.lastMessage = msg;
          }
        }
        const threads = Array.from(threadMap.values()).sort(
          (a, b) => new Date(b.lastMessage.createdAt).getTime() - new Date(a.lastMessage.createdAt).getTime()
        );
        const current = threads.find((t) => t.key === adminThreadKey) || threads[0] || null;

        function handleAdminReply(event) {
          event.preventDefault();
          if (!current || !adminReplyDraft.trim()) return;
          const result = sendMessage({
            supplierId: current.supplierId,
            userId: current.userId,
            sender: "seller",
            body: adminReplyDraft,
          });
          if (!result.ok) {
            notify("Couldn't send reply", result.error);
            return;
          }
          setAdminReplyDraft("");
          notify("Reply sent", `Sent to ${current.buyerName} as ${current.supplierName}.`);
        }

        return (
          <section className="space-y-4">
            {threads.length === 0 ? (
              <div className="rounded-2xl border bg-card p-8 text-center shadow-card">
                <MessageSquare className="mx-auto size-10 text-muted-foreground" />
                <p className="mt-2 font-semibold">No buyer messages yet</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  When buyers click &quot;Chat Now&quot; on any product page, conversations appear here and in the seller&apos;s inbox.
                </p>
              </div>
            ) : (
              <div className="grid min-h-[520px] overflow-hidden rounded-2xl border bg-card shadow-card md:grid-cols-[280px_1fr]">
                <aside className="border-b md:border-b-0 md:border-r">
                  {threads.map((thread) => (
                    <button
                      key={thread.key}
                      type="button"
                      onClick={() => setAdminThreadKey(thread.key)}
                      className={`flex w-full cursor-pointer items-center gap-3 border-b px-4 py-3 text-left ${
                        current?.key === thread.key ? "bg-primary-soft" : "hover:bg-muted"
                      }`}
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-deep font-display font-bold text-primary-foreground">
                        {thread.buyerName.charAt(0).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{thread.buyerName}</span>
                        <span className="block truncate text-[11px] font-medium text-primary">
                          To: {thread.supplierName}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">{thread.lastMessage.body}</span>
                      </span>
                    </button>
                  ))}
                </aside>
                <div className="flex flex-col">
                  {current && (
                    <header className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3">
                      <div>
                        <p className="font-semibold">
                          {current.buyerName} → <span className="text-primary">{current.supplierName}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">{current.buyerEmail}</p>
                      </div>
                      <span className="text-xs text-muted-foreground">{current.messages.length} message(s)</span>
                    </header>
                  )}
                  <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
                    {current?.messages.map((msg) => {
                      const fromSeller = msg.sender === "seller" || msg.sender === "superadmin";
                      const prod = msg.productId ? allProducts.find((p) => p.id === msg.productId) : null;
                      return (
                        <div
                          key={msg.id}
                          className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                            fromSeller ? "self-end bg-primary text-primary-foreground" : "self-start bg-muted"
                          }`}
                        >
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
                  {current && (
                    <form onSubmit={handleAdminReply} className="flex items-end gap-2 border-t p-3">
                      <Textarea
                        rows={2}
                        value={adminReplyDraft}
                        maxLength={2000}
                        onChange={(e) => setAdminReplyDraft(e.target.value)}
                        placeholder={`Reply to ${current.buyerName} on behalf of ${current.supplierName}…`}
                        className="resize-none"
                      />
                      <Button type="submit" size="icon" aria-label="Send reply" disabled={!adminReplyDraft.trim()}>
                        <Send />
                      </Button>
                    </form>
                  )}
                </div>
              </div>
            )}
          </section>
        );
      })()}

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
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      to={`/product/${selectedItem.product.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      Open product page <ExternalLink className="size-3" />
                    </Link>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const target = selectedItem.product;
                        setSelectedProductId(null);
                        openEditProduct(target);
                      }}
                    >
                      <Pencil className="size-3.5" /> Edit product
                    </Button>
                    {confirmDeleteProductId === selectedItem.product.id ? (
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => {
                            adminDeleteProduct(selectedItem.product.id);
                            setConfirmDeleteProductId(null);
                            setSelectedProductId(null);
                          }}
                        >
                          Confirm delete
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setConfirmDeleteProductId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-destructive"
                        onClick={() => setConfirmDeleteProductId(selectedItem.product.id)}
                      >
                        <Trash2 className="size-3.5" /> Delete product
                      </Button>
                    )}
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">Description & Pricing Tiers</p>
                {selectedItem.product.seoScore != null && (
                  <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">
                    SEO Score: {selectedItem.product.seoScore}/100
                  </span>
                )}
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">{selectedItem.product.description}</p>
              {selectedItem.product.regularPrice && selectedItem.product.salePrice && (
                <p className="text-xs text-muted-foreground">
                  Regular Price: <del>{formatRs(selectedItem.product.regularPrice)}</del> · Sale Price:{" "}
                  <strong className="text-foreground">{formatRs(selectedItem.product.salePrice)}</strong>
                </p>
              )}
              <div className="grid grid-cols-3 gap-2">
                {selectedItem.product.tiers.map((tier) => (
                  <div key={tier.minQty} className="rounded-lg border bg-card p-2.5 text-xs">
                    <p className="font-display font-bold">{formatRs(tier.price)}</p>
                    <p className="text-muted-foreground">≥ {tier.minQty} {selectedItem.product.unit}s</p>
                  </div>
                ))}
              </div>
              {selectedItem.product.images?.length > 1 && (
                <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
                  {selectedItem.product.images.map((src, idx) => (
                    <img
                      key={`${src.slice(0, 24)}-${idx}`}
                      src={src}
                      alt={`${selectedItem.product.title} ${idx + 1}`}
                      className="aspect-square w-full rounded-lg border object-cover"
                    />
                  ))}
                </div>
              )}
              {selectedItem.product.seo && (
                <div className="rounded-lg border bg-muted p-3 text-xs space-y-1">
                  <p className="font-semibold text-foreground">SEO Details</p>
                  <p><span className="text-muted-foreground">Keyword:</span> {selectedItem.product.seo.keyword}</p>
                  <p><span className="text-muted-foreground">Meta Title:</span> {selectedItem.product.seo.title}</p>
                  <p><span className="text-muted-foreground">Meta Description:</span> {selectedItem.product.seo.description}</p>
                  {selectedItem.product.seo.tags?.length > 0 && (
                    <p><span className="text-muted-foreground">Tags:</span> {selectedItem.product.seo.tags.join(", ")}</p>
                  )}
                </div>
              )}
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
                    <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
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
                    <div key={ord.orderId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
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
                    className="mt-2 inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    Download document
                  </a>
                )}
              </div>
            )}
          </div>
        )}
      </Dialog>

      <Dialog
        open={Boolean(editingProductForm)}
        onClose={() => {
          setEditingProductForm(null);
          setEditProductError("");
        }}
        className="max-w-2xl max-h-[92vh] overflow-y-auto"
      >
        {editingProductForm && (
          <form onSubmit={submitEditProduct} className="space-y-4">
            <DialogHeader>
              <DialogTitle className="pr-8">Edit Store Product</DialogTitle>
              <DialogDescription>Update product details, pricing, images, and SEO metadata.</DialogDescription>
            </DialogHeader>

            {editProductError && (
              <div className="rounded-lg border border-destructive/50 bg-muted p-3 text-sm text-destructive">
                {editProductError}
              </div>
            )}

            <Field label="Product title *">
              <Input
                value={editingProductForm.title}
                onChange={(e) => setEditingProductForm((p) => ({ ...p, title: e.target.value }))}
                required
              />
            </Field>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Category *">
                <select
                  value={editingProductForm.category}
                  onChange={(e) => setEditingProductForm((p) => ({ ...p, category: e.target.value }))}
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:border-primary"
                  required
                >
                  <option value="">Select category</option>
                  {categories.map((cat) => (
                    <option key={cat.slug} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Unit *">
                <Input
                  value={editingProductForm.unit}
                  onChange={(e) => setEditingProductForm((p) => ({ ...p, unit: e.target.value }))}
                  required
                />
              </Field>
            </div>

            <div className="grid gap-3 md:grid-cols-4">
              <Field label="Regular price (PKR) *">
                <Input
                  type="number"
                  min="1"
                  value={editingProductForm.regularPrice}
                  onChange={(e) => setEditingProductForm((p) => ({ ...p, regularPrice: e.target.value }))}
                  required
                />
              </Field>
              <Field label="Sale price (PKR) *">
                <Input
                  type="number"
                  min="1"
                  value={editingProductForm.salePrice}
                  onChange={(e) => setEditingProductForm((p) => ({ ...p, salePrice: e.target.value }))}
                  required
                />
              </Field>
              <Field label="MOQ *">
                <Input
                  type="number"
                  min="1"
                  value={editingProductForm.moq}
                  onChange={(e) => setEditingProductForm((p) => ({ ...p, moq: e.target.value }))}
                  required
                />
              </Field>
              <Field label="Lead time (days)">
                <Input
                  type="number"
                  min="1"
                  value={editingProductForm.leadTimeDays}
                  onChange={(e) => setEditingProductForm((p) => ({ ...p, leadTimeDays: e.target.value }))}
                />
              </Field>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-medium">
                <span>Product Images ({editingProductForm.images.length} / 8)</span>
              </div>
              {editingProductForm.images.length < 8 && (
                <label
                  htmlFor="admin-edit-photos"
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-input bg-muted p-3 text-sm hover:border-primary"
                >
                  <ImagePlus className="size-5 text-primary" />
                  <span className="text-xs text-muted-foreground">Click to add photos (max 8)</span>
                  <input
                    id="admin-edit-photos"
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={handleEditProductImages}
                  />
                </label>
              )}
              {editingProductForm.images.length > 0 && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {editingProductForm.images.map((src, idx) => (
                    <div key={`${src.slice(0, 24)}-${idx}`} className="relative overflow-hidden rounded-lg border bg-muted">
                      <img src={src} alt={`Product ${idx + 1}`} className="aspect-square size-full object-cover" />
                      {editingProductForm.images.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingProductForm((p) => ({
                              ...p,
                              images: p.images.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label="Remove photo"
                          className="absolute right-1 top-1 flex size-5 cursor-pointer items-center justify-center rounded-full bg-card text-foreground shadow hover:text-destructive"
                        >
                          <X className="size-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Field label="Description">
              <Textarea
                rows={3}
                value={editingProductForm.description}
                onChange={(e) => setEditingProductForm((p) => ({ ...p, description: e.target.value }))}
              />
            </Field>

            <div className="space-y-3 rounded-xl border bg-muted p-3">
              <p className="text-xs font-semibold">SEO Fields (optional)</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Focus keyword">
                  <Input
                    value={editingProductForm.seoKeyword}
                    onChange={(e) => setEditingProductForm((p) => ({ ...p, seoKeyword: e.target.value }))}
                  />
                </Field>
                <Field label="Tags (comma-separated)">
                  <Input
                    value={editingProductForm.seoTags}
                    onChange={(e) => setEditingProductForm((p) => ({ ...p, seoTags: e.target.value }))}
                  />
                </Field>
              </div>
              <Field label="SEO Meta Title">
                <Input
                  value={editingProductForm.seoTitle}
                  onChange={(e) => setEditingProductForm((p) => ({ ...p, seoTitle: e.target.value }))}
                />
              </Field>
              <Field label="SEO Meta Description">
                <Textarea
                  rows={2}
                  value={editingProductForm.seoDescription}
                  onChange={(e) => setEditingProductForm((p) => ({ ...p, seoDescription: e.target.value }))}
                />
              </Field>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditingProductForm(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="cta">
                Save changes
              </Button>
            </div>
          </form>
        )}
      </Dialog>

      <Dialog
        open={Boolean(inspectedUser)}
        onClose={() => setAccountOrdersUserId(null)}
        className="max-w-3xl max-h-[92vh] overflow-y-auto"
      >
        {inspectedUser && (
          <div className="space-y-5">
            <DialogHeader>
              <DialogTitle className="pr-8">
                {inspectedUser.companyName || inspectedUser.fullName || inspectedUser.email} — Orders & Account Details
              </DialogTitle>
              <DialogDescription>
                Role: {(inspectedUser.role || "buyer").toUpperCase()} · {inspectedUser.email}
                {inspectedUser.phone ? ` · ${inspectedUser.phone}` : ""}
                {inspectedUser.city ? ` · ${inspectedUser.city}` : ""}
              </DialogDescription>
            </DialogHeader>

            {(inspectedUser.role === "seller" || inspectedSellerOrders.length > 0) && (
              <div className="space-y-2">
                <p className="text-sm font-semibold">
                  Orders Received as Seller ({inspectedSellerOrders.length})
                </p>
                {inspectedSellerOrders.length === 0 ? (
                  <p className="rounded-lg border bg-muted p-4 text-xs text-muted-foreground">
                    No customer orders received for this seller account yet.
                  </p>
                ) : (
                  <div className="divide-y rounded-lg border bg-card">
                    {inspectedSellerOrders.map((ord) => {
                      const sellerItems = ord.items.filter(
                        (item) =>
                          item.sellerAccount?.id === inspectedUser.id ||
                          (inspectedUser.supplierId && item.supplierId === inspectedUser.supplierId)
                      );
                      const sellerSubtotal = sellerItems.reduce((sum, i) => sum + (i.lineTotal || 0), 0);
                      return (
                        <div key={`seller-${ord.id}`} className="space-y-2 px-4 py-3 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-semibold">
                              {ord.orderNumber} · Status: {ord.status}
                            </p>
                            <span className="font-display font-bold text-primary">
                              {formatRs(sellerSubtotal)}
                            </span>
                          </div>
                          <p className="text-muted-foreground">
                            Buyer: <strong className="text-foreground">{ord.name}</strong>
                            {ord.buyerAccount?.email ? ` (${ord.buyerAccount.email})` : ""}
                            {ord.phone ? ` · ${ord.phone}` : ""} · {ord.deliveryCity}
                            {ord.address ? `, ${ord.address}` : ""}
                          </p>
                          <ul className="space-y-1 rounded-md bg-muted p-2">
                            {sellerItems.map((i) => (
                              <li key={i.productId} className="flex justify-between gap-2">
                                <span className="truncate font-medium">{i.title}</span>
                                <span className="shrink-0">
                                  {i.quantity} {i.unit}s × {formatRs(i.unitPrice)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2">
              <p className="text-sm font-semibold">
                Orders Placed as Buyer ({inspectedBuyerOrders.length})
              </p>
              {inspectedBuyerOrders.length === 0 ? (
                <p className="rounded-lg border bg-muted p-4 text-xs text-muted-foreground">
                  This account has not placed any orders yet.
                </p>
              ) : (
                <div className="divide-y rounded-lg border bg-card">
                  {inspectedBuyerOrders.map((ord) => (
                    <div key={`buyer-${ord.id}`} className="space-y-2 px-4 py-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold">
                          {ord.orderNumber} · {ord.status} · {ord.deliveryCity}
                        </p>
                        <span className="font-display font-bold text-foreground">
                          {formatRs(ord.total)}
                        </span>
                      </div>
                      <ul className="space-y-1 rounded-md bg-muted p-2">
                        {ord.items.map((i) => (
                          <li key={i.productId} className="flex flex-wrap justify-between gap-2">
                            <span className="truncate font-medium">
                              {i.title} — <span className="text-muted-foreground">Seller: {i.sellerAccount?.companyName || i.supplier?.name || "Store"}</span>
                            </span>
                            <span className="shrink-0">
                              {i.quantity} {i.unit}s × {formatRs(i.unitPrice)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Dialog>

      <Dialog
        open={Boolean(contactModal)}
        onClose={() => setContactModal(null)}
        className="max-w-xl max-h-[92vh] overflow-y-auto"
      >
        {contactModal && (
          <form onSubmit={submitContactFollowUp} className="space-y-4">
            <DialogHeader>
              <DialogTitle className="pr-8">
                {contactModal.targetRole === "seller"
                  ? `Contact Seller — ${contactModal.item.sellers[0]?.name || "Seller"}`
                  : `Contact Buyer — ${contactModal.item.buyer.name}`}
              </DialogTitle>
              <DialogDescription>
                {contactModal.item.reference} · {contactModal.item.title}
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-wrap gap-2 rounded-lg border bg-muted p-3 text-xs">
              {contactModal.targetRole === "seller" ? (
                <>
                  {contactModal.item.sellers[0]?.phone && (
                    <a
                      href={`tel:${contactModal.item.sellers[0].phone}`}
                      className="inline-flex items-center gap-1 rounded-full bg-card px-3 py-1 font-semibold text-primary hover:underline"
                    >
                      <Phone className="size-3.5" /> Call {contactModal.item.sellers[0].phone}
                    </a>
                  )}
                  {contactModal.item.sellers[0]?.email && (
                    <a
                      href={`mailto:${contactModal.item.sellers[0].email}?subject=${encodeURIComponent(`Why ${contactModal.item.reference} was not fulfilled`)}&body=${encodeURIComponent(contactModal.message)}`}
                      className="inline-flex items-center gap-1 rounded-full bg-card px-3 py-1 font-semibold text-foreground hover:text-primary"
                    >
                      <Mail className="size-3.5" /> Open Email App ({contactModal.item.sellers[0].email})
                    </a>
                  )}
                </>
              ) : (
                <>
                  {contactModal.item.buyer.phone && (
                    <a
                      href={`tel:${contactModal.item.buyer.phone}`}
                      className="inline-flex items-center gap-1 rounded-full bg-card px-3 py-1 font-semibold text-primary hover:underline"
                    >
                      <Phone className="size-3.5" /> Call {contactModal.item.buyer.phone}
                    </a>
                  )}
                  {contactModal.item.buyer.email && (
                    <a
                      href={`mailto:${contactModal.item.buyer.email}?subject=${encodeURIComponent(`Your request ${contactModal.item.reference} on store.pk`)}&body=${encodeURIComponent(contactModal.message)}`}
                      className="inline-flex items-center gap-1 rounded-full bg-card px-3 py-1 font-semibold text-foreground hover:text-primary"
                    >
                      <Mail className="size-3.5" /> Open Email App ({contactModal.item.buyer.email})
                    </a>
                  )}
                </>
              )}
            </div>

            <Field label="Contact Channel">
              <select
                value={contactModal.channel}
                onChange={(e) => setContactModal((p) => ({ ...p, channel: e.target.value }))}
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:border-primary"
              >
                <option value="in_app">In-App Message + Follow-Up Log</option>
                <option value="phone">Phone Call Log</option>
                <option value="email">Email Follow-Up Log</option>
              </select>
            </Field>

            <Field
              label={
                contactModal.targetRole === "seller"
                  ? "Message to Seller (Ask why quote/order not fulfilled)"
                  : "Message to Buyer (Ask if still willing to buy)"
              }
            >
              <Textarea
                rows={3}
                value={contactModal.message}
                onChange={(e) => setContactModal((p) => ({ ...p, message: e.target.value }))}
              />
            </Field>

            {contactModal.targetRole === "seller" ? (
              <Field label="Seller's Explanation / Reason (saved on record)">
                <Textarea
                  rows={2}
                  value={contactModal.sellerReason}
                  onChange={(e) => setContactModal((p) => ({ ...p, sellerReason: e.target.value }))}
                  placeholder="e.g. Out of stock, missed deadline, factory delay…"
                />
              </Field>
            ) : (
              <>
                <Field label="Is Buyer Still Willing to Buy This Product?">
                  <select
                    value={contactModal.buyerWillingStatus}
                    onChange={(e) => setContactModal((p) => ({ ...p, buyerWillingStatus: e.target.value }))}
                    className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:border-primary"
                  >
                    <option value="pending">Pending Follow-Up</option>
                    <option value="willing">Yes — Buyer Still Willing (Add to Willing Buyers)</option>
                    <option value="not_willing">No — Buyer No Longer Interested</option>
                  </select>
                </Field>
                <Field label="Buyer Follow-Up Note">
                  <Textarea
                    rows={2}
                    value={contactModal.buyerNote}
                    onChange={(e) => setContactModal((p) => ({ ...p, buyerNote: e.target.value }))}
                    placeholder="e.g. Still needs 500 pieces within 48h from another seller…"
                  />
                </Field>
              </>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setContactModal(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="cta">
                Save Follow-Up & Send
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
