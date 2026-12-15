import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { SearchX, SlidersHorizontal } from "lucide-react";
import ProductCard from "../components/ProductCard";
import { CategoryIcon, Input, useDocumentTitle } from "../components/ui";
import { categories, categoryBySlug, filterProducts, subcategoryBySlug } from "../lib";
import { useStore } from "../store";

export default function Products() {
  const [params, setParams] = useSearchParams();
  const { allProducts, allSuppliers } = useStore();
  const category = params.get("category") || "";
  const sub = params.get("sub") || "";
  const q = params.get("q") || "";

  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [maxMoq, setMaxMoq] = useState("");
  const [city, setCity] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState("default");

  const cities = useMemo(() => {
    const set = new Set();
    for (const sup of allSuppliers) {
      if (sup.city && sup.city.trim()) set.add(sup.city.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [allSuppliers]);

  const results = filterProducts(allProducts, allSuppliers, {
    category,
    sub,
    q,
    minPrice,
    maxPrice,
    maxMoq,
    city,
    verifiedOnly,
    sort,
  });

  const active = category ? categoryBySlug(category) : null;
  const activeSub = category && sub ? subcategoryBySlug(category, sub) : null;
  const title = q
    ? `Results for “${q}”`
    : activeSub
      ? `${active?.name ?? ""} — ${activeSub.name}`
      : active?.name ?? "All products";
  const hasFilters = Boolean(q || category || sub || minPrice || maxPrice || maxMoq || city || verifiedOnly || sort !== "default");
  useDocumentTitle(`${title} — store.pk`);

  function clearAll() {
    setMinPrice("");
    setMaxPrice("");
    setMaxMoq("");
    setCity("");
    setVerifiedOnly(false);
    setSort("default");
    if (q || category || sub) setParams({});
  }

  return (
    <div className="container-page grid gap-8 pt-8 lg:grid-cols-[240px_1fr]">
      <aside className="space-y-6">
        <div className="space-y-1">
          <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Categories ({categories.length})
          </p>
          <FilterLink active={!category} to={q ? `/products?q=${encodeURIComponent(q)}` : "/products"} label="All categories" />
          {categories.map((item) => {
            const isSelected = category === item.slug;
            return (
              <div key={item.slug} className="space-y-0.5">
                <FilterLink
                  active={isSelected && !sub}
                  to={`/products?category=${item.slug}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                  label={item.name}
                  icon={item.icon}
                />
                {isSelected && (item.subcategories || []).length > 0 && (
                  <div className="space-y-0.5 pl-6">
                    {item.subcategories.map((subItem) => (
                      <Link
                        key={subItem.slug}
                        to={`/products?category=${item.slug}&sub=${subItem.slug}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                        className={`block rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                          sub === subItem.slug
                            ? "bg-primary-soft font-semibold text-primary"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                      >
                        {subItem.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="space-y-4 rounded-xl border bg-card p-4 shadow-card">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <SlidersHorizontal className="size-3.5 text-primary" /> Filters
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-foreground">Price Range (PKR)</span>
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="number"
                min="0"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
              />
              <Input
                type="number"
                min="0"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="filter-moq" className="text-xs font-medium text-foreground">
              Max MOQ
            </label>
            <select
              id="filter-moq"
              value={maxMoq}
              onChange={(e) => setMaxMoq(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:border-primary"
            >
              <option value="">Any MOQ</option>
              <option value="10">Up to 10 units</option>
              <option value="50">Up to 50 units</option>
              <option value="100">Up to 100 units</option>
              <option value="500">Up to 500 units</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="filter-city" className="text-xs font-medium text-foreground">
              Supplier City / Hub
            </label>
            <select
              id="filter-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:border-primary"
            >
              <option value="">All cities in Pakistan</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="size-4"
            />
            Verified suppliers only
          </label>
        </div>
      </aside>

      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold">{title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {results.length} {results.length === 1 ? "product" : "products"} from suppliers in Pakistan
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="sort-products" className="text-xs font-medium text-muted-foreground">
                Sort:
              </label>
              <select
                id="sort-products"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="h-9 rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-primary"
              >
                <option value="default">Featured</option>
                <option value="top_selling">Top Selling</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="newest">Newest Listed</option>
              </select>
            </div>
            {hasFilters && (
              <button
                type="button"
                onClick={clearAll}
                className="cursor-pointer text-sm font-semibold text-primary hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        {active && (active.subcategories || []).length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/products?category=${active.slug}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                !sub
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:border-primary hover:text-primary"
              }`}
            >
              All {active.name}
            </Link>
            {active.subcategories.map((subItem) => (
              <Link
                key={subItem.slug}
                to={`/products?category=${active.slug}&sub=${subItem.slug}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  sub === subItem.slug
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card text-muted-foreground hover:border-primary hover:text-primary"
                }`}
              >
                {subItem.name}
              </Link>
            ))}
          </div>
        )}

        {results.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
            {results.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-xl border bg-card py-16 text-center shadow-card">
            <SearchX className="size-10 text-muted-foreground" />
            <p className="font-display text-lg font-semibold">No products found</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Try adjusting your price, MOQ or city filters, or post a Request for Quotation.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="cursor-pointer text-sm font-semibold text-primary hover:underline"
                >
                  Reset filters
                </button>
              )}
              <Link to="/rfq" className="text-sm font-semibold text-cta hover:underline">
                Post a request
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function FilterLink({ active, to, label, icon }) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${active ? "bg-primary-soft font-semibold text-primary" : "hover:bg-muted"}`}
    >
      {icon && <CategoryIcon name={icon} className="size-4" />}
      {label}
    </Link>
  );
}
