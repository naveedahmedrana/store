import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Minus, Plus, ShoppingCart, Trash2, Truck } from "lucide-react";
import PakistanLocationFields from "../components/PakistanLocationFields";
import { Button, Field, Input, Label, RadioGroup, RadioItem, useDocumentTitle } from "../components/ui";
import { inferDistrictFromCity } from "../data/pakistanLocations";
import { PHONE, SHIPPING_OPTIONS, formatRs, getShippingOption, payments, priceForQty, quoteCart } from "../lib";
import { useStore } from "../store";

export default function CartPage() {
  const { cart, user, allProducts, getSupplierById, setQty, removeFromCart, placeOrder, notify } = useStore();
  const quote = quoteCart(cart, allProducts);
  const [errors, setErrors] = useState({});
  const [payment, setPayment] = useState("cod");
  const [shippingMethod, setShippingMethod] = useState("standard");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [district, setDistrict] = useState("");
  const [tehsil, setTehsil] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [placing, setPlacing] = useState(false);
  const navigate = useNavigate();
  useDocumentTitle("Your cart — store.pk");

  useEffect(() => {
    if (!user) return;
    const defaultName = user.fullName || user.companyName || user.email?.split("@")[0] || "";
    const inferredDistrict = user.district || inferDistrictFromCity(user.city) || "";
    setName((prev) => prev || defaultName);
    setEmail((prev) => prev || user.email || "");
    setPhone((prev) => prev || user.phone || "");
    setDistrict((prev) => prev || inferredDistrict);
    setTehsil((prev) => prev || user.tehsil || "");
    setCity((prev) => prev || user.city || "");
    setAddress((prev) => prev || user.address || "");
  }, [user]);

  if (!user) return <Navigate to="/auth?redirect=%2Fcart" replace />;

  const itemsTotal = cart.reduce((sum, line) => {
    const product = allProducts.find((item) => item.id === line.productId);
    if (!product) return sum;
    const unit = line.isSample ? Number(product.samplePrice) || priceForQty(product, 1) : priceForQty(product, line.quantity);
    return sum + unit * line.quantity;
  }, 0);

  const selectedShipping = getShippingOption(shippingMethod);
  const shippingFee = selectedShipping.fee;
  const grandTotal = itemsTotal + shippingFee;

  function clearError(field) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function submit(event) {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedCity = city.trim();
    const trimmedAddress = address.trim();

    const next = {};
    if (trimmedName.length < 2) next.name = "Enter your full name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) next.email = "Enter a valid email address";
    if (!PHONE.test(trimmedPhone)) next.phone = "Enter a Pakistani mobile number, e.g. 0300 1234567";
    if (!district) next.district = "Select your district in Pakistan";
    if (!tehsil) next.tehsil = "Select your tehsil";
    if (trimmedCity.length < 2) next.city = "Select your city";
    if (shippingMethod !== "self_pick" && trimmedAddress.length < 5) {
      next.address = "Enter a delivery address";
    }

    setErrors(next);
    if (Object.keys(next).length || !quote.ok) return;

    setPlacing(true);
    const result = placeOrder(
      {
        name: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        district,
        tehsil,
        city: trimmedCity,
        address: trimmedAddress || (shippingMethod === "self_pick" ? "Self Pick from Supplier" : ""),
        payment,
        shippingMethod: selectedShipping.id,
        shippingLabel: selectedShipping.label,
        shippingFee: selectedShipping.fee,
      },
      quote
    );
    setPlacing(false);
    if (!result.ok) {
      notify("Couldn't place order", result.error);
      return;
    }
    notify("Order placed", `Order ${result.orderNumber} (${formatRs(grandTotal)})`);
    navigate(`/orders?placed=${result.orderNumber}`);
  }

  if (cart.length === 0) {
    return (
      <div className="container-page flex flex-col items-center gap-3 py-24 text-center">
        <ShoppingCart className="size-12 text-muted-foreground" />
        <h1 className="text-2xl font-bold">Your cart is empty</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Browse products to add items here. Already placed an order? Check your orders list.
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <Button asChild variant="cta">
            <Link to="/products">Browse products</Link>
          </Button>
          <Button asChild variant="outline-primary">
            <Link to="/orders">My orders</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page grid gap-8 pt-8 lg:grid-cols-[1fr_400px]">
      <section className="space-y-4">
        <h1 className="text-3xl font-bold">Your cart</h1>
        {cart.map((line) => {
          const product = allProducts.find((item) => item.id === line.productId);
          if (!product) return null;
          const supplier = getSupplierById(product.supplierId);
          const unit = line.isSample
            ? Number(product.samplePrice) || priceForQty(product, 1)
            : priceForQty(product, line.quantity);
          const low = !line.isSample && line.quantity < product.moq;
          const lineOptions = { isSample: Boolean(line.isSample), variant: line.variant || "" };
          const lineKey = `${line.productId}-${line.variant || ""}-${line.isSample ? "sample" : "bulk"}`;
          return (
            <div key={lineKey} className="flex gap-4 rounded-xl border bg-card p-4 shadow-card">
              <img
                src={product.image}
                alt={product.title}
                width={96}
                height={96}
                loading="lazy"
                className="size-24 shrink-0 rounded-lg object-cover"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/product/${product.id}`} className="line-clamp-2 text-sm font-semibold hover:text-primary">
                    {product.title}
                  </Link>
                  {line.isSample && (
                    <span className="rounded-full bg-cta-soft px-2 py-0.5 text-[10px] font-semibold uppercase text-cta">
                      Sample Order
                    </span>
                  )}
                  {line.variant && (
                    <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold text-primary">
                      {line.variant}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {supplier?.name} · {supplier?.city}
                </p>
                {line.oemNote && (
                  <p className="text-xs text-foreground">OEM / Custom note: {line.oemNote}</p>
                )}
                <div className="mt-auto flex flex-wrap items-center gap-3 pt-2">
                  <div className="flex items-center rounded-full border">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      className="p-2 hover:text-primary disabled:opacity-40"
                      disabled={line.quantity <= 1}
                      onClick={() => setQty(product.id, Math.max(1, line.quantity - (line.isSample ? 1 : 10)), lineOptions)}
                    >
                      <Minus className="size-4" />
                    </button>
                    <input
                      key={line.quantity}
                      aria-label="Quantity"
                      type="number"
                      min={1}
                      defaultValue={line.quantity}
                      onBlur={(event) => {
                        const next = Math.max(1, Math.floor(Number(event.target.value) || 1));
                        if (next !== line.quantity) setQty(product.id, next, lineOptions);
                      }}
                      className="w-20 bg-transparent text-center text-sm outline-none"
                    />
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      className="p-2 hover:text-primary"
                      onClick={() => setQty(product.id, line.quantity + (line.isSample ? 1 : 10), lineOptions)}
                    >
                      <Plus className="size-4" />
                    </button>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatRs(unit)} / {line.isSample ? "sample" : product.unit}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeFromCart(product.id, lineOptions)}
                    className="ml-auto flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" /> Remove
                  </button>
                </div>
                {low && (
                  <p className="text-xs text-destructive">
                    Minimum order is {product.moq} {product.unit}s
                  </p>
                )}
              </div>
              <p className="shrink-0 font-display text-lg font-bold">{formatRs(unit * line.quantity)}</p>
            </div>
          );
        })}
      </section>

      <aside className="h-fit space-y-5 rounded-2xl border bg-card p-6 shadow-card">
        <div className="space-y-2 border-b pb-4">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Items subtotal</span>
            <span className="font-semibold text-foreground">{formatRs(itemsTotal)}</span>
          </div>
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Shipping ({selectedShipping.label})</span>
            <span className={`font-semibold ${shippingFee === 0 ? "text-primary" : "text-foreground"}`}>
              {shippingFee === 0 ? "Rs 0 (Self Pick)" : formatRs(shippingFee)}
            </span>
          </div>
          <div className="flex items-baseline justify-between pt-1">
            <h2 className="text-lg font-bold">Order total</h2>
            <p className="font-display text-2xl font-extrabold">{formatRs(grandTotal)}</p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Full name *" error={errors.name}>
            <Input
              name="name"
              autoComplete="name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                clearError("name");
              }}
              placeholder="Your full name"
              required
            />
          </Field>
          <Field label="Email *" error={errors.email}>
            <Input
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                clearError("email");
              }}
              placeholder="you@example.com"
              required
            />
          </Field>
          <Field label="Mobile number *" error={errors.phone}>
            <Input
              name="phone"
              type="tel"
              placeholder="0300 1234567"
              autoComplete="tel"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
                clearError("phone");
              }}
              required
            />
          </Field>

          <PakistanLocationFields
            idPrefix="cart"
            district={district}
            tehsil={tehsil}
            city={city}
            address={address}
            errors={errors}
            addressRequired={shippingMethod !== "self_pick"}
            addressPlaceholder={
              shippingMethod === "self_pick"
                ? "Optional — collecting from supplier hub"
                : "Shop / street / area"
            }
            onDistrictChange={(val) => {
              setDistrict(val);
              clearError("district");
            }}
            onTehsilChange={(val) => {
              setTehsil(val);
              clearError("tehsil");
            }}
            onCityChange={(val) => {
              setCity(val);
              clearError("city");
            }}
            onAddressChange={(val) => {
              setAddress(val);
              clearError("address");
            }}
          />

          <div className="space-y-2">
            <Label className="flex items-center gap-1.5">
              <Truck className="size-4 text-primary" /> Shipping option & charges *
            </Label>
            <RadioGroup value={shippingMethod} className="grid gap-2">
              {SHIPPING_OPTIONS.map((option) => (
                <RadioItem
                  key={option.id}
                  checked={shippingMethod === option.id}
                  onSelect={() => {
                    setShippingMethod(option.id);
                    if (option.id === "self_pick") clearError("address");
                  }}
                >
                  <div className="flex flex-1 items-center justify-between gap-2">
                    <div>
                      <span className="block font-medium text-foreground">{option.label}</span>
                      <span className="block text-[11px] text-muted-foreground">{option.note}</span>
                    </div>
                    <span className={`shrink-0 font-display text-sm font-bold ${option.fee === 0 ? "text-primary" : "text-foreground"}`}>
                      {option.fee === 0 ? "Rs 0" : formatRs(option.fee)}
                    </span>
                  </div>
                </RadioItem>
              ))}
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label>Payment method</Label>
            <RadioGroup value={payment} className="grid grid-cols-2 gap-2">
              {payments.map((method) => (
                <RadioItem key={method.id} checked={payment === method.id} onSelect={() => setPayment(method.id)}>
                  {method.label}
                </RadioItem>
              ))}
            </RadioGroup>
          </div>

          {!quote.ok && <p className="text-xs text-destructive">{quote.error}</p>}
          <Button type="submit" variant="cta" size="xl" className="w-full" disabled={placing || !quote.ok}>
            {placing ? "Placing order…" : `Place order (${formatRs(grandTotal)})`}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            The supplier will confirm your order and payment details by phone.
          </p>
        </form>
      </aside>
    </div>
  );
}
