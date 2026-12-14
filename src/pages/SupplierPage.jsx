import { Link, useParams } from "react-router-dom";
import { BadgeCheck, Clock, MapPin, MessageSquare, Star } from "lucide-react";
import ProductCard from "../components/ProductCard";
import { Button, useDocumentTitle } from "../components/ui";
import { productsForSupplier } from "../lib";
import { useStore } from "../store";

export default function SupplierPage() {
  const { id } = useParams();
  const { allProducts, productReviews = [], getSupplierById } = useStore();
  const supplier = getSupplierById(id);
  const list = supplier ? productsForSupplier(supplier.id, allProducts) : [];
  useDocumentTitle(supplier ? `${supplier.name} — Supplier on store.pk` : "Supplier not found — store.pk");

  if (!supplier) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="text-2xl font-bold">Supplier not found</h1>
        <Link to="/products" className="mt-4 inline-block text-primary hover:underline">
          Browse all products
        </Link>
      </div>
    );
  }

  const productIdSet = new Set(list.map((p) => p.id));
  const supplierReviews = productReviews.filter((r) => productIdSet.has(r.productId));
  const liveRating =
    supplierReviews.length > 0
      ? Math.round((supplierReviews.reduce((s, r) => s + (Number(r.rating) || 0), 0) / supplierReviews.length) * 10) / 10
      : null;

  return (
    <div className="container-page space-y-10 pt-8">
      <nav className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link to="/" className="hover:text-primary">
          Home
        </Link>
        <span>/</span>
        <span className="text-foreground">{supplier.name}</span>
      </nav>

      <section className="flex flex-col gap-6 rounded-2xl border bg-card p-6 shadow-card md:flex-row md:items-center md:p-8">
        <span className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-primary-deep font-display text-4xl font-bold text-primary-foreground">
          {supplier.name.charAt(0)}
        </span>
        <div className="flex-1 space-y-2">
          <h1 className="text-3xl font-extrabold">{supplier.name}</h1>
          {supplier.verified ? (
            <Link
              to="/seller-verification"
              className="flex w-fit items-center gap-1 text-sm font-medium text-verified hover:underline"
            >
              <BadgeCheck className="size-4" /> Verified supplier
            </Link>
          ) : (
            <span className="inline-flex w-fit items-center rounded-full bg-cta-soft px-3 py-0.5 text-xs font-semibold text-cta">
              {supplier.verificationStatus === "rejected" ? "Verification Rejected" : "Pending Verification"}
            </span>
          )}
          <ul className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
            <li className="flex items-center gap-1.5">
              <MapPin className="size-4" /> {supplier.city}, Pakistan
            </li>
            <li className="flex items-center gap-1.5">
              <Clock className="size-4" /> {supplier.years} years on store.pk
            </li>
            <li className="flex items-center gap-1.5">
              <Star className="size-4" />{" "}
              {liveRating ? `${liveRating}/5 (${supplierReviews.length} buyer reviews)` : `${supplier.rating}/5`} ·{" "}
              {supplier.responseRate}% response rate
            </li>
          </ul>
        </div>
        <Button asChild variant="cta" size="xl">
          <Link to={`/messages?supplier=${supplier.id}`}>
            <MessageSquare /> Message supplier
          </Link>
        </Button>
      </section>

      <section className="space-y-5">
        <h2 className="text-2xl font-bold">Products ({list.length})</h2>
        {list.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
            {list.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">This supplier hasn't listed products yet.</p>
        )}
      </section>
    </div>
  );
}
