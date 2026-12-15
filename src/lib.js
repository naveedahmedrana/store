import catalog from "./data/catalog.json";

export const products = catalog.products;
export const suppliers = catalog.suppliers;

export const categories = [
  {
    slug: "electronics",
    name: "Consumer Electronics",
    icon: "Smartphone",
    hub: "Lahore / Karachi",
    subcategories: [
      { slug: "smartphones-tablets", name: "Smartphones & Tablets" },
      { slug: "laptops-computers", name: "Laptops & Computers" },
      { slug: "audio-headphones", name: "Audio, Earbuds & Speakers" },
      { slug: "smartwatches-wearables", name: "Smartwatches & Wearables" },
      { slug: "cameras-cctv-drones", name: "Cameras, CCTV & Drones" },
      { slug: "mobile-chargers-cables", name: "Power Banks, Chargers & Cables" },
      { slug: "gaming-consoles", name: "Gaming & Accessories" },
      { slug: "printers-networking", name: "Printers, Routers & Networking" },
    ],
  },
  {
    slug: "electrical",
    name: "Electrical & Solar Energy",
    icon: "Zap",
    hub: "Lahore / Gujranwala",
    subcategories: [
      { slug: "solar-panels-inverters", name: "Solar Panels & Inverters" },
      { slug: "batteries-ups", name: "Batteries & UPS Systems" },
      { slug: "wires-cables", name: "Wires, Cables & Connectors" },
      { slug: "switches-breakers", name: "Switches, Breakers & Sockets" },
      { slug: "led-lights-fixtures", name: "LED Lights & Commercial Fixtures" },
      { slug: "generators-motors", name: "Generators & Electric Motors" },
      { slug: "stabilizers-meters", name: "Voltage Stabilizers & Meters" },
    ],
  },
  {
    slug: "appliances",
    name: "Home & Kitchen Appliances",
    icon: "Refrigerator",
    hub: "Gujranwala / Lahore",
    subcategories: [
      { slug: "ac-fans-cooling", name: "Air Conditioners, Coolers & Fans" },
      { slug: "fridges-freezers", name: "Refrigerators & Deep Freezers" },
      { slug: "washing-machines", name: "Washing Machines & Dryers" },
      { slug: "tv-smart-displays", name: "LED TVs & Smart Displays" },
      { slug: "kitchen-small-appliances", name: "Air Fryers, Blenders & Kettles" },
      { slug: "dispensers-geysers", name: "Water Dispensers, Heaters & Geysers" },
      { slug: "irons-vacuums", name: "Irons & Vacuum Cleaners" },
    ],
  },
  {
    slug: "textiles",
    name: "Textiles & Apparel",
    icon: "Shirt",
    hub: "Faisalabad",
    subcategories: [
      { slug: "mens-clothing", name: "Men's Clothing, Kurta & Shirts" },
      { slug: "womens-suits", name: "Women's Unstitched & Ready-to-Wear" },
      { slug: "bedding-sheets", name: "Bed Sheets, Comforters & Bedding" },
      { slug: "towels-bath-curtains", name: "Towels, Bath Linen & Curtains" },
      { slug: "yarn-raw-fabrics", name: "Cotton Yarn & Wholesale Fabrics" },
      { slug: "workwear-uniforms", name: "Uniforms, Hoodies & Workwear" },
      { slug: "shawls-scarves", name: "Shawls, Scarves & Hijabs" },
    ],
  },
  {
    slug: "leather",
    name: "Leather, Bags & Footwear",
    icon: "Briefcase",
    hub: "Lahore / Sialkot",
    subcategories: [
      { slug: "leather-jackets", name: "Leather Jackets & Outerwear" },
      { slug: "mens-womens-shoes", name: "Men's & Women's Footwear" },
      { slug: "handbags-wallets", name: "Handbags, Wallets & Belts" },
      { slug: "backpacks-luggage", name: "Backpacks & Travel Luggage" },
      { slug: "safety-gloves", name: "Industrial & Riding Leather Gloves" },
      { slug: "saddlery-accessories", name: "Saddlery & Leather Goods" },
    ],
  },
  {
    slug: "sports",
    name: "Sports & Outdoor",
    icon: "Trophy",
    hub: "Sialkot",
    subcategories: [
      { slug: "team-sports", name: "Footballs & Team Sports" },
      { slug: "cricket-gear", name: "Cricket Bats, Balls & Gear" },
      { slug: "sportswear-gym", name: "Sportswear & Gym Apparel" },
      { slug: "fitness-equipment", name: "Fitness & Exercise Equipment" },
      { slug: "boxing-martial-arts", name: "Boxing & Martial Arts Gear" },
      { slug: "camping-cycling", name: "Camping, Hiking & Cycling" },
    ],
  },
  {
    slug: "medical",
    name: "Surgical, Health & Medical",
    icon: "Stethoscope",
    hub: "Sialkot",
    subcategories: [
      { slug: "surgical-instruments", name: "Surgical & Operation Instruments" },
      { slug: "dental-orthopedic", name: "Dental & Orthopedic Tools" },
      { slug: "diagnostic-monitors", name: "BP Monitors, Thermometers & Diagnostics" },
      { slug: "hospital-ppe", name: "Hospital Consumables, Masks & PPE" },
      { slug: "first-aid-rehab", name: "First Aid & Rehabilitation" },
      { slug: "lab-equipment", name: "Laboratory Glassware & Supplies" },
    ],
  },
  {
    slug: "beauty",
    name: "Beauty & Personal Care",
    icon: "Sparkles",
    hub: "Karachi / Lahore",
    subcategories: [
      { slug: "skincare-serums", name: "Skincare, Creams & Serums" },
      { slug: "makeup-cosmetics", name: "Makeup & Cosmetics" },
      { slug: "hair-care-oils", name: "Hair Care, Shampoos & Herbal Oils" },
      { slug: "perfumes-fragrances", name: "Perfumes, Attar & Fragrances" },
      { slug: "grooming-trimmers", name: "Trimmers, Shavers & Grooming" },
      { slug: "salon-supplies", name: "Salon Equipment & Tools" },
    ],
  },
  {
    slug: "food",
    name: "Groceries, Rice & Food",
    icon: "Wheat",
    hub: "Gujranwala",
    subcategories: [
      { slug: "basmati-rice", name: "Basmati, Sella & IRRI Rice" },
      { slug: "flour-pulses-spices", name: "Flour, Pulses & Spices" },
      { slug: "cooking-oil-ghee", name: "Cooking Oil & Banaspati Ghee" },
      { slug: "tea-beverages-honey", name: "Tea, Beverages & Natural Honey" },
      { slug: "dry-fruits-dates", name: "Dry Fruits, Nuts & Dates" },
      { slug: "snacks-packaged", name: "Biscuits, Confectionery & Packaged Food" },
      { slug: "pet-food-care", name: "Pet Food & Supplies" },
    ],
  },
  {
    slug: "agriculture",
    name: "Agriculture & Fresh Produce",
    icon: "Apple",
    hub: "Multan",
    subcategories: [
      { slug: "fresh-fruits", name: "Fresh Mangoes, Citrus & Fruits" },
      { slug: "seeds-fertilizers", name: "Seeds, Fertilizers & Crop Care" },
      { slug: "farm-implements", name: "Tractors & Farm Implements" },
      { slug: "irrigation-systems", name: "Drip & Solar Irrigation Systems" },
      { slug: "livestock-feed", name: "Livestock & Poultry Feed" },
    ],
  },
  {
    slug: "home-decor",
    name: "Home, Kitchen & Furniture",
    icon: "Sofa",
    hub: "Chiniot / Karachi",
    subcategories: [
      { slug: "rugs-carpets", name: "Hand-Knotted Rugs & Carpets" },
      { slug: "home-office-furniture", name: "Home & Office Furniture" },
      { slug: "cookware-dinnerware", name: "Cookware, Pots & Dinner Sets" },
      { slug: "kitchen-utensils-storage", name: "Kitchen Utensils & Storage Boxes" },
      { slug: "wall-art-decor", name: "Wall Art, Clocks & Home Decor" },
      { slug: "garden-outdoor", name: "Garden, Pots & Outdoor Living" },
    ],
  },
  {
    slug: "minerals",
    name: "Construction, Hardware & Minerals",
    icon: "Gem",
    hub: "Khewra / Gujranwala",
    subcategories: [
      { slug: "himalayan-salt", name: "Himalayan Pink Salt & Lamps" },
      { slug: "marble-tiles", name: "Marble, Granite & Ceramic Tiles" },
      { slug: "hand-power-tools", name: "Hand Tools & DIY Hardware" },
      { slug: "sanitary-faucets", name: "Sanitary Ware, Valves & Faucets" },
      { slug: "locks-hinges-fasteners", name: "Locks, Hinges, Bolts & Fasteners" },
      { slug: "cement-steel-pipes", name: "Cement, Steel & PVC Pipes" },
    ],
  },
  {
    slug: "machinery",
    name: "Industrial Machinery & Tools",
    icon: "Wrench",
    hub: "Gujranwala / Lahore",
    subcategories: [
      { slug: "power-tools-drills", name: "Drills, Grinders & Workshop Kits" },
      { slug: "textile-garment-machines", name: "Textile, Embroidery & Sewing Machines" },
      { slug: "packaging-sealing-machines", name: "Packaging, Filling & Sealing Machines" },
      { slug: "food-processing-machines", name: "Food & Flour Processing Machinery" },
      { slug: "cnc-welding-machines", name: "CNC, Laser & Welding Equipment" },
      { slug: "pumps-compressors", name: "Water Pumps & Air Compressors" },
    ],
  },
  {
    slug: "automotive",
    name: "Automotive & Motorbikes",
    icon: "Car",
    hub: "Karachi / Lahore",
    subcategories: [
      { slug: "motorbike-spare-parts", name: "Motorcycle Spare Parts & Chains" },
      { slug: "helmets-riding-gear", name: "Helmets & Safety Riding Gear" },
      { slug: "car-care-lubricants", name: "Engine Oils, Lubricants & Car Care" },
      { slug: "tyres-batteries", name: "Tyres, Tubes & Auto Batteries" },
      { slug: "car-electronics-lights", name: "LED Headlights, Audio & Dashcams" },
      { slug: "car-accessories", name: "Seat Covers, Mats & Accessories" },
    ],
  },
  {
    slug: "packaging",
    name: "Packaging, Printing & Office",
    icon: "Package",
    hub: "Karachi / Lahore",
    subcategories: [
      { slug: "corrugated-cartons", name: "Corrugated Shipping Boxes & Cartons" },
      { slug: "courier-mailers-tapes", name: "Courier Flyers, Poly Bags & Tapes" },
      { slug: "custom-labels-stickers", name: "Custom Labels, Hangtags & Stickers" },
      { slug: "stationery-paper", name: "Paper Reams, Notebooks & Stationery" },
      { slug: "disposable-food-packaging", name: "Disposable Cups & Food Containers" },
    ],
  },
  {
    slug: "baby-toys",
    name: "Baby, Kids & Toys",
    icon: "Baby",
    hub: "Lahore / Karachi",
    subcategories: [
      { slug: "baby-diapers-wipes", name: "Baby Diapers, Wipes & Care" },
      { slug: "baby-clothing-rompers", name: "Baby Clothing, Rompers & Sets" },
      { slug: "strollers-cribs", name: "Strollers, Walkers & Cribs" },
      { slug: "educational-wooden-toys", name: "Educational & Wooden Toys" },
      { slug: "kids-shoes-school-bags", name: "Kids Footwear & School Bags" },
    ],
  },
];

