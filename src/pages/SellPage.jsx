import { useState } from "react";
import { Link } from "react-router-dom";
import {
  BadgeCheck,
  Building2,
  CircleCheck,
  ExternalLink,
  ImagePlus,
  MessageSquare,
  PackagePlus,
  Store,
  Trash2,
  Users,
} from "lucide-react";
import { Button, FeatureGrid, Field, Input, PageHero, Textarea, useDocumentTitle } from "../components/ui";
import { PHONE, categories, categoryBySlug, formatRs, priceRange, readUploadFile } from "../lib";
import { useStore } from "../store";

export default function SellPage() {
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);
  const [productImage, setProductImage] = useState(null);
  const [productErrors, setProductErrors] = useState({});
  const [formKey, setFormKey] = useState(0);
  const { user, allProducts, applySupplier, addSellerProduct, deleteSellerProduct, notify } = useStore();
  const isSeller = user && (user.role === "seller" || user.role === "superadmin");
  useDocumentTitle(isSeller ? "Seller Product Dashboard — store.pk" : "Become a supplier — store.pk");

  async function handleProductPhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await readUploadFile(file);
      setProductImage(uploaded);
    } catch {
      notify("Upload failed", "Could not read that image. Please choose another photo.");
    }
  }

  function submitProduct(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const next = {};
    if (!data.title || String(data.title).trim().length < 3) next.title = "Enter a product title (min. 3 characters)";
    if (!data.category) next.category = "Select a category";
    if (!Number(data.price) || Number(data.price) <= 0) next.price = "Enter wholesale price in PKR";
    if (!Number(data.moq) || Number(data.moq) < 1) next.moq = "Enter minimum order quantity (at least 1)";
    setProductErrors(next);
    if (Object.keys(next).length) return;

    const result = addSellerProduct({
      title: data.title,
      category: data.category,
      unit: data.unit,
      moq: data.moq,
      price: data.price,
      bulkMinQty: data.bulkMinQty,
      bulkPrice: data.bulkPrice,
      leadTimeDays: data.leadTimeDays,
      material: data.material,
      origin: data.origin,
      packaging: data.packaging,
      description: data.description,
      image: productImage?.dataUrl || "",
    });
    if (!result.ok) {
      notify("Couldn't list product", result.error);
      return;
    }
    setProductImage(null);
    setProductErrors({});
    setFormKey((k) => k + 1);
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

  if (isSeller) {
    const myProducts =
      user.role === "superadmin"
        ? allProducts.filter((item) => Boolean(item.ownerUserId))
        : allProducts.filter((item) => item.ownerUserId === user.id);

    return (
      <div className="container-page space-y-8 pt-8">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-6 shadow-card">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold md:text-3xl">{user.companyName || user.fullName || "Wholesaler Store"}</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-0.5 text-xs font-semibold text-primary">
                <BadgeCheck className="size-3.5" /> Wholesaler / Seller
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              {user.email} {user.phone ? `· ${user.phone}` : ""} {user.city ? `· ${user.city}` : ""}
            </p>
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

        <div className="grid gap-8 lg:grid-cols-2">
          <section className="rounded-2xl border bg-card p-6 shadow-card">
            <form key={formKey} onSubmit={submitProduct} className="space-y-4" noValidate>
              <div className="flex items-center gap-2">
                <PackagePlus className="size-5 text-cta" />
                <h2 className="text-xl font-bold">List a new wholesale product</h2>
              </div>
              <p className="text-sm text-muted-foreground">
                Add your product details below to publish it immediately on store.pk.
              </p>

              <Field label="Product title" error={productErrors.title}>
                <Input name="title" placeholder="e.g. Export Quality Cotton Bedsheet Set" />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Category" error={productErrors.category}>
                  <select
                    name="category"
                    defaultValue=""
                    className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:border-primary"
                  >
                    <option value="" disabled>Select category</option>
                    {categories.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>{cat.name}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Unit (e.g. piece, set, kg, box)">
                  <Input name="unit" defaultValue="piece" placeholder="piece" />
                </Field>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <Field label="MOQ" error={productErrors.moq}>
                  <Input name="moq" type="number" min="1" defaultValue="10" />
                </Field>
                <Field label="Wholesale price (PKR)" error={productErrors.price}>
                  <Input name="price" type="number" min="1" placeholder="1250" />
                </Field>
                <Field label="Lead time (days)">
                  <Input name="leadTimeDays" type="number" min="1" defaultValue="7" />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Bulk tier min. qty (optional)">
                  <Input name="bulkMinQty" type="number" min="2" placeholder="e.g. 100" />
                </Field>
                <Field label="Bulk tier price PKR (optional)">
                  <Input name="bulkPrice" type="number" min="1" placeholder="e.g. 1050" />
                </Field>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="seller-product-photo" className="text-sm font-medium leading-none">
                  Product photo
                </label>
                <label
                  htmlFor="seller-product-photo"
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border border-dashed p-3 text-sm transition-colors hover:border-primary ${
                    productImage ? "border-primary bg-primary-soft" : "border-input bg-muted"
                  }`}
                >
                  {productImage?.dataUrl ? (
                    <img src={productImage.dataUrl} alt="Product preview" className="size-14 shrink-0 rounded-lg border object-cover" />
                  ) : (
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-card text-primary">
                      <ImagePlus className="size-5" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">
                      {productImage ? productImage.name : "Upload product photo"}
                    </p>
                    <p className="text-xs text-muted-foreground">JPG or PNG recommended</p>
                  </div>
                  <input id="seller-product-photo" type="file" accept="image/*" className="sr-only" onChange={handleProductPhoto} />
                </label>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <Field label="Material (optional)">
                  <Input name="material" placeholder="e.g. 100% Cotton" />
                </Field>
                <Field label="Origin (optional)">
                  <Input name="origin" defaultValue={user.city || "Pakistan"} placeholder="Faisalabad" />
                </Field>
                <Field label="Packaging (optional)">
                  <Input name="packaging" placeholder="Export cartons" />
                </Field>
              </div>

              <Field label="Product description">
                <Textarea name="description" rows={3} placeholder="Sizes, quality grade, customization & delivery details…" />
              </Field>

              <Button type="submit" variant="cta" size="xl" className="w-full">
                Publish product on store.pk
              </Button>
            </form>
          </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">My listed products ({myProducts.length})</h2>
            </div>
            {myProducts.length === 0 ? (
              <div className="rounded-2xl border bg-card p-8 text-center shadow-card">
                <Store className="mx-auto size-10 text-muted-foreground" />
                <p className="mt-3 font-semibold">No products listed yet</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Use the form on the left to publish your first wholesale item.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {myProducts.map((item) => {
                  const range = priceRange(item);
                  const cat = categoryBySlug(item.category);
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
                          {cat?.name ?? item.category} · MOQ {item.moq} {item.unit}s
                        </p>
                        <p className="mt-0.5 font-display text-sm font-bold text-foreground">
                          {range.min === range.max ? formatRs(range.min) : `${formatRs(range.min)} – ${formatRs(range.max)}`} / {item.unit}
                        </p>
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
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page space-y-14 pt-8">
      <PageHero
        tag="Sell on store.pk"
        title="Sell wholesale to buyers across Pakistan"
        text="Create a Wholesaler / Seller account with your company details, CNIC and visiting card to list your products immediately."
      >
        <Button asChild variant="cta" size="xl">
          <Link to="/auth?mode=signup&role=seller">
            <Building2 /> Create Wholesaler / Seller Account
          </Link>
        </Button>
        <Button asChild variant="on-dark" size="xl">
          <Link to="/seller-verification">How verification works</Link>
        </Button>
      </PageHero>

      {user?.role === "buyer" && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary bg-primary-soft p-5">
          <div>
            <p className="font-semibold text-foreground">You are currently signed in with a Normal / Buyer account</p>
            <p className="text-sm text-muted-foreground">
              Only Wholesaler / Seller accounts (with company name, CNIC and visiting card) can list products on store.pk.
            </p>
          </div>
          <Button asChild variant="outline-primary">
            <Link to="/auth?mode=signup&role=seller">Register a Seller account</Link>
          </Button>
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
