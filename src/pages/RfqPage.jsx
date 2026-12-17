import { useState } from "react";
import { Link } from "react-router-dom";
import { CircleCheck, FileText, FileUp, Users, X, Zap } from "lucide-react";
import { Button, Field, Input, Textarea, useDocumentTitle } from "../components/ui";
import { ALL_PAKISTAN_CITIES } from "../data/pakistanLocations";
import { PHONE, categories, readUploadFile, sanitizeMobileInput } from "../lib";
import { useStore } from "../store";

export default function RfqPage() {
  const { postRfq, notify } = useStore();
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [attachment, setAttachment] = useState(null);
  useDocumentTitle("Request for Quotation — store.pk");

  async function handleAttachment(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const uploaded = await readUploadFile(file, 720, 0.68);
      setAttachment(uploaded);
    } catch {
      notify("Upload failed", "Could not read that file. Please try an image or PDF.");
    }
  }

  function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const next = {};
    if (!data.product || data.product.trim().length < 3) next.product = "Tell us what product you need";
    if (!data.category) next.category = "Choose a category";
    if (!Number.isInteger(Number(data.quantity)) || Number(data.quantity) <= 0) next.quantity = "Enter a quantity";
    if (!data.city || data.city.trim().length < 2) next.city = "Select a delivery city";
    if (!PHONE.test(String(data.phone).trim())) next.phone = "Enter an 11-digit mobile number, e.g. 03001234567";
    setErrors(next);
    if (Object.keys(next).length) return;
    postRfq({ ...data, attachment });
    setAttachment(null);
    setFormKey((k) => k + 1);
    setDone(true);
    notify("Request posted", "Sellers will send quotes within 24 to 48 hours max.");
  }

  return (
    <div className="container-page grid gap-10 pt-10 lg:grid-cols-[1fr_1.2fr]">
      <section className="space-y-6">
        <span className="w-fit rounded-full bg-cta-soft px-3 py-1 text-xs font-semibold text-cta">24–48h Quote Guarantee</span>
        <h1 className="text-4xl font-extrabold leading-tight">One request. Multiple quotes from Pakistan's suppliers.</h1>
        <p className="text-muted-foreground">Describe what you want to buy and verified sellers respond with quotes within 24 to 48 hours max.</p>
        <ul className="space-y-4">
          <Step icon={FileText} title="Describe your need" text="Product, quantity, target price and delivery city." />
          <Step icon={Users} title="Sellers quote in 24–48h max" text="Verified sellers review your request and quote within 48 hours." />
          <Step icon={Zap} title="Accept & fulfill" text="Accept the best quote in My Orders for 24–48h seller fulfillment." />
        </ul>
      </section>
      <section className="rounded-2xl border bg-card p-6 shadow-card md:p-8">
        {done ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <CircleCheck className="size-12 text-primary" />
            <h2 className="text-2xl font-bold">Your quote request is live</h2>
            <p className="max-w-sm text-sm text-muted-foreground">Sellers can now see your request and send quotes within 24 to 48 hours max.</p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Button asChild variant="cta">
                <Link to="/orders">View my quotes & orders</Link>
              </Button>
              <Button variant="outline-primary" onClick={() => setDone(false)}>
                Post another request
              </Button>
            </div>
          </div>
        ) : (
          <form key={formKey} onSubmit={submit} className="space-y-5" autoComplete="off" noValidate>
            <Field label="Product name" error={errors.product}>
              <Input name="product" placeholder="e.g. Cotton bed sheets, king size" />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Category" error={errors.category}>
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
              <Field label="Quantity" error={errors.quantity}>
                <Input name="quantity" type="number" min={1} defaultValue="" autoComplete="off" placeholder="" />
              </Field>
              <Field label="Delivery city" error={errors.city}>
                <select
                  name="city"
                  defaultValue=""
                  autoComplete="off"
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:border-primary"
                >
                  <option value="" disabled>Select city</option>
                  {ALL_PAKISTAN_CITIES.map((cityName) => (
                    <option key={cityName} value={cityName}>{cityName}</option>
                  ))}
                </select>
              </Field>
              <Field label="Mobile number" error={errors.phone}>
                <Input
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  defaultValue=""
                  autoComplete="off"
                  placeholder=""
                  onInput={(event) => {
                    event.currentTarget.value = sanitizeMobileInput(event.currentTarget.value);
                  }}
                />
              </Field>
            </div>
            <Field label="Target unit price in PKR (optional)">
              <Input name="targetPrice" type="number" min={1} placeholder="e.g. 1500" />
            </Field>
            <Field label="Details (optional)" error={errors.details}>
              <Textarea name="details" rows={4} placeholder="Size, material, colours, packaging, delivery timeline…" />
            </Field>
            <div className="space-y-1.5">
              <span className="text-sm font-medium">Reference image / spec sheet (optional)</span>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-input bg-muted px-3 py-2 text-xs font-medium hover:border-primary">
                  <FileUp className="size-4 text-primary" />
                  <span>{attachment ? attachment.name : "Upload sample photo, logo or spec PDF"}</span>
                  <input type="file" accept="image/*,.pdf" className="sr-only" onChange={handleAttachment} />
                </label>
                {attachment && (
                  <button
                    type="button"
                    onClick={() => setAttachment(null)}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs text-destructive hover:underline"
                  >
                    <X className="size-3.5" /> Remove
                  </button>
                )}
              </div>
            </div>
            <Button type="submit" variant="cta" size="xl" className="w-full">
              Get quotations (24–48h)
            </Button>
          </form>
        )}
      </section>
    </div>
  );
}

function Step({ icon: Icon, title, text }) {
  return (
    <li className="flex gap-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Icon className="size-5" />
      </span>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted-foreground">{text}</p>
      </div>
    </li>
  );
}
