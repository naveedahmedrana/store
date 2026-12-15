import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  Building2,
  ChevronDown,
  ChevronRight,
  FileText,
  Globe,
  Heart,
  LayoutGrid,
  LogOut,
  MessageSquare,
  PackagePlus,
  Search,
  ShieldCheck,
  ShoppingCart,
  TrendingUp,
  User,
  X,
} from "lucide-react";
import { categories, categoryBySlug } from "../lib";
import { useStore } from "../store";
import { Button, CategoryIcon } from "./ui";

function Logo({ inverted = false }) {
  return (
    <Link to="/" className="flex items-baseline gap-0.5 font-display text-2xl font-extrabold tracking-tight">
      <span className={inverted ? "text-primary-foreground" : "text-primary"}>store</span>
      <span className="text-cta">.pk</span>
    </Link>
  );
}

function AccountMenu({ user, onSignOut }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const item =
    "relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground [&>svg]:size-4 [&>svg]:shrink-0";

  const roleLabel =
    user.role === "superadmin"
      ? "Superadmin"
      : user.role === "seller"
        ? "Seller Account"
        : "Buyer";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex flex-col items-center gap-1 outline-none hover:text-primary"
      >
        <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold uppercase text-primary-foreground">
          {user.email?.charAt(0) ?? "U"}
        </span>
        Account
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-56 min-w-[8rem] overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md">
          <div className="px-2 py-1.5">
            {user.companyName && (
              <div className="truncate text-xs font-semibold text-foreground">{user.companyName}</div>
            )}
            <div className="truncate text-sm font-normal text-muted-foreground">{user.email}</div>
            <span
              className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                user.role === "superadmin"
                  ? "bg-cta-soft text-cta"
                  : user.role === "seller"
                    ? "bg-primary-soft text-primary"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              {roleLabel}
            </span>
          </div>
          <div className="-mx-1 my-1 h-px bg-muted" />
          {user.role === "superadmin" && (
            <Link to="/admin" className={item}>
              <ShieldCheck /> Superadmin panel
            </Link>
          )}
          {(user.role === "seller" || user.role === "superadmin") && (
            <>
              <Link to="/sell?tab=orders" className={item}>
                <FileText /> Seller Orders (24–48h)
              </Link>
              <Link to="/sell?tab=quotes" className={item}>
                <MessageSquare /> Quote Requests (24–48h)
              </Link>
              <Link to="/sell?tab=messages" className={item}>
                <MessageSquare /> Seller Messages Inbox
              </Link>
              <Link to="/sell?tab=analytics" className={item}>
                <TrendingUp /> Seller Analytics
              </Link>
              <Link to="/sell?tab=products" className={item}>
                <PackagePlus /> List / Manage products
              </Link>
            </>
          )}
          {user.role === "buyer" && (
            <Link to="/sell" className={item}>
              <Building2 /> Become a Seller
            </Link>
          )}
          <Link to="/orders" className={item}>
            <FileText /> My orders
          </Link>
          <Link to="/messages" className={item}>
            <MessageSquare /> Messages
          </Link>
          <Link to="/cart" className={item}>
            <ShoppingCart /> Cart
          </Link>
          <div className="-mx-1 my-1 h-px bg-muted" />
          <button type="button" onClick={onSignOut} className={`${item} w-full`}>
            <LogOut /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

function FooterColumn({ title, children }) {
  return (
    <div className="space-y-3">
      <h4 className="text-sm font-semibold">{title}</h4>
      <div className="flex flex-col gap-2 text-sm text-primary-foreground/70">{children}</div>
    </div>
  );
}

export default function Layout({ children }) {
  const { user, cart, wishlistIds = [], compareIds = [], allProducts = [], clearCompare, signOut, toast, dismissToast } = useStore();
  const [query, setQuery] = useState("");
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [activeCatSlug, setActiveCatSlug] = useState(categories[0]?.slug || "electronics");
  const catMenuRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const count = user ? cart.length : 0;
  const wishlistCount = wishlistIds.length;
  const compareProducts = compareIds
    .map((id) => allProducts.find((p) => p.id === id))
    .filter(Boolean);

  const activeCategory = categoryBySlug(activeCatSlug) || categories[0];

  const headerCategories = [
    { slug: "electronics", label: "Electronics", cls: "hidden md:flex" },
    { slug: "electrical", label: "Electrical & Solar", cls: "hidden md:flex" },
    { slug: "appliances", label: "Appliances", cls: "hidden md:flex" },
    { slug: "textiles", label: "Textiles & Apparel", cls: "hidden lg:flex" },
    { slug: "leather", label: "Leather & Shoes", cls: "hidden lg:flex" },
    { slug: "sports", label: "Sports Goods", cls: "hidden xl:flex" },
  ];

  useEffect(() => {
    setCatMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!catMenuOpen) return undefined;
    const onDocClick = (event) => {
      if (catMenuRef.current && !catMenuRef.current.contains(event.target)) {
        setCatMenuOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setCatMenuOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [catMenuOpen]);

  function onSearch(event) {
    event.preventDefault();
    const q = query.trim();
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
  }

  function handleAllCategoriesClick(event) {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    setCatMenuOpen((prev) => !prev);
  }

  function handleHeaderCategoryClick(event, slug) {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    if (catMenuOpen && activeCatSlug === slug) {
      setCatMenuOpen(false);
      navigate(`/products?category=${slug}`);
      return;
    }
    setActiveCatSlug(slug);
    setCatMenuOpen(true);
  }

  const footerLink = "hover:text-primary-foreground";

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur">
        <div className="bg-primary-deep text-primary-foreground">
          <div className="container-page flex h-8 items-center justify-between text-xs">
            <span className="hidden sm:inline">
              Pakistan's B2B marketplace — source direct from verified manufacturers
            </span>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <Globe className="size-3.5" /> Deliver to: Pakistan
              </span>
              <span>English · PKR</span>
            </div>
          </div>
        </div>

        <div className="container-page flex h-20 items-center gap-4 md:gap-8">
          <Logo />
          <form
            onSubmit={onSearch}
            className="flex flex-1 items-center rounded-full border-2 border-primary bg-card pl-5 pr-1.5"
          >
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search electronics, solar inverters, textiles, rice…"
              aria-label="Search products"
              className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <Button type="submit" className="h-9 px-5">
              <Search /> <span className="hidden sm:inline">Search</span>
            </Button>
          </form>
          <nav className="flex items-center gap-4 text-xs font-medium text-muted-foreground md:gap-5">
            <Link to="/wishlist" className="relative hidden flex-col items-center gap-1 hover:text-primary md:flex">
              <Heart className="size-5" /> Saved
              {wishlistCount > 0 && (
                <span className="absolute -right-2 -top-1.5 flex size-4 items-center justify-center rounded-full bg-cta text-[10px] font-bold text-cta-foreground">
                  {wishlistCount}
                </span>
              )}
            </Link>
            <Link to="/messages" className="hidden flex-col items-center gap-1 hover:text-primary md:flex">
              <MessageSquare className="size-5" /> Messages
            </Link>
            <Link to="/orders" className="hidden flex-col items-center gap-1 hover:text-primary md:flex">
              <FileText className="size-5" /> Orders
            </Link>
            <Link to="/cart" className="relative flex flex-col items-center gap-1 hover:text-primary">
              <ShoppingCart className="size-5" /> Cart
              {count > 0 && (
                <span className="absolute -right-2 -top-1.5 flex size-4 items-center justify-center rounded-full bg-cta text-[10px] font-bold text-cta-foreground">
                  {count}
                </span>
              )}
            </Link>
            {user ? (
              <AccountMenu user={user} onSignOut={signOut} />
            ) : (
              <Link to="/auth" className="flex flex-col items-center gap-1 hover:text-primary">
                <User className="size-5" /> Sign in
              </Link>
            )}
          </nav>
        </div>

        <div
          ref={catMenuRef}
          className="container-page relative flex h-11 items-center gap-5 border-t text-sm font-medium"
        >
          <Link
            to="/products"
            onClick={handleAllCategoriesClick}
            aria-expanded={catMenuOpen}
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap font-semibold text-foreground hover:text-primary"
          >
            <LayoutGrid className="size-4 text-primary" />
            <span>All categories</span>
            <ChevronDown className={`size-3.5 transition-transform ${catMenuOpen ? "rotate-180 text-primary" : ""}`} />
          </Link>

          <div className="flex min-w-0 flex-1 items-center gap-5 overflow-hidden">
            {headerCategories.map((item) => {
              const isSelected = catMenuOpen && activeCatSlug === item.slug;
              return (
                <Link
                  key={item.slug}
                  to={`/products?category=${item.slug}`}
                  onClick={(event) => handleHeaderCategoryClick(event, item.slug)}
                  className={`${item.cls} shrink-0 items-center gap-1 whitespace-nowrap transition-colors hover:text-primary ${
                    isSelected ? "font-semibold text-primary" : "text-muted-foreground"
                  }`}
                >
                  <span>{item.label}</span>
                  <ChevronDown className={`size-3 transition-transform ${isSelected ? "rotate-180" : ""}`} />
                </Link>
              );
            })}
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-5">
            <Link
              to="/trade-assurance"
              className="hidden items-center gap-1.5 whitespace-nowrap text-muted-foreground hover:text-primary xl:flex"
            >
              <ShieldCheck className="size-4 text-primary" /> Trade Assurance
            </Link>
            <Link to="/sell" className="hidden whitespace-nowrap text-muted-foreground hover:text-primary lg:block">
              {user?.role === "seller" ? "Seller products" : user?.role === "buyer" ? "Become a Seller" : "Sell on store.pk"}
            </Link>
            <Link to="/rfq" className="whitespace-nowrap text-cta hover:underline">
              Request for Quotation
            </Link>
          </div>

          {catMenuOpen && (
            <div className="absolute left-0 top-full z-50 mt-1 w-full max-w-3xl overflow-hidden rounded-xl border bg-card shadow-xl">
              <div className="flex items-center justify-between gap-3 border-b bg-muted px-4 py-2.5 text-xs">
                <span className="font-semibold text-foreground">
                  Browse Categories ({categories.length}) &amp; Subcategories
                </span>
                <div className="flex items-center gap-3">
                  <Link
                    to="/products"
                    onClick={() => setCatMenuOpen(false)}
                    className="font-semibold text-primary hover:underline"
                  >
                    All products →
                  </Link>
                  <button
                    type="button"
                    aria-label="Close categories menu"
                    onClick={() => setCatMenuOpen(false)}
                    className="flex size-6 cursor-pointer items-center justify-center rounded-full border bg-card text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid max-h-[70vh] overflow-y-auto md:grid-cols-[240px_1fr]">
                <div className="border-b bg-muted p-2 md:max-h-[420px] md:overflow-y-auto md:border-b-0 md:border-r">
                  {categories.map((cat) => {
                    const isActive = activeCategory?.slug === cat.slug;
                    return (
                      <button
                        key={cat.slug}
                        type="button"
                        onMouseEnter={() => setActiveCatSlug(cat.slug)}
                        onClick={() => setActiveCatSlug(cat.slug)}
                        className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                          isActive
                            ? "bg-card font-semibold text-primary shadow-card"
                            : "text-foreground hover:bg-card hover:text-primary"
                        }`}
                      >
                        <CategoryIcon name={cat.icon} className="size-4 shrink-0" />
                        <span className="flex-1 truncate">{cat.name}</span>
                        <ChevronRight className="size-3.5 shrink-0 opacity-60" />
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-4 bg-card p-5 md:max-h-[420px] md:overflow-y-auto">
                  {activeCategory && (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
                            <CategoryIcon name={activeCategory.icon} className="size-5" />
                          </span>
                          <div>
                            <h3 className="font-display text-sm font-bold text-foreground">{activeCategory.name}</h3>
                            <p className="text-[11px] text-muted-foreground">
                              Hub: {activeCategory.hub} · {(activeCategory.subcategories || []).length} Subcategories
                            </p>
                          </div>
                        </div>
                        <Link
                          to={`/products?category=${activeCategory.slug}`}
                          onClick={() => setCatMenuOpen(false)}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          View all →
                        </Link>
                      </div>

                      <div className="grid gap-2 sm:grid-cols-2">
                        {(activeCategory.subcategories || []).map((sub) => (
                          <Link
                            key={sub.slug}
                            to={`/products?category=${activeCategory.slug}&sub=${sub.slug}`}
                            onClick={() => setCatMenuOpen(false)}
                            className="group flex items-center justify-between gap-2 rounded-lg border bg-muted px-3 py-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary"
                          >
                            <span className="truncate">{sub.name}</span>
                            <ChevronRight className="size-3.5 shrink-0 opacity-60 group-hover:translate-x-0.5" />
                          </Link>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      <main>{children}</main>

      <footer className="mt-16 bg-primary-deep text-primary-foreground">
        <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="space-y-4">
            <Logo inverted />
            <p className="max-w-xs text-sm text-primary-foreground/70">
              Connecting buyers with manufacturers across Sialkot, Faisalabad, Lahore, Karachi and beyond.
            </p>
          </div>
          <FooterColumn title="Categories">
            {categories.slice(0, 6).map((category) => (
              <Link key={category.slug} to={`/products?category=${category.slug}`} className={footerLink}>
                {category.name}
              </Link>
            ))}
            <Link to="/products" className={footerLink}>
              All {categories.length} categories →
            </Link>
          </FooterColumn>
          <FooterColumn title="Buy on store.pk">
            <Link to="/rfq" className={footerLink}>Request for Quotation</Link>
            <Link to="/products" className={footerLink}>Browse products</Link>
            <Link to="/trade-assurance" className={footerLink}>Trade Assurance</Link>
            <Link to="/logistics" className={footerLink}>Logistics across Pakistan</Link>
          </FooterColumn>
          <FooterColumn title="Sell on store.pk">
            <Link to="/sell" className={footerLink}>Become a supplier</Link>
            <Link to="/seller-verification" className={footerLink}>Seller verification</Link>
            <Link to="/help" className={footerLink}>Help centre</Link>
          </FooterColumn>
        </div>
        <div className="border-t border-primary-foreground/10">
          <div className="container-page flex h-14 items-center justify-between text-xs text-primary-foreground/60">
            <span>© 2026 store.pk — Made in Pakistan</span>
            <span>Prices shown in Pakistani Rupees (PKR)</span>
          </div>
        </div>
      </footer>

      {compareProducts.length > 0 && (
        <div className="sticky bottom-0 z-40 border-t bg-card/95 py-3 shadow-card backdrop-blur">
          <div className="container-page flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                <ArrowLeftRight className="size-4" /> Comparing ({compareProducts.length}/4):
              </span>
              {compareProducts.map((item) => (
                <span key={item.id} className="inline-flex items-center gap-1.5 rounded-full border bg-muted px-2.5 py-1 text-xs">
                  <img src={item.image} alt={item.title} className="size-5 rounded-full object-cover" />
                  <span className="max-w-xs truncate">{item.title}</span>
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="outline" onClick={clearCompare}>
                Clear
              </Button>
              <Button asChild size="sm" variant="cta">
                <Link to="/compare">Compare Now</Link>
              </Button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <button
          type="button"
          onClick={dismissToast}
          style={{
            position: "fixed",
            right: 16,
            bottom: 16,
            zIndex: 100,
            display: "flex",
            flexDirection: "column",
            gap: 2,
            width: 356,
            maxWidth: "calc(100vw - 32px)",
            padding: 16,
            textAlign: "left",
            fontSize: 13,
            color: "#171717",
            background: "#fff",
            border: "1px solid #ededed",
            borderRadius: 8,
            boxShadow: "0 4px 12px rgba(0,0,0,.1)",
            cursor: "pointer",
          }}
        >
          <span style={{ fontWeight: 500 }}>{toast.title}</span>
          {toast.description && <span style={{ color: "#666" }}>{toast.description}</span>}
        </button>
      )}
    </div>
  );
}
