import { Link } from "react-router-dom";
import { ArrowLeftRight, BadgeCheck, Heart, Star } from "lucide-react";
import { formatRs, priceRange } from "../lib";
import { useStore } from "../store";

export default function ProductCard({ product }) {
  const { getSupplierById, getProductRating, wishlistIds = [], compareIds = [], toggleWishlist, toggleCompare } = useStore();
  const supplier = getSupplierById(product.supplierId);
  const { min, max } = priceRange(product);
  const hasDiscount = Boolean(product.regularPrice && product.salePrice && product.salePrice < product.regularPrice);
  const inWishlist = wishlistIds.includes(product.id);
  const inCompare = compareIds.includes(product.id);
  const ratingInfo = getProductRating ? getProductRating(product.id) : null;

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
        {(hasDiscount || product.oemAvailable) && (
          <div className="absolute left-0 top-0 flex flex-wrap gap-1 p-2">
            {hasDiscount && (
              <span className="rounded-full bg-cta px-2.5 py-0.5 text-[10px] font-bold uppercase text-cta-foreground">
                Sale
              </span>
            )}
            {product.oemAvailable && (
              <span className="rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">
                OEM
              </span>
            )}
          </div>
        )}
        <div className="absolute right-0 top-0 flex flex-col gap-1.5 p-2">
          <button
            type="button"
            aria-label={inWishlist ? "Remove from wishlist" : "Save to wishlist"}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              toggleWishlist(product.id);
            }}
            className={`flex size-8 cursor-pointer items-center justify-center rounded-full border bg-card/95 shadow-card transition-colors ${
              inWishlist ? "border-cta text-cta" : "text-muted-foreground hover:text-cta"
            }`}
          >
            <Heart className={`size-4 ${inWishlist ? "fill-current" : ""}`} />
          </button>
          <button
            type="button"
            aria-label={inCompare ? "Remove from compare" : "Add to compare"}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              toggleCompare(product.id);
            }}
            className={`flex size-8 cursor-pointer items-center justify-center rounded-full border bg-card/95 shadow-card transition-colors ${
              inCompare ? "border-primary bg-primary-soft text-primary" : "text-muted-foreground hover:text-primary"
            }`}
          >
            <ArrowLeftRight className="size-4" />
          </button>
        </div>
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
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            Min. order: {product.moq} {product.unit}s
          </span>
          {ratingInfo && (
            <span className="inline-flex items-center gap-1 font-medium text-foreground">
              <Star className="size-3.5 fill-current text-cta" />
              {ratingInfo.average} ({ratingInfo.count})
            </span>
          )}
        </div>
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
