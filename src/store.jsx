import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { QUOTE_MAX_HOURS, products as catalogProducts, suppliers as catalogSuppliers, evaluateProductListing } from "./lib";

const KEY = "storepk-state-v1";

const StoreContext = createContext(null);

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const SUPERADMIN_EMAIL = "naveedahmed.rana@gmail.com";

const empty = {
  user: null,
  users: [],
  cart: [],
  orders: [],
  messages: [],
  rfqs: [],
  escalations: {},
  applications: [],
  customProducts: [],
  customSuppliers: [],
  productOverrides: {},
  deletedProductIds: [],
  productViews: {},
  productViewLogs: [],
  wishlistByOwner: {},
  compareIds: [],
  productReviews: [],
  productQuestions: [],
  preferredShippingMethod: "standard",
  preferredLocation: null,
  superadminConfigured: false,
};

function applySlaExpirations(snapshot) {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  let changed = false;

  const nextOrders = (snapshot.orders || []).map((order) => {
    if (order.status !== "pending") return order;
    const deadlineMs = order.quoteDueAt
      ? new Date(order.quoteDueAt).getTime()
      : new Date(order.createdAt || nowIso).getTime() + QUOTE_MAX_HOURS * 3600 * 1000;
    if (nowMs > deadlineMs) {
      changed = true;
      return {
        ...order,
        status: "cancelled",
        missedSla: true,
        autoCancelledAt: order.autoCancelledAt || nowIso,
        autoCancelReason:
          order.autoCancelReason || "Auto-cancelled: Seller did not quote or confirm within 48h max.",
      };
    }
    return order;
  });

  const nextRfqs = (snapshot.rfqs || []).map((rfq) => {
    if (rfq.status !== "open") return rfq;
    const hasQuotes = Array.isArray(rfq.quotes) && rfq.quotes.length > 0;
    if (hasQuotes) return rfq;
    const deadlineMs = rfq.quoteDeadlineAt
      ? new Date(rfq.quoteDeadlineAt).getTime()
      : new Date(rfq.createdAt || nowIso).getTime() + QUOTE_MAX_HOURS * 3600 * 1000;
    if (nowMs > deadlineMs) {
      changed = true;
      return {
        ...rfq,
        status: "cancelled",
        missedSla: true,
        autoCancelledAt: rfq.autoCancelledAt || nowIso,
        autoCancelReason:
          rfq.autoCancelReason || "Auto-cancelled: No seller submitted a quote within 48h max.",
      };
    }
    return rfq;
  });

  return changed ? { ...snapshot, orders: nextOrders, rfqs: nextRfqs } : snapshot;
}

