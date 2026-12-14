import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { products as catalogProducts, suppliers as catalogSuppliers } from "./lib";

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
  applications: [],
  customProducts: [],
  customSuppliers: [],
  productViews: {},
  productViewLogs: [],
  superadminConfigured: false,
};

function initState() {
  const merged = { ...empty, ...(load() || {}) };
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
          city: account.city?.trim() || "Pakistan",
          idCardDoc: account.idCardDoc,
          visitingCardDoc: account.visitingCardDoc,
          createdAt: new Date().toISOString(),
        };
        const supplier = {
          id: supplierId,
          ownerUserId: userId,
          name: companyName,
          city: user.city,
          verified: true,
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
        notify("Seller account created", "You can now list your wholesale products on store.pk.");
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

    function updateOrderStatus(orderId, status) {
      if (state.user?.role !== "superadmin") return { ok: false, error: "Unauthorized" };
      setState((current) => ({
        ...current,
        orders: current.orders.map((order) => (order.id === orderId ? { ...order, status } : order)),
      }));
      notify("Order updated", `Status set to ${status}.`);
      return { ok: true };
    }

    function addToCart(productId, quantity) {
      if (!state.user) return { ok: false, error: "Please sign in first" };
      setState((current) => {
        if (!current.user) return current;
        const userId = current.user.id;
        const existing = current.cart.find((line) => line.userId === userId && line.productId === productId);
        const cart = existing
          ? current.cart.map((line) =>
              line.userId === userId && line.productId === productId
                ? { ...line, quantity: line.quantity + quantity }
                : line
            )
          : [...current.cart, { userId, productId, quantity }];
        return { ...current, cart };
      });
      return { ok: true };
    }

    function setQty(productId, quantity) {
      if (!state.user) return;
      setState((current) => {
        if (!current.user) return current;
        const userId = current.user.id;
        return {
          ...current,
          cart: current.cart.map((line) =>
            line.userId === userId && line.productId === productId ? { ...line, quantity: Math.max(1, quantity) } : line
          ),
        };
      });
    }

    function removeFromCart(productId) {
      if (!state.user) return;
      setState((current) => {
        if (!current.user) return current;
        const userId = current.user.id;
        return {
          ...current,
          cart: current.cart.filter((line) => !(line.userId === userId && line.productId === productId)),
        };
      });
    }

    function placeOrder(details, quote) {
      if (!state.user) return { ok: false, error: "Please sign in first" };
      const orderNumber = `PK${Date.now().toString().slice(-8)}`;
      const order = {
        id: crypto.randomUUID(),
        orderNumber,
        userId: state.user.id,
        status: "pending",
        total: quote.total,
        deliveryCity: details.city,
        address: details.address,
        phone: details.phone,
        name: details.name,
        paymentMethod: details.payment,
        createdAt: new Date().toISOString(),
        items: quote.lines,
      };
      setState((current) => ({
        ...current,
        orders: [order, ...current.orders],
        cart: current.cart.filter((line) => line.userId !== current.user?.id),
        user: {
          ...current.user,
          fullName: current.user.fullName || details.name,
          phone: details.phone,
          city: details.city,
          address: details.address,
        },
      }));
      return { ok: true, orderNumber };
    }

    function sendMessage({ supplierId, productId, body }) {
      if (!state.user) return { ok: false, error: "Please sign in first" };
      const text = body.trim();
      if (!text) return { ok: false, error: "Message is empty" };
      if (text.length > 2000) return { ok: false, error: "Message is too long (max 2000 characters)" };
      const message = {
        id: crypto.randomUUID(),
        userId: state.user.id,
        supplierId,
        productId: productId || null,
        sender: "buyer",
        body: text,
        createdAt: new Date().toISOString(),
      };
      setState((current) => ({ ...current, messages: [...current.messages, message] }));
      return { ok: true };
    }

    function postRfq(rfq) {
      setState((current) => ({ ...current, rfqs: [...current.rfqs, { id: crypto.randomUUID(), ...rfq, createdAt: new Date().toISOString() }] }));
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
      const unit = String(input.unit ?? "piece").trim() || "piece";
      const moq = Math.max(1, Math.floor(Number(input.moq) || 1));
      const price = Math.max(1, Math.round(Number(input.price) || 0));
      const leadTimeDays = Math.max(1, Math.floor(Number(input.leadTimeDays) || 7));
      const description = String(input.description ?? "").trim();

      if (title.length < 3) return { ok: false, error: "Enter a product title (min. 3 characters)." };
      if (!category) return { ok: false, error: "Select a product category." };
      if (price <= 0) return { ok: false, error: "Enter a valid wholesale price in PKR." };

      const tiers = [{ minQty: moq, price }];
      const bulkMinQty = Math.floor(Number(input.bulkMinQty) || 0);
      const bulkPrice = Math.round(Number(input.bulkPrice) || 0);
      if (bulkMinQty > moq && bulkPrice > 0 && bulkPrice < price) {
        tiers.push({ minQty: bulkMinQty, price: bulkPrice });
      }

      const supplierId = state.user.supplierId || `seller-${state.user.id.slice(0, 8)}`;
      const slug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 32);
      const id = `${slug || "product"}-${crypto.randomUUID().slice(0, 6)}`;

      const product = {
        id,
        title,
        category,
        image: input.image || "/assets/hero-warehouse.jpg",
        supplierId,
        ownerUserId: state.user.id,
        unit,
        moq,
        tiers,
        sold: 0,
        leadTimeDays,
        specs: {
          ...(input.material?.trim() ? { Material: input.material.trim() } : {}),
          ...(input.origin?.trim() ? { Origin: input.origin.trim() } : {}),
          ...(input.packaging?.trim() ? { Packaging: input.packaging.trim() } : {}),
          Supplier: state.user.companyName || state.user.fullName || "Verified Wholesaler",
        },
        description: description || `${title} supplied directly by ${state.user.companyName || state.user.fullName}.`,
        createdAt: new Date().toISOString(),
      };

      setState((current) => {
        const existingSuppliers = current.customSuppliers || [];
        const hasSupplier =
          existingSuppliers.some((s) => s.id === supplierId) ||
          catalogSuppliers.some((s) => s.id === supplierId);
        const nextSuppliers = hasSupplier
          ? existingSuppliers
          : [
              {
                id: supplierId,
                ownerUserId: current.user.id,
                name: current.user.companyName || current.user.fullName || "Verified Wholesaler",
                city: current.user.city || "Pakistan",
                verified: true,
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

    return {
      notify,
      signUp,
      signIn,
      signOut,
      hasAccount,
      resetPassword,
      updateUserRole,
      updateOrderStatus,
      addToCart,
      setQty,
      removeFromCart,
      placeOrder,
      sendMessage,
      postRfq,
      applySupplier,
      addSellerProduct,
      deleteSellerProduct,
    };
  }, [state]);

  const allProducts = useMemo(
    () => [...(state.customProducts || []), ...catalogProducts],
    [state.customProducts]
  );
  const allSuppliers = useMemo(
    () => [...(state.customSuppliers || []), ...catalogSuppliers],
    [state.customSuppliers]
  );
  const getSupplierById = useCallback(
    (id) => allSuppliers.find((supplier) => supplier.id === id),
    [allSuppliers]
  );

  const userCart = state.user ? state.cart.filter((line) => line.userId === state.user.id) : [];
  const value = {
    ...state,
    cart: userCart,
    allProducts,
    allSuppliers,
    getSupplierById,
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