export const hubs = [
  { city: "Sialkot", known: "Sports goods & surgical tools" },
  { city: "Faisalabad", known: "Home textiles & yarn" },
  { city: "Lahore", known: "Electronics, leather & apparel" },
  { city: "Karachi", known: "Auto parts, packaging & rugs" },
];

export const payments = [
  { id: "cod", label: "Cash on delivery" },
  { id: "bank", label: "Bank transfer" },
  { id: "jazzcash", label: "JazzCash" },
  { id: "easypaisa", label: "Easypaisa" },
];

export const SHIPPING_OPTIONS = [
  { id: "self_pick", label: "Self Pick (Supplier Hub)", note: "Collect directly — Rs 0", fee: 0 },
  { id: "standard", label: "Standard Delivery (3–5 Days)", note: "Courier / B2B cargo across Pakistan", fee: 450 },
  { id: "express", label: "Express Cargo (24–48h)", note: "Priority fast dispatch", fee: 950 },
];

export function getShippingOption(id) {
  return SHIPPING_OPTIONS.find((item) => item.id === id) || SHIPPING_OPTIONS[1];
}

export const PHONE = /^(?:(?:\+?92[- ]?\d(?:[- ]?\d){9})|(?:\d(?:[- ]?\d){10}))$/;

export function sanitizeMobileInput(rawValue) {
  const raw = String(rawValue ?? "");
  let cleaned = "";
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === "+" && i === 0) cleaned += ch;
    else if ((ch >= "0" && ch <= "9") || ch === " " || ch === "-") cleaned += ch;
  }
  const maxDigits = cleaned.startsWith("+92") ? 12 : 11;
  let digitCount = 0;
  let result = "";
  for (const ch of cleaned) {
    if (ch >= "0" && ch <= "9") {
      if (digitCount >= maxDigits) continue;
      digitCount += 1;
    }
    result += ch;
  }
  return result;
}

