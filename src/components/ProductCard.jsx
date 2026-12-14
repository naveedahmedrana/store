import { Link } from "react-router-dom";
import { BadgeCheck } from "lucide-react";
import { formatRs, priceRange } from "../lib";
import { useStore } from "../store";

export default function ProductCard({ product }) {
  const { getSupplierById } = useStore();
  const supplier = getSupplierById(product.supplierId);
  const { min, max } = priceRange(product);
  const hasDiscount = Boolean(product.regularPrice && product.salePrice && product.salePrice < product.regularPrice);
  return (
    <Link
      to={`/product/${product.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border bg-card shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift"
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        <img
          src={product.image}
          alt={product.title}
          loading="lazy"
          width="816"
          height="816"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {hasDiscount && (
          <span className="absolute left-1 top-1 rounded-full bg-cta px-2.5 py-0.5 text-[10px] font-bold uppercase text-cta-foreground">
            Sale
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <h3 className="line-clamp-2 font-sans text-sm font-medium leading-snug tracking-normal group-hover:text-primary">
          {product.title}
        </h3>
        <div className="mt-1 flex flex-wrap items-baseline gap-2">
          <p className="font-display text-lg font-bold text-foreground">
            {min === max ? formatRs(min) : `${formatRs(min)} – ${formatRs(max)}`}
          </p>
          {hasDiscount && (
            <del className="text-xs text-muted-foreground">{formatRs(product.regularPrice)}</del>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Min. order: {product.moq} {product.unit}s
        </p>
        {supplier && (
          <p className="mt-auto flex items-center gap-1 pt-2 text-xs text-muted-foreground">
            {supplier.verified && <BadgeCheck className="size-3.5 shrink-0 text-verified" />}
            <span className="truncate">{supplier.name}</span>
            <span className="shrink-0">· {supplier.city}</span>
          </p>
        )}
      </div>
    </Link>
  );
}
