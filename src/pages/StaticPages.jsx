import { useState } from "react";
import { Link } from "react-router-dom";
import {
  BadgeCheck,
  Building2,
  ChevronDown,
  Clock,
  FileCheck,
  MapPin,
  Package,
  ShieldCheck,
  Star,
  Timer,
  Truck,
} from "lucide-react";
import { Button, FeatureGrid, PageHero, Steps, useDocumentTitle } from "../components/ui";

const routes = [
  { from: "Sialkot", to: "Karachi", days: "2–3 days" },
  { from: "Faisalabad", to: "Lahore", days: "1 day" },
  { from: "Karachi", to: "Peshawar", days: "3–4 days" },
  { from: "Lahore", to: "Quetta", days: "3–5 days" },
  { from: "Multan", to: "Islamabad", days: "1–2 days" },
  { from: "Karachi", to: "Gilgit", days: "5–7 days" },
];

export function TradePage() {
  useDocumentTitle("Trade Assurance — store.pk");
  return (
    <div className="container-page space-y-14 pt-8">
      <PageHero
        tag="Trade Assurance"
        title="Order with confidence from Pakistani suppliers"
        text="Every order placed on store.pk is covered: if the goods don't arrive on time or don't match what was agreed, we help you get your money back."
      >
        <Button asChild variant="cta" size="xl">
          <Link to="/products">Start sourcing</Link>
        </Button>
        <Button asChild variant="on-dark" size="xl">
          <Link to="/help">Questions? Visit Help centre</Link>
        </Button>
      </PageHero>
      <FeatureGrid
        items={[
          { icon: <ShieldCheck className="size-5" />, title: "Payment protection", text: "Your payment is held until you confirm the order arrived as described." },
          { icon: <Clock className="size-5" />, title: "On-time delivery", text: "If the supplier misses the agreed shipping date, you can claim a refund." },
          { icon: <FileCheck className="size-5" />, title: "Product quality", text: "Goods must match the specs, quantity and packaging on your order." },
          { icon: <BadgeCheck className="size-5" />, title: "Verified suppliers", text: "Suppliers with the Verified badge passed our document and factory checks." },
        ]}
      />
      <Steps
        title="How it works"
        steps={[
          { title: "Place your order", text: "Add products to your cart and place the order on store.pk." },
          { title: "Supplier ships", text: "The supplier prepares and dispatches your goods to your city." },
          { title: "Check the goods", text: "Inspect quantity and quality when the delivery reaches you." },
          { title: "Confirm or claim", text: "Confirm the order, or raise a claim within 7 days of delivery." },
        ]}
      />
    </div>
  );
}

export function VerifyPage() {
  useDocumentTitle("Seller verification — store.pk");
  return (
    <div className="container-page space-y-14 pt-8">
      <PageHero
        tag="Seller verification"
        title="The Verified badge, explained"
        text="Buyers trust suppliers who have been checked. Verified suppliers have shown us their business documents and passed a visit to their factory or warehouse."
      >
        <Button asChild variant="cta" size="xl">
          <Link to="/sell">Become a supplier</Link>
        </Button>
        <Button asChild variant="on-dark" size="xl">
          <Link to="/suppliers">View verified suppliers</Link>
        </Button>
      </PageHero>
      <FeatureGrid
        items={[
          { icon: <FileCheck className="size-5" />, title: "Business documents", text: "NTN, SECP or chamber registration, and a CNIC of the owner." },
          { icon: <Building2 className="size-5" />, title: "Factory visit", text: "Our team confirms the address, production capacity and staff." },
          { icon: <Star className="size-5" />, title: "Track record", text: "Response rate and buyer ratings are tracked on every profile." },
          { icon: <BadgeCheck className="size-5" />, title: "Renewed yearly", text: "Verification is checked again every year to keep the badge." },
        ]}
      />
      <Steps
        title="How to get verified"
        steps={[
          { title: "Apply", text: "Send your company details from the Become a supplier page." },
          { title: "Share documents", text: "Our team contacts you on your mobile to collect documents." },
          { title: "Site visit", text: "We visit your factory or warehouse at a time that suits you." },
          { title: "Get the badge", text: "The Verified badge appears on your profile and products." },
        ]}
      />
    </div>
  );
}

