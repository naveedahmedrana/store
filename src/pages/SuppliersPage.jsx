import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, MapPin, Package } from "lucide-react";
import { Button, useDocumentTitle } from "../components/ui";
import { productsForSupplier } from "../lib";
import { useStore } from "../store";

export default function SuppliersPage() {
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const { products, suppliers } = useStore();
  useDocumentTitle("Suppliers in Pakistan — store.pk");

  const list = verifiedOnly ? suppliers.filter((supplier) => supplier.verified) : suppliers;

  return (
    <div className="container-page space-y-8 pt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Suppliers across Pakistan</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {list.length} {list.length === 1 ? "manufacturer" : "manufacturers"} across Sialkot, Faisalabad, Lahore, Karachi and beyond.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={verifiedOnly ? "outline-primary" : "default"}
            onClick={() => setVerifiedOnly(false)}
          >
            All suppliers ({suppliers.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={verifiedOnly ? "default" : "outline-primary"}
            onClick={() => setVerifiedOnly(true)}
          >
            <BadgeCheck className="size-4" /> Verified only ({suppliers.filter((s) => s.verified).length})
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((supplier) => {
          const count = productsForSupplier(supplier.id, products).length;
          return (
            <Link
              key={supplier.id}
              to={`/supplier/${supplier.id}`}
              className="group flex flex-col rounded-xl border bg-card p-5 shadow-card transition-all hover:border-primary hover:shadow-lift"
            >
              <div className="flex items-center gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-deep font-display text-lg font-bold text-primary-foreground">
                  {supplier.name.charAt(0)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold group-hover:text-primary">{supplier.name}</p>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    {supplier.verified && <BadgeCheck className="size-3.5 text-verified" />}
                    {supplier.verified ? "Verified · " : ""}
                    {supplier.years} yrs
                  </p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <MapPin className="size-3.5" /> {supplier.city}
                </span>
                <span className="flex items-center gap-1">
                  <Package className="size-3.5" /> {count} {count === 1 ? "product" : "products"}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 text-center">
                <div className="rounded-lg bg-muted p-2">
                  <p className="font-display text-base font-bold">{supplier.rating}/5</p>
                  <p className="text-[11px] text-muted-foreground">Rating</p>
                </div>
                <div className="rounded-lg bg-muted p-2">
                  <p className="font-display text-base font-bold">{supplier.responseRate}%</p>
                  <p className="text-[11px] text-muted-foreground">Response rate</p>
                </div>
              </div>
              <p className="mt-4 flex items-center gap-1 text-xs font-semibold text-primary">
                View supplier <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
              </p>
            </Link>
          );
        })}
      </div>

      <section className="flex flex-col items-start gap-4 rounded-xl border bg-cta-soft p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-semibold">Want to list your factory or wholesale business?</p>
          <p className="text-sm text-muted-foreground">Apply in 2 minutes and reach buyers across Pakistan.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline-primary">
            <Link to="/seller-verification">Seller verification</Link>
          </Button>
          <Button asChild variant="cta">
            <Link to="/sell">Become a supplier</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