export function categoryBySlug(slug) {
  return categories.find((category) => category.slug === slug);
}

export function subcategoryBySlug(categorySlug, subSlug) {
  const cat = categoryBySlug(categorySlug);
  if (!cat || !subSlug) return null;
  return (cat.subcategories || []).find((sub) => sub.slug === subSlug) || null;
}

export function getSupplier(id) {
  return suppliers.find((supplier) => supplier.id === id);
}

export function filterProducts(
  list,
  supplierList,
  { category, sub, q, minPrice, maxPrice, maxMoq, city, verifiedOnly, sort } = {}
) {
  const query = q?.trim().toLowerCase();
  const minP = Number(minPrice) || 0;
  const maxP = Number(maxPrice) || 0;
  const moqLimit = Number(maxMoq) || 0;
  const cityFilter = city?.trim().toLowerCase();
  const activeSub = category && sub ? subcategoryBySlug(category, sub) : null;
  const subTerms = activeSub
    ? activeSub.name
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length >= 3 && w !== "and")
    : [];

  const filtered = list.filter((product) => {
    if (category && product.category !== category) return false;
    if (sub) {
      if (product.subcategory) {
        if (product.subcategory !== sub) return false;
      } else if (subTerms.length > 0) {
        const text = `${product.title} ${product.description || ""}`.toLowerCase();
        if (!subTerms.some((term) => text.includes(term))) return false;
      }
    }
    const supplier = supplierList.find((item) => item.id === product.supplierId);
    if (verifiedOnly && !supplier?.verified) return false;
    if (cityFilter && (supplier?.city || "").toLowerCase() !== cityFilter) return false;
    if (moqLimit > 0 && product.moq > moqLimit) return false;
    const range = priceRange(product);
    if (minP > 0 && range.max < minP) return false;
    if (maxP > 0 && range.min > maxP) return false;
    if (query) {
      const haystack = `${product.title} ${product.description} ${supplier?.name ?? ""} ${supplier?.city ?? ""}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  if (sort === "top_selling") {
    return [...filtered].sort((a, b) => (b.sold || 0) - (a.sold || 0));
  }
  if (sort === "price_asc") {
    return [...filtered].sort((a, b) => priceRange(a).min - priceRange(b).min);
  }
  if (sort === "price_desc") {
    return [...filtered].sort((a, b) => priceRange(b).min - priceRange(a).min);
  }
  if (sort === "newest") {
    return [...filtered].sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  }
  return filtered;
}

export function priceForQty(product, qty) {
  return (product.tiers.filter((tier) => qty >= tier.minQty).at(-1) ?? product.tiers[0]).price;
}

export function priceRange(product) {
  const prices = product.tiers.map((tier) => tier.price);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

export function formatRs(value) {
  return `Rs ${String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

export function quoteCart(lines, catalogProducts) {
  if (lines.length === 0) return { ok: false, error: "Your cart is empty" };
  const priced = [];
  for (const line of lines) {
    const product = catalogProducts.find((item) => item.id === line.productId);
    if (!product) return { ok: false, error: "A product in your cart is no longer available" };
    const safeQty = Math.floor(Number(line.quantity) || 0);
    if (safeQty < 1) {
      return { ok: false, error: `Quantity for "${product.title}" must be at least 1` };
    }
    const unitPrice = line.isSample
      ? Number(product.samplePrice) || priceForQty(product, 1)
      : priceForQty(product, safeQty);
    priced.push({
      productId: product.id,
      title: line.isSample ? `${product.title} (Sample)` : product.title,
      unit: product.unit,
      unitPrice,
      quantity: line.quantity,
      lineTotal: unitPrice * line.quantity,
      image: product.image,
      supplierId: product.supplierId,
      isSample: Boolean(line.isSample),
      variant: line.variant || "",
      oemNote: line.oemNote || "",
    });
  }
  return { ok: true, lines: priced, total: priced.reduce((sum, line) => sum + line.lineTotal, 0) };
}

export function productsForSupplier(supplierId, list = products) {
  return list.filter((product) => product.supplierId === supplierId);
}

export function readUploadFile(file, maxWidth = 800, quality = 0.7) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("No file selected"));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.onload = () => {
      const result = String(reader.result || "");
      if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
        resolve({ name: file.name, type: file.type, dataUrl: result });
        return;
      }
      const img = new Image();
      img.onerror = () => resolve({ name: file.name, type: file.type, dataUrl: result });
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({ name: file.name, type: file.type, dataUrl: result });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve({
          name: file.name,
          type: "image/jpeg",
          dataUrl: canvas.toDataURL("image/jpeg", quality),
        });
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function slugifyText(value) {
  return String(value ?? "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function evaluateProductListing(input = {}) {
  const title = String(input.title ?? "").trim();
  const category = String(input.category ?? "").trim();
  const description = String(input.description ?? "").trim();
  const unit = String(input.unit ?? "").trim();
  const moq = Math.floor(Number(input.moq) || 0);
  const price = Number(input.price) || 0;
  const salePrice = Number(input.salePrice) || 0;
  const images = Array.isArray(input.images) ? input.images.filter(Boolean) : [];

  const seoKeyword = String(input.seoKeyword ?? "").trim();
  const seoTitle = String(input.seoTitle ?? "").trim();
  const seoDescription = String(input.seoDescription ?? "").trim();
  const seoTagsRaw = String(input.seoTags ?? "").trim();
  const seoTags = seoTagsRaw
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  const seoSlug = slugifyText(input.seoSlug || title);

  const kwLower = seoKeyword.toLowerCase();
  const hasKw = kwLower.length >= 3;
  const titleHasKw = hasKw && title.toLowerCase().includes(kwLower);
  const descHasKw = hasKw && description.toLowerCase().includes(kwLower);
  const seoTitleHasKw = hasKw && seoTitle.toLowerCase().includes(kwLower);
  const seoDescHasKw = hasKw && seoDescription.toLowerCase().includes(kwLower);

  let score = 0;

  // 1. Product Name (max 15)
  if (title.length >= 10) score += 10;
  else if (title.length >= 5) score += 5;
  if (title.length >= 20 && titleHasKw) score += 5;
  else if (titleHasKw || title.length >= 20) score += 3;

  // 2. Product Description (max 20)
  if (description.length >= 60) score += 10;
  else if (description.length >= 30) score += 5;
  if (description.length >= 140) score += 5;
  if (descHasKw) score += 5;

  // 3. Images 1-8 (max 15)
  if (images.length >= 1) score += 10;
  if (images.length >= 2 && images.length <= 8) score += 5;

  // 4. Pricing (max 5)
  if (price > 0 && salePrice > 0 && salePrice <= price) score += 5;

  // 5. Focus Keyword (max 10)
  if (seoKeyword.length >= 3) score += 10;

  // 6. SEO Meta Title (max 15)
  if (seoTitle.length >= 25 && seoTitle.length <= 65) score += 10;
  else if (seoTitle.length >= 15) score += 5;
  if (seoTitleHasKw) score += 5;

  // 7. SEO Meta Description (max 10)
  if (seoDescription.length >= 70 && seoDescription.length <= 160) score += 5;
  else if (seoDescription.length >= 40) score += 3;
  if (seoDescHasKw) score += 5;

  // 8. SEO Tags & Slug (max 10)
  if (seoTags.length >= 3) score += 10;
  else if (seoTags.length >= 1) score += 5;

  score = Math.min(100, Math.round(score));

  const checks = [
    {
      key: "title",
      label: "Product name",
      requiredOk: title.length >= 5,
      idealOk: title.length >= 20 && titleHasKw,
      detail:
        title.length < 5
          ? "Missing — enter at least 5 characters"
          : !titleHasKw && hasKw
            ? `${title.length} chars — include focus keyword "${seoKeyword}" (+2 SEO pts)`
            : `${title.length} chars ready`,
    },
    {
      key: "category",
      label: "Category",
      requiredOk: Boolean(category),
      idealOk: Boolean(category),
      detail: category ? "Selected" : "Missing — select a product category",
    },
    {
      key: "images",
      label: "Product images (1 to 8)",
      requiredOk: images.length >= 1 && images.length <= 8,
      idealOk: images.length >= 2 && images.length <= 8,
      detail:
        images.length === 0
          ? "Missing — upload at least 1 image (max 8)"
          : images.length > 8
            ? `${images.length} images — max 8 images allowed`
            : images.length === 1
              ? "1 / 8 uploaded — add 1+ more photo for +5 SEO pts"
              : `${images.length} / 8 uploaded`,
    },
    {
      key: "pricing",
      label: "Regular price & Sale price",
      requiredOk: price > 0 && salePrice > 0 && salePrice <= price,
      idealOk: price > 0 && salePrice > 0 && salePrice <= price,
      detail:
        price <= 0
          ? "Missing — enter regular price (PKR)"
          : salePrice <= 0
            ? "Missing — enter sale price (PKR)"
            : salePrice > price
              ? "Sale price must be less than or equal to regular price"
              : `Regular Rs ${price} · Sale Rs ${salePrice}`,
    },
    {
      key: "moq",
      label: "MOQ & Unit",
      requiredOk: moq >= 1 && unit.length >= 1,
      idealOk: moq >= 1 && unit.length >= 1,
      detail: moq >= 1 && unit ? `Min. order ${moq} ${unit}` : "Missing — enter valid MOQ and unit",
    },
    {
      key: "description",
      label: "Product description",
      requiredOk: description.length >= 30,
      idealOk: description.length >= 140 && descHasKw,
      detail:
        description.length < 30
          ? `Missing — ${description.length}/30 min chars needed`
          : description.length < 140
            ? `${description.length} chars — write 140+ chars${hasKw && !descHasKw ? ` & include "${seoKeyword}"` : ""} for full SEO pts`
            : hasKw && !descHasKw
              ? `Include focus keyword "${seoKeyword}" in description (+5 SEO pts)`
              : `${description.length} chars with focus keyword`,
    },
    {
      key: "seoKeyword",
      label: "SEO Focus Keyword",
      requiredOk: seoKeyword.length >= 3,
      idealOk: seoKeyword.length >= 3,
      detail: seoKeyword.length >= 3 ? `"${seoKeyword}"` : "Missing — required (min 3 chars)",
    },
    {
      key: "seoTitle",
      label: "SEO Meta Title",
      requiredOk: seoTitle.length >= 15,
      idealOk: seoTitle.length >= 25 && seoTitle.length <= 65 && seoTitleHasKw,
      detail:
        seoTitle.length < 15
          ? `Missing — ${seoTitle.length}/15 min chars (25–65 ideal)`
          : seoTitle.length < 25 || seoTitle.length > 65
            ? `${seoTitle.length} chars — keep 25–65 chars for best score`
            : hasKw && !seoTitleHasKw
              ? `Include "${seoKeyword}" in SEO title (+5 SEO pts)`
              : `${seoTitle.length} chars (optimal)`,
    },
    {
      key: "seoDescription",
      label: "SEO Meta Description",
      requiredOk: seoDescription.length >= 40,
      idealOk: seoDescription.length >= 70 && seoDescription.length <= 160 && seoDescHasKw,
      detail:
        seoDescription.length < 40
          ? `Missing — ${seoDescription.length}/40 min chars (70–160 ideal)`
          : seoDescription.length < 70 || seoDescription.length > 160
            ? `${seoDescription.length} chars — aim for 70–160 chars`
            : hasKw && !seoDescHasKw
              ? `Include "${seoKeyword}" in meta description (+5 SEO pts)`
              : `${seoDescription.length} chars (optimal)`,
    },
    {
      key: "seoTags",
      label: "SEO Tags (comma-separated)",
      requiredOk: seoTags.length >= 1,
      idealOk: seoTags.length >= 3,
      detail:
        seoTags.length === 0
          ? "Missing — add at least 1 search tag (3+ for full SEO pts)"
          : seoTags.length < 3
            ? `${seoTags.length} tag(s) — add ${3 - seoTags.length} more tag(s) for +5 SEO pts`
            : `${seoTags.length} tags added`,
    },
  ];

  const missingRequired = checks.filter((item) => !item.requiredOk);
  const seoPassed = score >= 70;
  const canPublish = missingRequired.length === 0 && seoPassed;

  return {
    score,
    seoPassed,
    canPublish,
    checks,
    missingRequired,
    seoSlug,
    seoTags,
  };
}

export const QUOTE_TARGET_HOURS = 24;
export const QUOTE_MAX_HOURS = 48;

export function getSlaStatus(createdAt, deadlineAt, completedAt = null) {
  const startMs = new Date(createdAt || Date.now()).getTime();
  const maxMs = deadlineAt ? new Date(deadlineAt).getTime() : startMs + QUOTE_MAX_HOURS * 3600 * 1000;
  const targetMs = startMs + QUOTE_TARGET_HOURS * 3600 * 1000;
  const nowMs = completedAt ? new Date(completedAt).getTime() : Date.now();
  const remainingMs = maxMs - nowMs;
  const elapsedHours = Math.max(0, (nowMs - startMs) / (3600 * 1000));
  const absMs = Math.abs(remainingMs);
  const remainingHours = Math.floor(absMs / (3600 * 1000));
  const remainingMinutes = Math.floor((absMs % (3600 * 1000)) / (60 * 1000));

  if (completedAt) {
    const onTime = nowMs <= maxMs;
    const within24 = nowMs <= targetMs;
    const hrs = Math.max(1, Math.round(elapsedHours));
    return {
      expired: !onTime,
      within24,
      inExtendedWindow: !within24 && onTime,
      elapsedHours: Math.round(elapsedHours * 10) / 10,
      label: within24
        ? `Fulfilled in ${hrs}h (≤24h)`
        : onTime
          ? `Fulfilled in ${hrs}h (24–48h)`
          : `Completed after ${hrs}h (>48h)`,
      tone: onTime ? "primary" : "destructive",
    };
  }

  if (remainingMs <= 0) {
    return {
      expired: true,
      within24: false,
      inExtendedWindow: false,
      remainingMs: 0,
      label: "Expired (48h max passed)",
      tone: "destructive",
    };
  }

  const within24 = nowMs <= targetMs;
  const timeLeft = `${remainingHours}h ${remainingMinutes}m left`;
  return {
    expired: false,
    within24,
    inExtendedWindow: !within24,
    remainingMs,
    label: within24 ? `24–48h SLA · ${timeLeft}` : `Final 24–48h · ${timeLeft}`,
    tone: within24 ? "primary" : "cta",
  };
}