function initState() {
  const merged = applySlaExpirations({ ...empty, ...(load() || {}) });
  const users = Array.isArray(merged.users) ? [...merged.users] : [];
  const idx = users.findIndex((u) => u.email?.trim().toLowerCase() === SUPERADMIN_EMAIL);

  if (!merged.superadminConfigured || idx === -1) {
    if (idx === -1) {
      users.unshift({
        id: "superadmin-naveed",
        fullName: "Naveed Ahmed",
        email: SUPERADMIN_EMAIL,
        password: "12345678",
        role: "superadmin",
        phone: "0300 0000000",
        gender: "male",
        city: "Lahore",
        address: "Lahore, Pakistan",
      });
    } else {
      users[idx] = {
        ...users[idx],
        email: SUPERADMIN_EMAIL,
        password: "12345678",
        role: "superadmin",
      };
    }

    const updatedUser =
      merged.user?.email?.trim().toLowerCase() === SUPERADMIN_EMAIL
        ? { ...merged.user, email: SUPERADMIN_EMAIL, password: "12345678", role: "superadmin" }
        : merged.user;

    return {
      ...merged,
      users,
      user: updatedUser,
      superadminConfigured: true,
    };
  }

  return merged;
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(initState);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const timer = setInterval(() => {
      setState((current) => applySlaExpirations(current));
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(timer);
  }, [toast]);

  const recordProductView = useCallback((productId) => {
    if (!productId) return;
    setState((current) => {
      const prevViews = current.productViews || {};
      const prevLogs = Array.isArray(current.productViewLogs) ? current.productViewLogs : [];
      const viewer = current.user;
      const entry = {
        id: crypto.randomUUID(),
        productId,
        userId: viewer?.id || null,
        viewerName: viewer?.fullName || "Guest visitor",
        viewerEmail: viewer?.email || "",
        viewerPhone: viewer?.phone || "",
        viewerCity: viewer?.city || "",
        viewedAt: new Date().toISOString(),
      };
      return {
        ...current,
        productViews: {
          ...prevViews,
          [productId]: (prevViews[productId] || 0) + 1,
        },
        productViewLogs: [entry, ...prevLogs].slice(0, 500),
      };
    });
  }, []);

  const api = useMemo(() => {
    function notify(title, description) {
      setToast({ title, description });
    }

    function signUp(account) {
      const normalizedEmail = account.email.trim().toLowerCase();
      const exists = state.users.some((user) => user.email.trim().toLowerCase() === normalizedEmail);
      if (exists) return { ok: false, error: "An account with this email already exists." };

      const userId = crypto.randomUUID();
      const role = account.role === "seller" ? "seller" : "buyer";

      if (role === "seller") {
        const companyName = String(account.companyName ?? "").trim();
        const district = String(account.district ?? "").trim();
        const tehsil = String(account.tehsil ?? "").trim();
        const city = String(account.city ?? "").trim();
        const address = String(account.address ?? "").trim();
        const supplierId = `seller-${userId.slice(0, 8)}`;
        const user = {
          id: userId,
          role: "seller",
          supplierId,
          fullName: companyName,
          companyName,
          email: account.email.trim(),
          password: account.password,
          phone: account.phone.trim(),
          district,
          tehsil,
          city: city || tehsil || district || "Pakistan",
          address,
          idCardDoc: account.idCardDoc,
          visitingCardDoc: account.visitingCardDoc,
          verificationStatus: "pending",
          createdAt: new Date().toISOString(),
        };
        const supplier = {
          id: supplierId,
          ownerUserId: userId,
          name: companyName,
          city: user.city,
          district,
          tehsil,
          address,
          verified: false,
          verificationStatus: "pending",
          years: 1,
          rating: 5.0,
          responseRate: 98,
          phone: user.phone,
          email: user.email,
        };
        setState((current) => ({
          ...current,
          users: [...current.users, user],
          customSuppliers: [supplier, ...(current.customSuppliers || [])],
          user,
        }));
        notify("Seller account created", "Verification is pending review — you can already list wholesale products.");
        return { ok: true, role };
      }

      const emailName = account.email.trim().split("@")[0] || "Buyer";
      const user = {
        id: userId,
        role: "buyer",
        fullName: account.fullName?.trim() || emailName,
        email: account.email.trim(),
        password: account.password,
        phone: account.phone.trim(),
        createdAt: new Date().toISOString(),
      };
      setState((current) => ({ ...current, users: [...current.users, user], user }));
      notify("Welcome to store.pk", "Your buyer account is ready.");
      return { ok: true, role };
    }

    function signIn(email, password) {
      const normalizedEmail = email.trim().toLowerCase();
      const user = state.users.find(
        (item) => item.email.trim().toLowerCase() === normalizedEmail && item.password === password
      );
      if (!user) return { ok: false, error: "Email or password is incorrect." };
      setState((current) => ({ ...current, user }));
      notify("Signed in", user.email);
      return { ok: true };
    }

    function signOut() {
      setState((current) => ({ ...current, user: null }));
    }

    function hasAccount(email) {
      const normalizedEmail = email.trim().toLowerCase();
      return state.users.some((user) => user.email.trim().toLowerCase() === normalizedEmail);
    }

    function resetPassword(email, password, { autoSignIn = false } = {}) {
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail) return { ok: false, error: "Enter your account email." };
      if (!password || password.length < 8) return { ok: false, error: "Password must be at least 8 characters." };
      const targetUser = state.users.find((user) => user.email.trim().toLowerCase() === normalizedEmail);
      if (!targetUser) return { ok: false, error: "We couldn't find an account with that email." };
      setState((current) => {
        let updatedTarget = null;
        const users = current.users.map((user) => {
          if (user.email.trim().toLowerCase() === normalizedEmail) {
            updatedTarget = { ...user, password };
            return updatedTarget;
          }
          return user;
        });
        const user = autoSignIn
          ? updatedTarget ?? current.user
          : current.user?.email.trim().toLowerCase() === normalizedEmail
            ? { ...current.user, password }
            : current.user;
        return { ...current, users, user };
      });
      if (autoSignIn) {
        notify("Successfully signed in", `Password updated and signed in as ${targetUser.email}.`);
      } else {
        notify("Password updated", `Password updated for ${targetUser.email}.`);
      }
      return { ok: true };
    }

    function updateUserRole(userId, role) {
      if (state.user?.role !== "superadmin") return { ok: false, error: "Unauthorized" };
      setState((current) => ({
        ...current,
        users: current.users.map((u) => (u.id === userId ? { ...u, role } : u)),
        user: current.user?.id === userId ? { ...current.user, role } : current.user,
      }));
      notify("Role updated", `Account role changed to ${role}.`);
      return { ok: true };
    }

    function deleteUserAccount(userId) {
      if (state.user?.role !== "superadmin") return { ok: false, error: "Unauthorized" };
      if (userId === state.user.id) {
        return { ok: false, error: "You cannot delete the currently signed-in superadmin account." };
      }
      const target = state.users.find((u) => u.id === userId);
      if (!target) return { ok: false, error: "Account not found." };
      if (target.email?.trim().toLowerCase() === SUPERADMIN_EMAIL) {
        return { ok: false, error: "Primary superadmin account cannot be deleted." };
      }
      setState((current) => {
        const removedProductIds = new Set(
          (current.customProducts || []).filter((p) => p.ownerUserId === userId).map((p) => p.id)
        );
        return {
          ...current,
          users: (current.users || []).filter((u) => u.id !== userId),
          cart: (current.cart || []).filter((line) => line.userId !== userId && !removedProductIds.has(line.productId)),
          customSuppliers: (current.customSuppliers || []).filter((s) => s.ownerUserId !== userId),
          customProducts: (current.customProducts || []).filter((p) => p.ownerUserId !== userId),
        };
      });
      notify("Account deleted", `${target.companyName || target.fullName || target.email} was removed.`);
      return { ok: true };
    }

    function updateSellerVerification(userId, status, note = "") {
      if (state.user?.role !== "superadmin") return { ok: false, error: "Unauthorized" };
      if (!["approved", "rejected", "pending"].includes(status)) {
        return { ok: false, error: "Invalid verification status." };
      }
      const trimmedNote = String(note ?? "").trim();
      setState((current) => {
        const target = (current.users || []).find((u) => u.id === userId);
        const supplierId = target?.supplierId;
        const users = (current.users || []).map((u) =>
          u.id === userId
            ? {
                ...u,
                verificationStatus: status,
                verificationNote: trimmedNote,
                verifiedAt: status === "approved" ? new Date().toISOString() : u.verifiedAt,
              }
            : u
        );
        const customSuppliers = (current.customSuppliers || []).map((s) =>
          s.ownerUserId === userId || (supplierId && s.id === supplierId)
            ? {
                ...s,
                verified: status === "approved",
                verificationStatus: status,
              }
            : s
        );
        const updatedUser =
          current.user?.id === userId
            ? { ...current.user, verificationStatus: status, verificationNote: trimmedNote }
            : current.user;
        return { ...current, users, customSuppliers, user: updatedUser };
      });
      notify(
        status === "approved"
          ? "Seller verified"
          : status === "rejected"
            ? "Verification rejected"
            : "Verification set to pending",
        trimmedNote || "Seller verification badge updated."
      );
      return { ok: true };
    }

    function upgradeToSeller({ companyName, district, tehsil, city, address, phone, idCardDoc, visitingCardDoc }) {
      if (!state.user) return { ok: false, error: "Please sign in first." };
      const trimmedCompany = String(companyName ?? "").trim();
      const trimmedPhone = String(phone ?? state.user.phone ?? "").trim();
      const trimmedDistrict = String(district ?? "").trim();
      const trimmedTehsil = String(tehsil ?? "").trim();
      const trimmedCity = String(city ?? state.user.city ?? "").trim();
      const trimmedAddress = String(address ?? state.user.address ?? "").trim();

      if (trimmedCompany.length < 2) return { ok: false, error: "Enter your company name." };
      if (!trimmedPhone) return { ok: false, error: "Enter your mobile number." };
      if (!trimmedDistrict) return { ok: false, error: "Select your district." };
      if (!trimmedTehsil) return { ok: false, error: "Select your tehsil." };
      if (trimmedCity.length < 2) return { ok: false, error: "Enter your city name." };
      if (trimmedAddress.length < 5) return { ok: false, error: "Enter your full address." };
      if (!idCardDoc) return { ok: false, error: "Please upload your ID card (CNIC)." };
      if (!visitingCardDoc) return { ok: false, error: "Please upload your company visiting card." };

      const supplierId = state.user.supplierId || `seller-${state.user.id.slice(0, 8)}`;

      setState((current) => {
        if (!current.user) return current;
        const upgradedUser = {
          ...current.user,
          role: "seller",
          supplierId,
          companyName: trimmedCompany,
          fullName: trimmedCompany,
          phone: trimmedPhone,
          district: trimmedDistrict,
          tehsil: trimmedTehsil,
          city: trimmedCity,
          address: trimmedAddress,
          idCardDoc,
          visitingCardDoc,
          verificationStatus: "pending",
          upgradedToSellerAt: new Date().toISOString(),
        };
        const nextUsers = (current.users || []).map((u) => (u.id === current.user.id ? upgradedUser : u));
        const existingSuppliers = current.customSuppliers || [];
        const hasSupplier = existingSuppliers.some((s) => s.id === supplierId);
        const supplierRecord = {
          id: supplierId,
          ownerUserId: current.user.id,
          name: trimmedCompany,
          city: trimmedCity,
          district: trimmedDistrict,
          tehsil: trimmedTehsil,
          address: trimmedAddress,
          verified: false,
          verificationStatus: "pending",
          years: 1,
          rating: 5.0,
          responseRate: 98,
          phone: trimmedPhone,
          email: current.user.email || "",
        };
        const nextSuppliers = hasSupplier
          ? existingSuppliers.map((s) => (s.id === supplierId ? { ...s, ...supplierRecord } : s))
          : [supplierRecord, ...existingSuppliers];

        return {
          ...current,
          user: upgradedUser,
          users: nextUsers,
          customSuppliers: nextSuppliers,
        };
      });

      notify("Seller Account activated", "Verification is pending Superadmin review — you can list products right away.");
      return { ok: true, supplierId };
    }

    function updateOrderStatus(orderId, status) {
      if (state.user?.role !== "superadmin") return { ok: false, error: "Unauthorized" };
      const nowIso = new Date().toISOString();
      setState((current) => ({
        ...current,
        orders: current.orders.map((order) => {
          if (order.id !== orderId) return order;
          return {
            ...order,
            status,
            sellerRespondedAt: order.sellerRespondedAt || (status !== "pending" ? nowIso : undefined),
            shippedAt: status === "shipped" ? order.shippedAt || nowIso : order.shippedAt,
            fulfilledAt: status === "delivered" ? order.fulfilledAt || nowIso : order.fulfilledAt,
          };
        }),
      }));
      notify("Order updated", `Status set to ${status}.`);
      return { ok: true };
    }

    function sellerUpdateOrderStatus(orderId, status, sellerNote = "") {
      if (!state.user || (state.user.role !== "seller" && state.user.role !== "superadmin")) {
        return { ok: false, error: "Only seller accounts can fulfill orders." };
      }
      const allowed = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
      if (!allowed.includes(status)) return { ok: false, error: "Invalid order status." };
      const targetOrder = state.orders.find((o) => o.id === orderId);
      if (!targetOrder) return { ok: false, error: "Order not found." };

      if (targetOrder.status === "cancelled" || targetOrder.missedSla) {
        return {
          ok: false,
          error: "This order is cancelled and locked. Seller cannot process or fulfill a cancelled order.",
        };
      }

      const deadlineMs = targetOrder.quoteDueAt
        ? new Date(targetOrder.quoteDueAt).getTime()
        : new Date(targetOrder.createdAt || Date.now()).getTime() + QUOTE_MAX_HOURS * 3600 * 1000;
      if (targetOrder.status === "pending" && Date.now() > deadlineMs && state.user.role !== "superadmin") {
        setState((current) => applySlaExpirations(current));
        return {
          ok: false,
          error: "48-hour max window expired. Order was auto-cancelled and escalated to Superadmin.",
        };
      }

      if (state.user.role !== "superadmin") {
        const ownsItem = (targetOrder.items || []).some((item) => {
          const prod = [...(state.customProducts || []), ...catalogProducts].find((p) => p.id === item.productId);
          const sup = [...(state.customSuppliers || []), ...catalogSuppliers].find(
            (s) => s.id === (item.supplierId || prod?.supplierId)
          );
          return (
            (state.user.supplierId && item.supplierId === state.user.supplierId) ||
            prod?.ownerUserId === state.user.id ||
            sup?.ownerUserId === state.user.id
          );
        });
        if (!ownsItem) return { ok: false, error: "You can only fulfill orders for your own products." };
      }

      const nowIso = new Date().toISOString();
      const trimmedNote = String(sellerNote ?? "").trim();

      setState((current) => ({
        ...current,
        orders: current.orders.map((order) => {
          if (order.id !== orderId) return order;
          return {
            ...order,
            status,
            missedSla: status === "cancelled" ? true : order.missedSla,
            autoCancelReason:
              status === "cancelled"
                ? trimmedNote || order.autoCancelReason || "Cancelled by seller before fulfillment."
                : order.autoCancelReason,
            sellerRespondedAt: order.sellerRespondedAt || (status !== "pending" ? nowIso : undefined),
            shippedAt: status === "shipped" ? order.shippedAt || nowIso : order.shippedAt,
            fulfilledAt: status === "delivered" ? order.fulfilledAt || nowIso : order.fulfilledAt,
            sellerNote: trimmedNote || order.sellerNote || "",
          };
        }),
      }));

      const labelMap = {
        confirmed: "confirmed for 24–48h fulfillment",
        shipped: "marked as shipped",
        delivered: "marked as fulfilled & delivered",
        cancelled: "cancelled and reported to Superadmin",
        pending: "set to pending",
      };
      notify(`Order ${targetOrder.orderNumber}`, `Order ${labelMap[status] || status}.`);
      return { ok: true };
    }

    function matchCartLine(line, userId, productId, options = {}) {
      return (
        line.userId === userId &&
        line.productId === productId &&
        Boolean(line.isSample) === Boolean(options.isSample) &&
        String(line.variant || "") === String(options.variant || "")
      );
    }

    function addToCart(productId, quantity, options = {}) {
      if (!state.user) return { ok: false, error: "Please sign in first" };
      const safeQty = Math.max(1, Math.floor(Number(quantity) || 1));
      const isSample = Boolean(options.isSample);
      const variant = String(options.variant || "").trim();
      const oemNote = String(options.oemNote || "").trim();
      setState((current) => {
        if (!current.user) return current;
        const userId = current.user.id;
        const existing = current.cart.find((line) => matchCartLine(line, userId, productId, { isSample, variant }));
        const cart = existing
          ? current.cart.map((line) =>
              matchCartLine(line, userId, productId, { isSample, variant })
                ? {
                    ...line,
                    quantity: Math.max(1, line.quantity + safeQty),
                    ...(oemNote ? { oemNote } : {}),
                  }
                : line
            )
          : [
              ...current.cart,
              {
                userId,
                productId,
                quantity: safeQty,
                isSample,
                variant,
                oemNote,
              },
            ];
        return { ...current, cart };
      });
      return { ok: true };
    }

    function setQty(productId, quantity, options = {}) {
      if (!state.user) return;
      const safeQty = Math.max(1, Math.floor(Number(quantity) || 1));
      setState((current) => {
        if (!current.user) return current;
        const userId = current.user.id;
        return {
          ...current,
          cart: current.cart.map((line) =>
            matchCartLine(line, userId, productId, options) ? { ...line, quantity: safeQty } : line
          ),
        };
      });
    }

    function removeFromCart(productId, options = {}) {
      if (!state.user) return;
      setState((current) => {
        if (!current.user) return current;
        const userId = current.user.id;
        return {
          ...current,
          cart: current.cart.filter((line) => !matchCartLine(line, userId, productId, options)),
        };
      });
    }

    function placeOrder(details, quote) {
      if (!state.user) return { ok: false, error: "Please sign in first" };
      const orderNumber = `PK${Date.now().toString().slice(-8)}`;
      const now = Date.now();
      const createdAt = new Date(now).toISOString();
      const fulfillmentWindowHours = Math.min(QUOTE_MAX_HOURS, Math.max(1, Number(details.fulfillmentWindowHours) || QUOTE_MAX_HOURS));
      const quoteDueAt = new Date(now + fulfillmentWindowHours * 3600 * 1000).toISOString();
      const shippingMethod = details.shippingMethod || "standard";
      const shippingFee = shippingMethod === "self_pick" ? 0 : Math.max(0, Math.round(Number(details.shippingFee) || 0));
      const shippingLabel =
        details.shippingLabel ||
        (shippingMethod === "self_pick"
          ? "Self Pick (Supplier Hub)"
          : shippingMethod === "express"
            ? "Express Cargo (24–48h)"
            : "Standard Delivery (3–5 Days)");
      const subtotal = Number(quote.total) || 0;
      const grandTotal = subtotal + shippingFee;
      const resolvedAddress =
        String(details.address ?? "").trim() ||
        (shippingMethod === "self_pick" ? "Self Pick from Supplier" : "");
      const order = {
        id: crypto.randomUUID(),
        orderNumber,
        userId: state.user.id,
        status: "pending",
        subtotal,
        shippingMethod,
        shippingLabel,
        shippingFee,
        total: grandTotal,
        district: details.district || "",
        tehsil: details.tehsil || "",
        deliveryCity: details.city,
        address: resolvedAddress,
        phone: details.phone,
        altPhone: String(details.altPhone || "").trim(),
        walletPhone: String(details.walletPhone || "").trim(),
        email: details.email || state.user.email || "",
        name: details.name,
        paymentMethod: details.payment,
        createdAt,
        quoteDueAt,
        fulfillmentWindowHours,
        sourceQuoteId: details.sourceQuoteId || null,
        rfqId: details.rfqId || null,
        items: quote.lines,
      };
      setState((current) => ({
        ...current,
        orders: [order, ...current.orders],
        cart: details.sourceQuoteId ? current.cart : current.cart.filter((line) => line.userId !== current.user?.id),
        user: {
          ...current.user,
          fullName: details.name || current.user.fullName,
          phone: details.phone || current.user.phone,
          altPhone: String(details.altPhone || "").trim() || current.user.altPhone || "",
          district: details.district || current.user.district,
          tehsil: details.tehsil || current.user.tehsil,
          city: details.city || current.user.city,
          address: resolvedAddress || current.user.address,
        },
      }));
      return { ok: true, orderNumber };
    }

    function sendMessage({ supplierId, productId = null, body, sender = "buyer", userId = null }) {
      if (!state.user) return { ok: false, error: "Please sign in first" };
      const text = String(body ?? "").trim();
      if (!text) return { ok: false, error: "Message is empty" };
      if (text.length > 2000) return { ok: false, error: "Message is too long (max 2000 characters)" };

      const isSellerReply = sender === "seller";
      if (isSellerReply && state.user.role !== "seller" && state.user.role !== "superadmin") {
        return { ok: false, error: "Only seller accounts can send seller replies." };
      }
      if (isSellerReply && !userId) {
        return { ok: false, error: "Buyer thread not found." };
      }

      const message = {
        id: crypto.randomUUID(),
        userId: isSellerReply ? userId : state.user.id,
        supplierId: supplierId || state.user.supplierId,
        productId: productId || null,
        sender: isSellerReply ? "seller" : "buyer",
        senderName: state.user.companyName || state.user.fullName || state.user.email,
        body: text,
        createdAt: new Date().toISOString(),
      };
      setState((current) => ({ ...current, messages: [...current.messages, message] }));
      return { ok: true };
    }

    function toggleWishlist(productId) {
      if (!productId) return;
      const ownerKey = state.user?.id || "guest";
      let added = false;
      setState((current) => {
        const map = current.wishlistByOwner || {};
        const prevList = Array.isArray(map[ownerKey]) ? map[ownerKey] : [];
        const exists = prevList.includes(productId);
        added = !exists;
        const nextList = exists ? prevList.filter((id) => id !== productId) : [productId, ...prevList];
        return {
          ...current,
          wishlistByOwner: {
            ...map,
            [ownerKey]: nextList,
          },
        };
      });
      notify(added ? "Saved to wishlist" : "Removed from wishlist");
    }

    function toggleCompare(productId) {
      if (!productId) return;
      const currentIds = Array.isArray(state.compareIds) ? state.compareIds : [];
      if (!currentIds.includes(productId) && currentIds.length >= 4) {
        notify("Compare limit reached", "You can compare up to 4 products side by side.");
        return;
      }
      const exists = currentIds.includes(productId);
      setState((current) => {
        const ids = Array.isArray(current.compareIds) ? current.compareIds : [];
        return {
          ...current,
          compareIds: exists ? ids.filter((id) => id !== productId) : [...ids, productId],
        };
      });
      notify(exists ? "Removed from compare" : "Added to compare");
    }

    function clearCompare() {
      setState((current) => ({ ...current, compareIds: [] }));
    }

    function addProductReview({ productId, rating, comment }) {
      if (!state.user) return { ok: false, error: "Please sign in first." };
      const parsedRating = Math.min(5, Math.max(1, Math.round(Number(rating) || 0)));
      const trimmedComment = String(comment ?? "").trim();
      if (!parsedRating) return { ok: false, error: "Select a star rating (1–5)." };
      if (trimmedComment.length < 5) return { ok: false, error: "Write at least 5 characters for your review." };

      const verifiedPurchase = (state.orders || []).some(
        (order) =>
          order.userId === state.user.id &&
          order.status !== "cancelled" &&
          (order.items || []).some((item) => item.productId === productId)
      );

      const review = {
        id: crypto.randomUUID(),
        productId,
        userId: state.user.id,
        authorName: state.user.companyName || state.user.fullName || state.user.email,
        authorCity: state.user.city || "",
        rating: parsedRating,
        comment: trimmedComment,
        verifiedPurchase,
        createdAt: new Date().toISOString(),
      };

      setState((current) => ({
        ...current,
        productReviews: [review, ...(current.productReviews || [])],
      }));
      notify("Review posted", verifiedPurchase ? "Published with Verified Purchase badge." : "Thank you for your feedback.");
      return { ok: true };
    }

    function addProductQuestion({ productId, question }) {
      if (!state.user) return { ok: false, error: "Please sign in first." };
      const text = String(question ?? "").trim();
      if (text.length < 4) return { ok: false, error: "Write a clear question (min 4 characters)." };
      const entry = {
        id: crypto.randomUUID(),
        productId,
        userId: state.user.id,
        authorName: state.user.companyName || state.user.fullName || state.user.email,
        question: text,
        answer: "",
        answeredBy: "",
        answeredAt: null,
        createdAt: new Date().toISOString(),
      };
      setState((current) => ({
        ...current,
        productQuestions: [entry, ...(current.productQuestions || [])],
      }));
      notify("Question posted", "The supplier will answer your question shortly.");
      return { ok: true };
    }

    function answerProductQuestion({ questionId, answer }) {
      if (!state.user || (state.user.role !== "seller" && state.user.role !== "superadmin")) {
        return { ok: false, error: "Only sellers or Superadmin can answer questions." };
      }
      const text = String(answer ?? "").trim();
      if (text.length < 2) return { ok: false, error: "Enter an answer." };
      setState((current) => ({
        ...current,
        productQuestions: (current.productQuestions || []).map((q) =>
          q.id === questionId
            ? {
                ...q,
                answer: text,
                answeredBy: current.user.companyName || current.user.fullName || "Seller",
                answeredAt: new Date().toISOString(),
              }
            : q
        ),
      }));
      notify("Answer published", "Your reply is now visible on the product page.");
      return { ok: true };
    }

    function setPreferredDelivery({ shippingMethod, location } = {}) {
      setState((current) => {
        const nextMethod = shippingMethod || current.preferredShippingMethod || "standard";
        const nextLoc = location ? { ...(current.preferredLocation || {}), ...location } : current.preferredLocation;
        const nextUser =
          current.user && location
            ? {
                ...current.user,
                district: location.district ?? current.user.district,
                tehsil: location.tehsil ?? current.user.tehsil,
                city: location.city ?? current.user.city,
                address: location.address ?? current.user.address,
              }
            : current.user;
        const nextUsers =
          nextUser && current.user
            ? (current.users || []).map((u) => (u.id === current.user.id ? nextUser : u))
            : current.users;
        return {
          ...current,
          preferredShippingMethod: nextMethod,
          preferredLocation: nextLoc,
          user: nextUser,
          users: nextUsers,
        };
      });
    }

    function postRfq(rfq) {
      const now = Date.now();
      const createdAt = new Date(now).toISOString();
      const quoteDeadlineAt = new Date(now + QUOTE_MAX_HOURS * 3600 * 1000).toISOString();
      const id = crypto.randomUUID();
      const entry = {
        id,
        ...rfq,
        buyerUserId: state.user?.id || null,
        buyerName: rfq.buyerName || state.user?.fullName || "Buyer",
        buyerEmail: state.user?.email || "",
        productId: rfq.productId || null,
        supplierId: rfq.supplierId || null,
        sellerUserId: rfq.sellerUserId || null,
        targetPrice: rfq.targetPrice || "",
        attachment: rfq.attachment || null,
        status: "open",
        targetWindowHours: 24,
        maxWindowHours: QUOTE_MAX_HOURS,
        createdAt,
        quoteDeadlineAt,
        quotes: [],
      };
      setState((current) => ({ ...current, rfqs: [entry, ...(current.rfqs || [])] }));
      return { ok: true, rfqId: id };
    }

    function submitSellerQuote(rfqId, { unitPrice, fulfillmentHours = 24, note = "" }) {
      if (!state.user || (state.user.role !== "seller" && state.user.role !== "superadmin")) {
        return { ok: false, error: "Only seller accounts can submit quotes." };
      }
      const targetRfq = (state.rfqs || []).find((r) => r.id === rfqId);
      if (!targetRfq) return { ok: false, error: "Quote request not found." };

      if (targetRfq.status === "cancelled" || targetRfq.missedSla) {
        return {
          ok: false,
          error: "This quotation request is cancelled and locked. Seller can no longer submit a quote.",
        };
      }
      if (targetRfq.status === "ordered") {
        return { ok: false, error: "An order has already been placed for this quote request." };
      }

      const deadlineMs = targetRfq.quoteDeadlineAt
        ? new Date(targetRfq.quoteDeadlineAt).getTime()
        : new Date(targetRfq.createdAt).getTime() + QUOTE_MAX_HOURS * 3600 * 1000;
      if (Date.now() > deadlineMs) {
        setState((current) => applySlaExpirations(current));
        return {
          ok: false,
          error: "The 48-hour max quote window expired. Request was auto-cancelled and escalated to Superadmin.",
        };
      }

      const parsedPrice = Math.round(Number(unitPrice) || 0);
      if (parsedPrice <= 0) return { ok: false, error: "Enter a valid unit price in PKR." };

      const parsedHours = Math.round(Number(fulfillmentHours) || 0);
      if (parsedHours < 1 || parsedHours > QUOTE_MAX_HOURS) {
        return { ok: false, error: "Fulfillment time must be within 24 to 48 hours max." };
      }

      const qty = Math.max(1, Number(targetRfq.quantity) || 1);
      const quote = {
        id: crypto.randomUUID(),
        rfqId,
        sellerUserId: state.user.id,
        supplierId: state.user.supplierId || targetRfq.supplierId || null,
        sellerName: state.user.companyName || state.user.fullName || "Verified Seller",
        sellerPhone: state.user.phone || "",
        sellerCity: state.user.city || "",
        unitPrice: parsedPrice,
        totalPrice: parsedPrice * qty,
        fulfillmentHours: parsedHours,
        note: String(note ?? "").trim(),
        createdAt: new Date().toISOString(),
        status: "quoted",
      };

      setState((current) => ({
        ...current,
        rfqs: (current.rfqs || []).map((r) => {
          if (r.id !== rfqId) return r;
          const prevQuotes = Array.isArray(r.quotes) ? r.quotes : [];
          const withoutMine = prevQuotes.filter((q) => q.sellerUserId !== state.user.id);
          return {
            ...r,
            status: r.status === "ordered" ? "ordered" : "quoted",
            quotes: [quote, ...withoutMine],
          };
        }),
      }));

      notify("Quote sent to buyer", `Quoted ${parsedHours}h fulfillment within the 24–48h SLA.`);
      return { ok: true, quoteId: quote.id };
    }

    function acceptSellerQuote(rfqId, quoteId, details) {
      if (!state.user) return { ok: false, error: "Please sign in first." };
      const targetRfq = (state.rfqs || []).find((r) => r.id === rfqId);
      if (!targetRfq) return { ok: false, error: "Quote request not found." };
      const quote = (targetRfq.quotes || []).find((q) => q.id === quoteId);
      if (!quote) return { ok: false, error: "Selected quote not found." };

      const qty = Math.max(1, Number(targetRfq.quantity) || 1);
      const productId = targetRfq.productId || `rfq-${targetRfq.id.slice(0, 8)}`;
      const matchedProduct = [...(state.customProducts || []), ...catalogProducts].find((p) => p.id === productId);

      const orderResult = placeOrder(
        {
          ...details,
          fulfillmentWindowHours: quote.fulfillmentHours || QUOTE_MAX_HOURS,
          sourceQuoteId: quote.id,
          rfqId: targetRfq.id,
        },
        {
          total: quote.totalPrice,
          lines: [
            {
              productId,
              title: targetRfq.product || matchedProduct?.title || "Quoted Wholesale Order",
              unit: matchedProduct?.unit || "unit",
              unitPrice: quote.unitPrice,
              quantity: qty,
              lineTotal: quote.totalPrice,
              image: matchedProduct?.image || "",
              supplierId: quote.supplierId || targetRfq.supplierId || matchedProduct?.supplierId || null,
            },
          ],
        }
      );

      if (!orderResult.ok) return orderResult;

      setState((current) => ({
        ...current,
        rfqs: (current.rfqs || []).map((r) => {
          if (r.id !== rfqId) return r;
          return {
            ...r,
            status: "ordered",
            orderNumber: orderResult.orderNumber,
            quotes: (r.quotes || []).map((q) => (q.id === quoteId ? { ...q, status: "accepted" } : q)),
          };
        }),
      }));

      notify("Quote accepted", `Order ${orderResult.orderNumber} sent to ${quote.sellerName} for ${quote.fulfillmentHours}h fulfillment.`);
      return { ok: true, orderNumber: orderResult.orderNumber };
    }

    function applySupplier(application) {
      setState((current) => ({
        ...current,
        applications: [...current.applications, { id: crypto.randomUUID(), ...application, createdAt: new Date().toISOString() }],
      }));
    }

    function addSellerProduct(input) {
      if (!state.user || (state.user.role !== "seller" && state.user.role !== "superadmin")) {
        return { ok: false, error: "Only wholesaler/seller accounts can list products." };
      }
      const title = String(input.title ?? "").trim();
      const category = String(input.category ?? "").trim();
      const subcategory = String(input.subcategory ?? "").trim();
      const unit = String(input.unit ?? "piece").trim() || "piece";
      const moq = Math.max(1, Math.floor(Number(input.moq) || 1));
      const price = Math.round(Number(input.price) || 0);
      const salePrice = Math.round(Number(input.salePrice) || 0);
      const leadTimeDays = Math.max(1, Math.floor(Number(input.leadTimeDays) || 7));
      const description = String(input.description ?? "").trim();
      const rawImages = Array.isArray(input.images)
        ? input.images
            .map((img) => (typeof img === "string" ? img : img?.dataUrl))
            .filter(Boolean)
        : input.image
          ? [input.image]
          : [];

      const evaluation = evaluateProductListing({
        ...input,
        title,
        category,
        unit,
        moq,
        price,
        salePrice,
        description,
        images: rawImages,
      });

      if (evaluation.missingRequired.length > 0) {
        const first = evaluation.missingRequired[0];
        return { ok: false, error: `${first.label}: ${first.detail}` };
      }
      if (!evaluation.seoPassed) {
        return {
          ok: false,
          error: `SEO score is ${evaluation.score}/100. Product must score at least 70/100 to publish.`,
        };
      }

      const tiers = [{ minQty: moq, price: salePrice }];
      const bulkMinQty = Math.floor(Number(input.bulkMinQty) || 0);
      const bulkPrice = Math.round(Number(input.bulkPrice) || 0);
      if (bulkMinQty > moq && bulkPrice > 0 && bulkPrice < salePrice) {
        tiers.push({ minQty: bulkMinQty, price: bulkPrice });
      }

      const supplierId = state.user.supplierId || `seller-${state.user.id.slice(0, 8)}`;
      const slug = evaluation.seoSlug || "product";
      const id = `${slug.slice(0, 32)}-${crypto.randomUUID().slice(0, 6)}`;
      const parsedVariants = Array.isArray(input.variants)
        ? input.variants.map((v) => String(v).trim()).filter(Boolean)
        : String(input.variants ?? "")
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean);
      const parsedSamplePrice = Math.round(Number(input.samplePrice) || 0);
      const oemAvailable = Boolean(input.oemAvailable);

      const product = {
        id,
        title,
        category,
        subcategory,
        image: rawImages[0],
        images: rawImages.slice(0, 8),
        regularPrice: price,
        salePrice,
        supplierId,
        ownerUserId: state.user.id,
        unit,
        moq,
        tiers,
        sold: 0,
        leadTimeDays,
        variants: parsedVariants,
        oemAvailable,
        samplePrice: parsedSamplePrice > 0 ? parsedSamplePrice : null,
        seoScore: evaluation.score,
        seo: {
          keyword: String(input.seoKeyword ?? "").trim(),
          title: String(input.seoTitle ?? "").trim(),
          description: String(input.seoDescription ?? "").trim(),
          tags: evaluation.seoTags,
          slug: evaluation.seoSlug,
          score: evaluation.score,
        },
        specs: {
          ...(input.material?.trim() ? { Material: input.material.trim() } : {}),
          ...(input.origin?.trim() ? { Origin: input.origin.trim() } : {}),
          ...(input.packaging?.trim() ? { Packaging: input.packaging.trim() } : {}),
          ...(oemAvailable ? { Customization: "OEM / Custom Logo Available" } : {}),
          Supplier: state.user.companyName || state.user.fullName || "Wholesaler",
        },
        description,
        createdAt: new Date().toISOString(),
      };

      setState((current) => {
        const existingSuppliers = current.customSuppliers || [];
        const hasSupplier =
          existingSuppliers.some((s) => s.id === supplierId) ||
          catalogSuppliers.some((s) => s.id === supplierId);
        const isApproved = current.user.role === "superadmin" || current.user.verificationStatus === "approved";
        const nextSuppliers = hasSupplier
          ? existingSuppliers
          : [
              {
                id: supplierId,
                ownerUserId: current.user.id,
                name: current.user.companyName || current.user.fullName || "Wholesaler",
                city: current.user.city || "Pakistan",
                verified: isApproved,
                verificationStatus: isApproved ? "approved" : current.user.verificationStatus || "pending",
                years: 1,
                rating: 5.0,
                responseRate: 98,
                phone: current.user.phone || "",
                email: current.user.email || "",
              },
              ...existingSuppliers,
            ];
        const nextUser = current.user.supplierId ? current.user : { ...current.user, supplierId };
        const nextUsers = (current.users || []).map((u) => (u.id === current.user.id ? nextUser : u));

        return {
          ...current,
          user: nextUser,
          users: nextUsers,
          customSuppliers: nextSuppliers,
          customProducts: [product, ...(current.customProducts || [])],
        };
      });

      notify("Product listed", `${title} is now live on store.pk.`);
      return { ok: true, productId: id };
    }

    function deleteSellerProduct(productId) {
      if (!state.user) return { ok: false, error: "Unauthorized" };
      setState((current) => ({
        ...current,
        customProducts: (current.customProducts || []).filter((item) => {
          if (item.id !== productId) return true;
          return !(current.user.role === "superadmin" || item.ownerUserId === current.user.id);
        }),
      }));
      notify("Product removed", "Your listing was removed from the store.");
      return { ok: true };
    }

    function adminUpdateProduct(productId, input) {
      if (state.user?.role !== "superadmin") return { ok: false, error: "Unauthorized" };
      const title = String(input.title ?? "").trim();
      const category = String(input.category ?? "").trim();
      const unit = String(input.unit ?? "piece").trim() || "piece";
      const moq = Math.max(1, Math.floor(Number(input.moq) || 1));
      const regularPrice = Math.round(Number(input.regularPrice) || 0);
      const salePrice = Math.round(Number(input.salePrice) || regularPrice);
      const leadTimeDays = Math.max(1, Math.floor(Number(input.leadTimeDays) || 7));
      const description = String(input.description ?? "").trim();

      if (title.length < 3) return { ok: false, error: "Enter a product title (min. 3 characters)." };
      if (!category) return { ok: false, error: "Select a product category." };
      if (regularPrice <= 0) return { ok: false, error: "Enter a valid price in PKR." };
      if (salePrice <= 0 || salePrice > regularPrice) {
        return { ok: false, error: "Sale price must be between 1 and regular price." };
      }

      const rawImages = Array.isArray(input.images)
        ? input.images.map((img) => (typeof img === "string" ? img : img?.dataUrl)).filter(Boolean)
        : [];

      const existing =
        (state.customProducts || []).find((item) => item.id === productId) ||
        catalogProducts.find((item) => item.id === productId);
      if (!existing) return { ok: false, error: "Product not found." };

      const prevOverride = (state.productOverrides || {})[productId] || {};
      const base = { ...existing, ...prevOverride };
      const nextImages = rawImages.length > 0 ? rawImages.slice(0, 8) : base.images || [base.image];

      const nextTiers = [{ minQty: moq, price: salePrice }];
      const extraTiers = Array.isArray(base.tiers)
        ? base.tiers.filter((t) => t.minQty > moq && t.price < salePrice)
        : [];
      nextTiers.push(...extraTiers);

      const seoEvaluation = input.seoKeyword || input.seoTitle || input.seoDescription || input.seoTags
        ? evaluateProductListing({
            title,
            category,
            description,
            unit,
            moq,
            price: regularPrice,
            salePrice,
            images: nextImages,
            seoKeyword: input.seoKeyword ?? base.seo?.keyword ?? "",
            seoTitle: input.seoTitle ?? base.seo?.title ?? "",
            seoDescription: input.seoDescription ?? base.seo?.description ?? "",
            seoTags: input.seoTags ?? (base.seo?.tags || []).join(", "),
          })
        : null;

      const updatedFields = {
        title,
        category,
        unit,
        moq,
        regularPrice,
        salePrice,
        tiers: nextTiers,
        leadTimeDays,
        description: description || base.description,
        image: nextImages[0] || base.image,
        images: nextImages,
        ...(seoEvaluation
          ? {
              seoScore: seoEvaluation.score,
              seo: {
                keyword: String(input.seoKeyword ?? base.seo?.keyword ?? "").trim(),
                title: String(input.seoTitle ?? base.seo?.title ?? "").trim(),
                description: String(input.seoDescription ?? base.seo?.description ?? "").trim(),
                tags: seoEvaluation.seoTags,
                slug: seoEvaluation.seoSlug,
                score: seoEvaluation.score,
              },
            }
          : {}),
        updatedAt: new Date().toISOString(),
      };

      setState((current) => {
        const isCustom = (current.customProducts || []).some((item) => item.id === productId);
        return {
          ...current,
          customProducts: isCustom
            ? (current.customProducts || []).map((item) => (item.id === productId ? { ...item, ...updatedFields } : item))
            : current.customProducts,
          productOverrides: isCustom
            ? current.productOverrides
            : { ...(current.productOverrides || {}), [productId]: { ...prevOverride, ...updatedFields } },
        };
      });

      notify("Product updated", `${title} changes saved.`);
      return { ok: true };
    }

    function adminDeleteProduct(productId) {
      if (state.user?.role !== "superadmin") return { ok: false, error: "Unauthorized" };
      setState((current) => {
        const deleted = Array.isArray(current.deletedProductIds) ? current.deletedProductIds : [];
        const nextOverrides = { ...(current.productOverrides || {}) };
        delete nextOverrides[productId];
        return {
          ...current,
          customProducts: (current.customProducts || []).filter((item) => item.id !== productId),
          deletedProductIds: deleted.includes(productId) ? deleted : [...deleted, productId],
          productOverrides: nextOverrides,
          cart: (current.cart || []).filter((line) => line.productId !== productId),
        };
      });
      notify("Product deleted", "Product was removed from the store.");
      return { ok: true };
    }

    function updateEscalation(key, patch) {
      if (state.user?.role !== "superadmin") return { ok: false, error: "Unauthorized" };
      setState((current) => {
        const prev = (current.escalations || {})[key] || {};
        return {
          ...current,
          escalations: {
            ...(current.escalations || {}),
            [key]: {
              ...prev,
              ...patch,
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
      return { ok: true };
    }

    function logEscalationContact({
      key,
      targetRole,
      channel = "in_app",
      message = "",
      buyerUserId = null,
      supplierId = null,
      sellerReason,
      buyerWillingStatus,
      buyerNote,
    }) {
      if (state.user?.role !== "superadmin") return { ok: false, error: "Unauthorized" };
      const text = String(message ?? "").trim();
      const nowIso = new Date().toISOString();

      setState((current) => {
        const prev = (current.escalations || {})[key] || {};
        const prevLogs = Array.isArray(prev.contactLogs) ? prev.contactLogs : [];
        const newLog = text
          ? [
              {
                id: crypto.randomUUID(),
                targetRole,
                channel,
                message: text,
                adminEmail: current.user?.email || SUPERADMIN_EMAIL,
                createdAt: nowIso,
              },
              ...prevLogs,
            ]
          : prevLogs;

        const nextMessages = [...(current.messages || [])];
        if (text && channel === "in_app" && (buyerUserId || supplierId)) {
          nextMessages.push({
            id: crypto.randomUUID(),
            userId: buyerUserId || current.user?.id,
            supplierId: supplierId || "superadmin-escalation",
            productId: null,
            sender: "superadmin",
            targetRole,
            body: `[Superadmin Follow-Up] ${text}`,
            createdAt: nowIso,
          });
        }

        return {
          ...current,
          messages: nextMessages,
          escalations: {
            ...(current.escalations || {}),
            [key]: {
              ...prev,
              ...(sellerReason !== undefined ? { sellerReason } : {}),
              ...(buyerWillingStatus !== undefined ? { buyerWillingStatus } : {}),
              ...(buyerNote !== undefined ? { buyerNote } : {}),
              contactLogs: newLog,
              updatedAt: nowIso,
            },
          },
        };
      });

      notify(
        `Follow-up saved (${targetRole === "seller" ? "Seller" : "Buyer"})`,
        text ? "Message & reason logged in Superadmin escalations." : "Escalation status updated."
      );
      return { ok: true };
    }

    function reopenWillingBuyerRfq({
      key,
      product,
      productId = null,
      category = "",
      quantity = "1",
      city = "",
      phone = "",
      buyerUserId = null,
      buyerName = "Buyer",
      buyerEmail = "",
      details = "",
    }) {
      if (state.user?.role !== "superadmin") return { ok: false, error: "Unauthorized" };
      const now = Date.now();
      const newId = crypto.randomUUID();
      const reopenedRfq = {
        id: newId,
        product,
        productId,
        supplierId: null,
        sellerUserId: null,
        category,
        quantity: String(quantity || 1),
        city,
        phone,
        buyerUserId,
        buyerName,
        buyerEmail,
        details: details || "Re-opened by Superadmin for willing buyer (48h quote window).",
        escalatedFromKey: key,
        status: "open",
        targetWindowHours: 24,
        maxWindowHours: QUOTE_MAX_HOURS,
        createdAt: new Date(now).toISOString(),
        quoteDeadlineAt: new Date(now + QUOTE_MAX_HOURS * 3600 * 1000).toISOString(),
        quotes: [],
      };

      setState((current) => {
        const prev = (current.escalations || {})[key] || {};
        return {
          ...current,
          rfqs: [reopenedRfq, ...(current.rfqs || [])],
          escalations: {
            ...(current.escalations || {}),
            [key]: {
              ...prev,
              buyerWillingStatus: "willing",
              reopenedRfqId: newId,
              resolved: true,
              updatedAt: new Date(now).toISOString(),
            },
          },
        };
      });

      notify("Re-opened for 48h quotes", `${product} sent to all marketplace sellers for the willing buyer.`);
      return { ok: true, rfqId: newId };
    }

    return {
      notify,
      signUp,
      signIn,
      signOut,
      hasAccount,
      resetPassword,
      updateUserRole,
      updateSellerVerification,
      deleteUserAccount,
      upgradeToSeller,
      updateOrderStatus,
      sellerUpdateOrderStatus,
      addToCart,
      setQty,
      removeFromCart,
      placeOrder,
      sendMessage,
      toggleWishlist,
      toggleCompare,
      clearCompare,
      addProductReview,
      addProductQuestion,
      answerProductQuestion,
      setPreferredDelivery,
      postRfq,
      submitSellerQuote,
      acceptSellerQuote,
      applySupplier,
      addSellerProduct,
      deleteSellerProduct,
      adminUpdateProduct,
      adminDeleteProduct,
      updateEscalation,
      logEscalationContact,
      reopenWillingBuyerRfq,
    };
  }, [state]);

  const allProducts = useMemo(() => {
    const deleted = new Set(state.deletedProductIds || []);
    const overrides = state.productOverrides || {};
    return [...(state.customProducts || []), ...catalogProducts]
      .filter((item) => !deleted.has(item.id))
      .map((item) => (overrides[item.id] ? { ...item, ...overrides[item.id] } : item));
  }, [state.customProducts, state.deletedProductIds, state.productOverrides]);
  const allSuppliers = useMemo(
    () => [...(state.customSuppliers || []), ...catalogSuppliers],
    [state.customSuppliers]
  );
  const getSupplierById = useCallback(
    (id) => allSuppliers.find((supplier) => supplier.id === id),
    [allSuppliers]
  );

  const getProductRating = useCallback(
    (productId) => {
      const list = (state.productReviews || []).filter((r) => r.productId === productId);
      if (list.length === 0) return null;
      const avg = list.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / list.length;
      return { average: Math.round(avg * 10) / 10, count: list.length };
    },
    [state.productReviews]
  );

  const wishlistOwnerKey = state.user?.id || "guest";
  const wishlistIds = Array.isArray((state.wishlistByOwner || {})[wishlistOwnerKey])
    ? state.wishlistByOwner[wishlistOwnerKey]
    : [];
  const compareIds = Array.isArray(state.compareIds) ? state.compareIds : [];
  const productReviews = Array.isArray(state.productReviews) ? state.productReviews : [];
  const productQuestions = Array.isArray(state.productQuestions) ? state.productQuestions : [];

  const userCart = state.user ? state.cart.filter((line) => line.userId === state.user.id) : [];
  const value = {
    ...state,
    cart: userCart,
    wishlistIds,
    compareIds,
    productReviews,
    productQuestions,
    preferredShippingMethod: state.preferredShippingMethod || "standard",
    preferredLocation: state.preferredLocation || null,
    allProducts,
    allSuppliers,
    getSupplierById,
    getProductRating,
    ...api,
    recordProductView,
    toast,
    dismissToast: () => setToast(null),
  };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside StoreProvider");
  return value;
}