export function LogisticsPage() {
  useDocumentTitle("Logistics across Pakistan — store.pk");
  return (
    <div className="container-page space-y-14 pt-8">
      <PageHero
        tag="Logistics"
        title="Wholesale delivery to every city in Pakistan"
        text="Suppliers on store.pk ship by road freight and courier partners, door to door, with tracking shared on your order."
      >
        <Button asChild variant="cta" size="xl">
          <Link to="/products">Browse products</Link>
        </Button>
        <Button asChild variant="on-dark" size="xl">
          <Link to="/rfq">Post a request</Link>
        </Button>
      </PageHero>
      <FeatureGrid
        items={[
          { icon: <Truck className="size-5" />, title: "Road freight", text: "Full and part truckloads for bulk orders between cities." },
          { icon: <Package className="size-5" />, title: "Courier for samples", text: "Small parcels and samples delivered in 1–3 days." },
          { icon: <MapPin className="size-5" />, title: "Door to door", text: "Pickup from the factory, delivery to your shop or warehouse." },
          { icon: <Timer className="size-5" />, title: "Lead times shown", text: "Each product page shows how long the supplier needs to dispatch." },
        ]}
      />
      <section className="space-y-5">
        <h2 className="text-2xl font-bold">Typical transit times</h2>
        <div className="overflow-hidden rounded-xl border bg-card shadow-card">
          <div className="grid grid-cols-3 bg-muted px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>From</span>
            <span>To</span>
            <span>Transit</span>
          </div>
          {routes.map((route) => (
            <div key={`${route.from}-${route.to}`} className="grid grid-cols-3 border-t px-5 py-3 text-sm">
              <span className="font-medium">{route.from}</span>
              <span>{route.to}</span>
              <span className="text-muted-foreground">{route.days}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Transit times are estimates after dispatch and can vary with weather and road conditions.
        </p>
      </section>
    </div>
  );
}

const faqs = [
  {
    title: "Buying",
    faqs: [
      { q: "What is MOQ?", a: "MOQ is the minimum order quantity — the smallest amount a supplier will sell in one order. It's shown on every product page, and the cart won't let you order less." },
      { q: "Why does the price change with quantity?", a: "Wholesale prices are tiered: the more you order, the lower the price per piece. The product page shows each price level and your total." },
      {
        q: "Can I ask a supplier a question before ordering?",
        a: (
          <>
            Yes. Use Contact supplier on any{" "}
            <Link to="/products" className="font-semibold text-primary hover:underline">product page</Link>. Your conversations appear on the{" "}
            <Link to="/messages" className="font-semibold text-primary hover:underline">Messages page</Link>.
          </>
        ),
      },
      {
        q: "I can't find what I need.",
        a: (
          <>
            Post a{" "}
            <Link to="/rfq" className="font-semibold text-primary hover:underline">Request for Quotation</Link> and matching suppliers will send you their prices.
          </>
        ),
      },
    ],
  },
  {
    title: "Payment & orders",
    faqs: [
      { q: "Which payment methods are available?", a: "You can choose Cash on delivery, Bank transfer, JazzCash or Easypaisa when placing an order." },
      {
        q: "Where can I see my orders?",
        a: (
          <>
            Open{" "}
            <Link to="/orders" className="font-semibold text-primary hover:underline">Orders</Link> in the top menu after signing in. Each order shows its number, status, items and total.
          </>
        ),
      },
      {
        q: "What if my order arrives damaged or late?",
        a: (
          <>
            Orders are covered by{" "}
            <Link to="/trade-assurance" className="font-semibold text-primary hover:underline">Trade Assurance</Link>. Raise a claim within 7 days of delivery.
          </>
        ),
      },
    ],
  },
  {
    title: "Delivery",
    faqs: [
      {
        q: "Do you deliver to my city?",
        a: (
          <>
            Suppliers ship to every city in Pakistan by road freight or courier. See{" "}
            <Link to="/logistics" className="font-semibold text-primary hover:underline">Logistics across Pakistan</Link> for routes.
          </>
        ),
      },
      { q: "How long does delivery take?", a: "Each product shows the supplier's dispatch time. Transit usually takes 1–7 days depending on the route." },
    ],
  },
  {
    title: "Selling",
    faqs: [
      {
        q: "How do I sell on store.pk?",
        a: (
          <>
            Apply on the{" "}
            <Link to="/sell" className="font-semibold text-primary hover:underline">Become a supplier page</Link>. Our team will contact you on your mobile number.
          </>
        ),
      },
      {
        q: "How do I get the Verified badge?",
        a: (
          <>
            Share your business documents and pass a short factory or warehouse visit. See{" "}
            <Link to="/seller-verification" className="font-semibold text-primary hover:underline">Seller verification</Link> for details.
          </>
        ),
      },
    ],
  },
];

function Accordion({ items }) {
  const [open, setOpen] = useState("");
  return (
    <div className="mt-2">
      {items.map((item) => {
        const isOpen = open === item.q;
        return (
          <div key={item.q} data-state={isOpen ? "open" : "closed"} className="border-b">
            <h3 className="flex">
              <button
                type="button"
                aria-expanded={isOpen}
                data-state={isOpen ? "open" : "closed"}
                onClick={() => setOpen(isOpen ? "" : item.q)}
                className="flex flex-1 items-center justify-between py-4 text-sm font-medium cursor-pointer transition-all hover:underline text-left [&[data-state=open]>svg]:rotate-180"
              >
                {item.q}
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200" />
              </button>
            </h3>
            <div role="region" hidden={!isOpen} className="overflow-hidden text-sm text-muted-foreground">
              <div className="pb-4 pt-0">{item.a}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function HelpPage() {
  useDocumentTitle("Help centre — store.pk");
  return (
    <div className="container-page space-y-12 pt-8">
      <PageHero tag="Help centre" title="How can we help?" text="Quick answers about buying, paying, delivery and selling on store.pk.">
        <Button asChild variant="cta" size="xl">
          <Link to="/rfq">Post a request</Link>
        </Button>
        <Button asChild variant="on-dark" size="xl">
          <Link to="/sell">Become a supplier</Link>
        </Button>
      </PageHero>
      <div className="grid gap-8 lg:grid-cols-2">
        {faqs.map((group) => (
          <section key={group.title} className="rounded-xl border bg-card p-6 shadow-card">
            <h2 className="text-xl font-bold">{group.title}</h2>
            <Accordion items={group.faqs} />
          </section>
        ))}
      </div>
      <section className="flex flex-col items-start gap-4 rounded-xl border bg-cta-soft p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-semibold">Still need help with an order?</p>
          <p className="text-sm text-muted-foreground">Message the supplier directly from your Messages page.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline-primary">
            <Link to="/trade-assurance">Trade Assurance</Link>
          </Button>
          <Button asChild variant="outline-primary">
            <Link to="/logistics">Delivery</Link>
          </Button>
          <Button asChild>
            <Link to="/messages">Messages</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}

export function NotFound() {
  useDocumentTitle("Page not found — store.pk");
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
          <Link
            to="/products"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            Browse products
          </Link>
          <Link
            to="/help"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            Help centre
          </Link>
        </div>
      </div>
    </div>
  );
}
