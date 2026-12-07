import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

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
  productViews: {},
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
    localStorage.setItem(KEY, JSON.stringify(state));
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
      return {
        ...current,
        productViews: {
          ...prevViews,
          [productId]: (prevViews[productId] || 0) + 1,
        },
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
      const user = { id: crypto.randomUUID(), role: "buyer", ...account, email: account.email.trim() };
      setState((current) => ({ ...current, users: [...current.users, user], user }));
      notify("Welcome to store.pk", "Your free account is ready.");
      return { ok: true };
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
    };
  }, [state]);

  const value = { ...state, ...api, recordProductView, toast, dismissToast: () => setToast(null) };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside StoreProvider");
  return value;
}
