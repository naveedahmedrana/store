import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CircleCheck,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  Truck,
} from "lucide-react";
import PakistanLocationFields from "../components/PakistanLocationFields";
import { Button, Field, Input, Label, RadioGroup, RadioItem, Textarea, useDocumentTitle } from "../components/ui";
import { inferDistrictFromCity } from "../data/pakistanLocations";
import {
  PHONE,
  SHIPPING_OPTIONS,
  formatRs,
  getShippingOption,
  payments,
  priceForQty,
  quoteCart,
  sanitizeMobileInput,
} from "../lib";
import { useStore } from "../store";

export default function CartPage() {
  const {
    cart,
    user,
    allProducts,
    getSupplierById,
    preferredShippingMethod,
    preferredLocation,
    setQty,
    removeFromCart,
    placeOrder,
    notify,
  } = useStore();
  const quote = quoteCart(cart, allProducts);
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState({});
  const [payment, setPayment] = useState("cod");
  const [shippingMethod, setShippingMethod] = useState(preferredShippingMethod || "standard");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [altPhone, setAltPhone] = useState("");
  const [showAltPhone, setShowAltPhone] = useState(false);
  const [walletPhone, setWalletPhone] = useState("");
  const [district, setDistrict] = useState("");
  const [tehsil, setTehsil] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [placing, setPlacing] = useState(false);
  const [placedOrderInfo, setPlacedOrderInfo] = useState(null);
  useDocumentTitle("Your cart — store.pk");

  useEffect(() => {
    if (preferredShippingMethod) {
      setShippingMethod(preferredShippingMethod);
    }
  }, [preferredShippingMethod]);

  useEffect(() => {
    if (!user) return;
    const defaultName = user.fullName || user.companyName || user.email?.split("@")[0] || "";
    const resolvedCity = preferredLocation?.city || user.city || "";
    const resolvedDistrict = preferredLocation?.district || user.district || inferDistrictFromCity(resolvedCity) || "";
    const resolvedTehsil = preferredLocation?.tehsil || user.tehsil || "";
    const resolvedAddress = preferredLocation?.address || user.address || "";
    setName((prev) => prev || defaultName);
    setEmail((prev) => prev || user.email || "");
    setPhone((prev) => prev || user.phone || "");
    if (user.altPhone) {
      setAltPhone((prev) => prev || user.altPhone);
      setShowAltPhone(true);
    }
    setDistrict((prev) => prev || resolvedDistrict);
    setTehsil((prev) => prev || resolvedTehsil);
    setCity((prev) => prev || resolvedCity);
    setAddress((prev) => prev || resolvedAddress);
  }, [user, preferredLocation]);

  useEffect(() => {
    if (phone && !walletPhone) {
      setWalletPhone(phone);
    }
  }, [phone, walletPhone]);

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
  const needsWalletNumber = payment === "jazzcash" || payment === "easypaisa";

  function clearError(field) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function validateStep1() {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedAltPhone = altPhone.trim();
    const trimmedCity = city.trim();
    const trimmedAddress = address.trim();

    const next = {};
    if (trimmedName.length < 2) next.name = "Enter your full name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) next.email = "Enter a valid email address";
    if (!PHONE.test(trimmedPhone)) next.phone = "Enter an 11-digit mobile number, e.g. 03001234567";
    if (showAltPhone && trimmedAltPhone && !PHONE.test(trimmedAltPhone)) {
      next.altPhone = "Enter an 11-digit alternate mobile number, e.g. 03217654321";
    }
    if (!district) next.district = "Select your district in Pakistan";
    if (!tehsil) next.tehsil = "Select your tehsil";
    if (trimmedCity.length < 2) next.city = "Select your city";
    if (shippingMethod !== "self_pick" && trimmedAddress.length < 5) {
      next.address = "Enter a delivery address";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleNextStep(event) {
    event.preventDefault();
    if (!validateStep1() || !quote.ok) return;
    if (!walletPhone && phone.trim()) {
      setWalletPhone(phone.trim());
    }
    setStep(2);
  }

  function handleConfirmOrder(event) {
    event.preventDefault();
    if (!validateStep1() || !quote.ok) {
      setStep(1);
      return;
    }

    const trimmedWallet = walletPhone.trim();
    if (needsWalletNumber && !PHONE.test(trimmedWallet)) {
      setErrors((prev) => ({
        ...prev,
        walletPhone: "Enter an 11-digit JazzCash / Easypaisa number, e.g. 03001234567",
      }));
      return;
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedAltPhone = showAltPhone ? altPhone.trim() : "";
    const trimmedCity = city.trim();
    const trimmedAddress = address.trim();

    setPlacing(true);
    const result = placeOrder(
      {
        name: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        altPhone: trimmedAltPhone,
        walletPhone: needsWalletNumber ? trimmedWallet : "",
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

    const paymentLabel = payments.find((item) => item.id === payment)?.label || payment;
    setPlacedOrderInfo({
      orderNumber: result.orderNumber,
      total: grandTotal,
      phone: trimmedPhone,
      altPhone: trimmedAltPhone,
      walletPhone: needsWalletNumber ? trimmedWallet : "",
      city: trimmedCity,
      address: trimmedAddress || (shippingMethod === "self_pick" ? "Self Pick from Supplier" : ""),
      shippingLabel: selectedShipping.label,
      paymentLabel,
    });
    setStep(3);
    notify("Order placed", `Order ${result.orderNumber} (${formatRs(grandTotal)})`);
  }

  if (placedOrderInfo && step === 3) {
    return (
      <div className="container-page py-14">
        <div className="mx-auto max-w-2xl space-y-6 rounded-2xl border bg-card p-8 shadow-card">
          <div className="flex items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
              <CircleCheck className="size-7" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">Step 3 of 3 · Order Confirmed</p>
              <h1 className="mt-1 text-2xl font-bold">Order {placedOrderInfo.orderNumber} placed</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                The supplier has 24–48 hours to confirm dispatch and contact you on your mobile number.
              </p>
            </div>
          </div>

          <div className="grid gap-3 rounded-xl border bg-muted/40 p-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted-foreground">Primary mobile no.</p>
              <p className="font-semibold text-foreground">{placedOrderInfo.phone}</p>
            </div>
            {placedOrderInfo.altPhone && (
              <div>
                <p className="text-xs text-muted-foreground">Alternate / WhatsApp mobile no.</p>
                <p className="font-semibold text-foreground">{placedOrderInfo.altPhone}</p>
              </div>
            )}
            <div>
              <p className="text-xs text-muted-foreground">Payment method</p>
              <p className="font-semibold text-foreground">
                {placedOrderInfo.paymentLabel}
                {placedOrderInfo.walletPhone ? ` (${placedOrderInfo.walletPhone})` : ""}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Delivery & Shipping</p>
              <p className="font-semibold text-foreground">
                {placedOrderInfo.city} · {placedOrderInfo.shippingLabel}
              </p>
            </div>
            {placedOrderInfo.address && (
              <div className="sm:col-span-2">
                <p className="text-xs text-muted-foreground">Delivery address</p>
                <p className="whitespace-pre-wrap break-words font-semibold text-foreground">{placedOrderInfo.address}</p>
              </div>
            )}
            <div className="sm:col-span-2 flex items-baseline justify-between border-t pt-3">
              <span className="font-semibold text-muted-foreground">Grand total</span>
              <span className="font-display text-2xl font-extrabold text-foreground">
                {formatRs(placedOrderInfo.total)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button asChild variant="cta" size="lg">
              <Link to={`/orders?placed=${placedOrderInfo.orderNumber}`}>
                Track in My Orders <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="outline-primary" size="lg">
              <Link to="/products">Continue sourcing</Link>
            </Button>
          </div>
        </div>
      </div>
    );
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
                      onClick={() => setQty(product.id, Math.max(1, line.quantity - 1), lineOptions)}
                    >
                      <Minus className="size-4" />
                    </button>
                    <input
                      key={line.quantity}
                      aria-label="Quantity"
                      type="number"
                      min={1}
                      step={1}
                      defaultValue={line.quantity}
                      onKeyDown={(event) => {
                        if (["-", "+", "e", "E", "."].includes(event.key)) event.preventDefault();
                      }}
                      onChange={(event) => {
                        const raw = event.target.value;
                        if (raw === "") return;
                        const parsed = Number.parseInt(raw.replace(/[^0-9]/g, ""), 10);
                        if (!parsed || parsed < 1) {
                          event.target.value = "1";
                        }
                      }}
                      onBlur={(event) => {
                        const next = Math.max(1, Math.floor(Number(event.target.value) || 1));
                        event.target.value = String(next);
                        if (next !== line.quantity) setQty(product.id, next, lineOptions);
                      }}
                      className="w-20 bg-transparent text-center text-sm outline-none"
                    />
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      className="p-2 hover:text-primary"
                      onClick={() => setQty(product.id, line.quantity + 1, lineOptions)}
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
              </div>
              <p className="shrink-0 font-display text-lg font-bold">{formatRs(unit * line.quantity)}</p>
            </div>
          );
        })}
      </section>

      <aside className="h-fit space-y-5 rounded-2xl border bg-card p-6 shadow-card">
        <div className="space-y-3 border-b pb-4">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/60 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`rounded-lg px-3 py-2 text-center transition-colors ${
                step === 1 ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              1. Delivery & Mobile
            </button>
            <button
              type="button"
              onClick={() => {
                if (step === 2) return;
                if (validateStep1() && quote.ok) setStep(2);
              }}
              className={`rounded-lg px-3 py-2 text-center transition-colors ${
                step === 2 ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              2. Payment & Confirm
            </button>
          </div>

          <div className="space-y-1.5 pt-1">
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
        </div>

        {step === 1 ? (
          <form onSubmit={handleNextStep} className="space-y-4" noValidate>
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

            <div className="space-y-2 rounded-xl border bg-muted/40 p-3">
              <Field label="Mobile number (11 digits) *" error={errors.phone}>
                <Input
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="03001234567"
                  autoComplete="tel"
                  value={phone}
                  onChange={(event) => {
                    setPhone(sanitizeMobileInput(event.target.value));
                    clearError("phone");
                  }}
                  required
                />
              </Field>
              <p className="text-[11px] text-muted-foreground">Enter 11-digit mobile number (e.g. 03001234567).</p>
              {!showAltPhone ? (
                <button
                  type="button"
                  onClick={() => setShowAltPhone(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                >
                  <Plus className="size-3.5" /> Add alternate / WhatsApp mobile number
                </button>
              ) : (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="cart-alt-phone" className="text-xs">
                      Alternate / WhatsApp mobile no. (11 digits, optional)
                    </Label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAltPhone(false);
                        setAltPhone("");
                        clearError("altPhone");
                      }}
                      className="text-xs text-muted-foreground hover:text-destructive"
                    >
                      Remove
                    </button>
                  </div>
                  <Input
                    id="cart-alt-phone"
                    name="altPhone"
                    type="tel"
                    inputMode="tel"
                    placeholder="03217654321"
                    value={altPhone}
                    onChange={(event) => {
                      setAltPhone(sanitizeMobileInput(event.target.value));
                      clearError("altPhone");
                    }}
                  />
                  {errors.altPhone && <p className="text-xs text-destructive">{errors.altPhone}</p>}
                </div>
              )}
            </div>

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
                  ? "Optional — collecting from supplier hub (unlimited characters)"
                  : "Type full shop / factory / street / house / area address (unlimited characters)"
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
                      <span
                        className={`shrink-0 font-display text-sm font-bold ${
                          option.fee === 0 ? "text-primary" : "text-foreground"
                        }`}
                      >
                        {option.fee === 0 ? "Rs 0" : formatRs(option.fee)}
                      </span>
                    </div>
                  </RadioItem>
                ))}
              </RadioGroup>
            </div>

            {!quote.ok && <p className="text-xs text-destructive">{quote.error}</p>}
            <Button type="submit" variant="cta" size="xl" className="w-full" disabled={!quote.ok}>
              Next step: Payment & Confirm <ArrowRight className="size-4" />
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Review your mobile number and choose payment on the next step.
            </p>
          </form>
        ) : (
          <form onSubmit={handleConfirmOrder} className="space-y-4" noValidate>
            <div className="space-y-2 rounded-xl border bg-muted/40 p-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground">Delivery summary</span>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  <ArrowLeft className="size-3.5" /> Edit details
                </button>
              </div>
              <p className="text-muted-foreground">
                <span className="font-medium text-foreground">{name.trim()}</span> ·{" "}
                {[city, tehsil, district].filter(Boolean).join(", ")}
              </p>
              <p className="text-muted-foreground">Shipping: {selectedShipping.label}</p>
              <div className="space-y-1 pt-1">
                <Label htmlFor="step2-address" className="text-xs">
                  Delivery address {shippingMethod !== "self_pick" ? "*" : "(optional)"}
                </Label>
                <Textarea
                  id="step2-address"
                  name="step2Address"
                  rows={2}
                  value={address}
                  onChange={(event) => {
                    setAddress(event.target.value);
                    clearError("address");
                  }}
                  placeholder="Type complete address (unlimited characters)"
                />
                <p className="text-[11px] text-muted-foreground">Unlimited characters allowed.</p>
                {errors.address && <p className="text-xs text-destructive">{errors.address}</p>}
              </div>
            </div>

            <div className="space-y-3 rounded-xl border bg-muted/40 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Phone className="size-3.5 text-primary" /> Contact Mobile Number (11 digits)
              </div>
              <Field label="Primary mobile number (11 digits) *" error={errors.phone}>
                <Input
                  name="step2Phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="03001234567"
                  value={phone}
                  onChange={(event) => {
                    setPhone(sanitizeMobileInput(event.target.value));
                    clearError("phone");
                  }}
                  required
                />
              </Field>
              {!showAltPhone ? (
                <button
                  type="button"
                  onClick={() => setShowAltPhone(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                >
                  <Plus className="size-3.5" /> Add another mobile number (optional)
                </button>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="step2-alt-phone" className="text-xs">
                      Alternate / WhatsApp mobile no. (11 digits)
                    </Label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAltPhone(false);
                        setAltPhone("");
                        clearError("altPhone");
                      }}
                      className="text-xs text-muted-foreground hover:text-destructive"
                    >
                      Remove
                    </button>
                  </div>
                  <Input
                    id="step2-alt-phone"
                    name="step2AltPhone"
                    type="tel"
                    inputMode="tel"
                    placeholder="03217654321"
                    value={altPhone}
                    onChange={(event) => {
                      setAltPhone(sanitizeMobileInput(event.target.value));
                      clearError("altPhone");
                    }}
                  />
                  {errors.altPhone && <p className="text-xs text-destructive">{errors.altPhone}</p>}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Payment method *</Label>
              <RadioGroup value={payment} className="grid grid-cols-2 gap-2">
                {payments.map((method) => (
                  <RadioItem
                    key={method.id}
                    checked={payment === method.id}
                    onSelect={() => {
                      setPayment(method.id);
                      clearError("walletPhone");
                    }}
                  >
                    {method.label}
                  </RadioItem>
                ))}
              </RadioGroup>
            </div>

            {needsWalletNumber && (
              <div className="space-y-2 rounded-xl border border-primary bg-primary-soft p-3">
                <Field
                  label={`${payment === "jazzcash" ? "JazzCash" : "Easypaisa"} Mobile Account No. (11 digits) *`}
                  error={errors.walletPhone}
                >
                  <Input
                    name="walletPhone"
                    type="tel"
                    inputMode="tel"
                    placeholder="03001234567"
                    value={walletPhone}
                    onChange={(event) => {
                      setWalletPhone(sanitizeMobileInput(event.target.value));
                      clearError("walletPhone");
                    }}
                    required
                  />
                </Field>
                <p className="text-[11px] text-muted-foreground">
                  The supplier will send the payment request / account IBAN to this mobile number after confirming stock.
                </p>
              </div>
            )}

            {payment === "bank" && (
              <div className="rounded-xl border bg-muted/40 p-3 text-xs text-muted-foreground">
                Bank IBAN & invoice details will be shared by the verified supplier on your mobile number and WhatsApp within 24 hours.
              </div>
            )}

            {payment === "cod" && (
              <div className="flex items-start gap-2 rounded-xl border bg-muted/40 p-3 text-xs text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>Pay in cash on delivery. The courier or supplier will call {phone || "your mobile no."} before arrival.</span>
              </div>
            )}

            {!quote.ok && <p className="text-xs text-destructive">{quote.error}</p>}
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="xl" className="shrink-0" onClick={() => setStep(1)}>
                <ArrowLeft className="size-4" /> Back
              </Button>
              <Button type="submit" variant="cta" size="xl" className="flex-1" disabled={placing || !quote.ok}>
                {placing ? "Placing order…" : `Confirm order (${formatRs(grandTotal)})`}
              </Button>
            </div>
            <p className="text-center text-xs text-muted-foreground">
              The supplier will confirm your order and payment details by phone.
            </p>
          </form>
        )}
      </aside>
    </div>
  );
}
