import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { products as defaultProducts, suppliers as defaultSuppliers } from "./lib";

const KEY = "storepk-state-v1";
const ADMIN_EMAIL = "admin@store.pk";
const ADMIN_PASS = "admin123";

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

const empty = {
  user: null,
  admin: false,
  users: [],
  cart: [],
  orders: [],
  messages: [],
  rfqs: [],
  applications: [],
  products: defaultProducts,
  suppliers: defaultSuppliers,
};

export function StoreProvider({ children }) {
  const [state, setState] = useState(() => {
    const saved = load() || {};
    return {
      ...empty,
      ...saved,
      products: Array.isArray(saved.products) && saved.products.length ? saved.products : defaultProducts,
      suppliers: Array.isArray(saved.suppliers) && saved.suppliers.length ? saved.suppliers : defaultSuppliers,
    };
  });
  const [toast, setToast] = useState(null);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(timer);
  }, [toast]);

  const api = useMemo(() => {
    function notify(title, description) {
      setToast({ title, description });
    }

    function signUp(account) {
      const exists = state.users.some((user) => user.email.toLowerCase() === account.email.toLowerCase());
      if (exists) return { ok: false, error: "An account with this email already exists." };
      const user = { id: crypto.randomUUID(), ...account };
      setState((current) => ({ ...current, users: [...current.users, user], user }));
      notify("Welcome to store.pk", "Your free account is ready.");
      return { ok: true };
    }

    function signIn(email, password) {
      const user = state.users.find((item) => item.email.toLowerCase() === email.toLowerCase() && item.password === password);
      if (!user) return { ok: false, error: "Email or password is incorrect." };
      setState((current) => ({ ...current, user }));
      notify("Signed in", user.email);
      return { ok: true };
    }

    function signOut() {
      setState((current) => ({ ...current, user: null }));
    }

    function signInAdmin(email, password) {
      if (email.trim().toLowerCase() !== ADMIN_EMAIL || password !== ADMIN_PASS) {
        return { ok: false, error: "Invalid admin email or password." };
      }
      setState((current) => ({ ...current, admin: true }));
      notify("Admin signed in", ADMIN_EMAIL);
      return { ok: true };
    }

    function signOutAdmin() {
      setState((current) => ({ ...current, admin: false }));
      notify("Signed out of Admin");
    }

    function resetPassword(email, password) {
      const index = state.users.findIndex((user) => user.email.toLowerCase() === email.toLowerCase());
      if (index === -1) return { ok: false, error: "We couldn't find an account with that email." };
      setState((current) => {
        const users = current.users.map((user, i) => (i === index ? { ...user, password } : user));
        const user = current.user?.email.toLowerCase() === email.toLowerCase() ? { ...current.user, password } : current.user;
        return { ...current, users, user };
      });
      notify("Password updated", "You can sign in with your new password.");
      return { ok: true };
    }

    function addToCart(productId, quantity) {
      setState((current) => {
        const existing = current.cart.find((line) => line.productId === productId);
        const cart = existing
          ? current.cart.map((line) => (line.productId === productId ? { ...line, quantity: line.quantity + quantity } : line))
          : [...current.cart, { productId, quantity }];
        return { ...current, cart };
      });
    }

    function setQty(productId, quantity) {
      setState((current) => ({
        ...current,
        cart: current.cart.map((line) => (line.productId === productId ? { ...line, quantity: Math.max(1, quantity) } : line)),
      }));
    }

    function removeFromCart(productId) {
      setState((current) => ({ ...current, cart: current.cart.filter((line) => line.productId !== productId) }));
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
        cart: [],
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

    function updateOrderStatus(orderId, status) {
      setState((current) => ({
        ...current,
        orders: current.orders.map((order) => (order.id === orderId ? { ...order, status } : order)),
      }));
      notify("Order updated", `Status set to ${status}`);
    }

    function sendMessage({ supplierId, productId, body, userId, sender = "buyer" }) {
      const targetUserId = userId || state.user?.id;
      if (!targetUserId) return { ok: false, error: "Please sign in first" };
      const text = body.trim();
      if (!text) return { ok: false, error: "Message is empty" };
      if (text.length > 2000) return { ok: false, error: "Message is too long (max 2000 characters)" };
      const message = {
        id: crypto.randomUUID(),
        userId: targetUserId,
        supplierId,
        productId: productId || null,
        sender,
        body: text,
        createdAt: new Date().toISOString(),
      };
      setState((current) => ({ ...current, messages: [...current.messages, message] }));
      return { ok: true };
    }

    function postRfq(rfq) {
      setState((current) => ({
        ...current,
        rfqs: [{ id: crypto.randomUUID(), status: "open", ...rfq, createdAt: new Date().toISOString() }, ...current.rfqs],
      }));
    }

    function updateRfqStatus(rfqId, status) {
      setState((current) => ({
        ...current,
        rfqs: current.rfqs.map((rfq) => (rfq.id === rfqId ? { ...rfq, status } : rfq)),
      }));
      notify("RFQ updated", `Status set to ${status}`);
    }

    function applySupplier(application) {
      setState((current) => ({
        ...current,
        applications: [
          { id: crypto.randomUUID(), status: "pending", ...application, createdAt: new Date().toISOString() },
          ...current.applications,
        ],
      }));
    }

    function reviewApplication(appId, status) {
      setState((current) => {
        const app = current.applications.find((item) => item.id === appId);
        let suppliers = current.suppliers;
        if (app && status === "approved") {
          const slug = app.company_name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "") || `supplier-${Date.now()}`;
          const exists = suppliers.some((s) => s.id === slug || s.name.toLowerCase() === app.company_name.trim().toLowerCase());
          if (!exists) {
            suppliers = [
              {
                id: slug,
                name: app.company_name.trim(),
                city: app.city,
                years: 1,
                verified: true,
                responseRate: 95,
                rating: 4.8,
              },
              ...suppliers,
            ];
          }
        }
        return {
          ...current,
          suppliers,
          applications: current.applications.map((item) => (item.id === appId ? { ...item, status } : item)),
        };
      });
      notify("Application updated", status === "approved" ? "Supplier approved and added to catalog." : "Application rejected.");
    }

    function saveProduct(product) {
      setState((current) => {
        const exists = current.products.some((item) => item.id === product.id);
        const products = exists
          ? current.products.map((item) => (item.id === product.id ? product : item))
          : [product, ...current.products];
        return { ...current, products };
      });
      notify("Product saved", product.title);
    }

    function deleteProduct(productId) {
      setState((current) => ({
        ...current,
        products: current.products.filter((item) => item.id !== productId),
        cart: current.cart.filter((line) => line.productId !== productId),
      }));
      notify("Product deleted");
    }

    function toggleSupplierVerified(supplierId) {
      setState((current) => ({
        ...current,
        suppliers: current.suppliers.map((s) => (s.id === supplierId ? { ...s, verified: !s.verified } : s)),
      }));
      notify("Supplier verification updated");
    }

    function addSupplier(supplier) {
      setState((current) => ({
        ...current,
        suppliers: [supplier, ...current.suppliers],
      }));
      notify("Supplier added", supplier.name);
    }

    function resetCatalogDefaults() {
      setState((current) => ({
        ...current,
        products: defaultProducts,
        suppliers: defaultSuppliers,
      }));
      notify("Catalog restored", "Default products and suppliers restored.");
    }

    return {
      notify,
      signUp,
      signIn,
      signOut,
      signInAdmin,
      signOutAdmin,
      resetPassword,
      addToCart,
      setQty,
      removeFromCart,
      placeOrder,
      updateOrderStatus,
      sendMessage,
      postRfq,
      updateRfqStatus,
      applySupplier,
      reviewApplication,
      saveProduct,
      deleteProduct,
      toggleSupplierVerified,
      addSupplier,
      resetCatalogDefaults,
    };
  }, [state]);

  const value = { ...state, ...api, toast, dismissToast: () => setToast(null) };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside StoreProvider");
  return value;
}
