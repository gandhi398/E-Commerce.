// backend/vercel.ts
import express from "express";

// backend/routes/api.ts
import { createHmac, timingSafeEqual } from "node:crypto";
import { Router } from "express";

// backend/data/catalog.ts
var hoursFromNow = (h) => new Date(Date.now() + h * 60 * 60 * 1e3).toISOString();
var PRODUCT_CATEGORIES = [
  "Audio",
  "Fashion",
  "Watches",
  "Home & Decor",
  "Cameras",
  "Electronics",
  "Beauty"
];
var CATEGORIES = ["All", ...PRODUCT_CATEGORIES];
var FLAGSHIP_PRODUCTS = [
  {
    id: "prod-kaveri-anc-headphones",
    sku: "UTV-AUD-101",
    title: "Kaveri Studio ANC Over-Ear Wireless Headphones",
    brand: "Kaveri Audio",
    category: "Audio",
    description: "Engineered with 40mm beryllium-coated drivers and adaptive hybrid noise cancellation up to 42dB. Finished in matte charcoal with brushed saffron-copper hinges and memory-foam ear cushions for 50 hours of continuous festive travel and studio listening.",
    price: 12999,
    mrp: 19999,
    stock: 28,
    ratingAvg: 4.7,
    reviewCount: 342,
    imageUrl: "/src/assets/images/product_flagship_headphones_1797844587810.jpg",
    fallbackTone: "charcoal-copper",
    sellerName: "UtsavKart Assured",
    warranty: "2 Year Brand Warranty",
    highlights: [
      "42dB Hybrid Active Noise Cancellation",
      "50 hours playtime with USB-C fast charge",
      "Multipoint Bluetooth 5.4 & Lossless Aux",
      "Brushed saffron-copper folding hinges"
    ],
    specs: {
      Driver: "40mm Dynamic",
      Battery: "50 Hours (ANC On)",
      Charging: "10 min = 5 hrs playback",
      Weight: "268 g",
      Connectivity: "Bluetooth 5.4 / 3.5mm"
    },
    isFlashDeal: true,
    flashDealEndsAt: hoursFromNow(14)
  },
  {
    id: "prod-jaipur-silk-kurta",
    sku: "UTV-FSH-204",
    title: "Banarasi Handloom Silk Festive Bandhgala Jacket",
    brand: "Kesariya Looms",
    category: "Fashion",
    description: "Handwoven in small batches using mulberry-blend silk yarns in warm saffron gold and ivory. Tailored with a crisp Mandarin collar, carved wooden buttons, and breathable cotton lining ideal for Diwali gatherings, weddings, and evening receptions.",
    price: 4499,
    mrp: 8999,
    stock: 19,
    ratingAvg: 4.8,
    reviewCount: 186,
    imageUrl: "/src/assets/images/product_festive_kurta_1797844590182.jpg",
    fallbackTone: "saffron-ivory",
    sellerName: "Kesariya Official",
    warranty: "7 Day Easy Return & Size Exchange",
    highlights: [
      "Handloom woven saffron-ivory jacquard motif",
      "Breathable soft cotton inner lining",
      "Tailored slim-comfort festive silhouette",
      "Dry clean recommended"
    ],
    specs: {
      Fabric: "Silk Cotton Blend",
      Weave: "Handloom Jacquard",
      Collar: "Mandarin Band Collar",
      Fit: "Regular Festive Fit",
      Origin: "Varanasi, India"
    },
    isFlashDeal: true,
    flashDealEndsAt: hoursFromNow(9)
  },
  {
    id: "prod-chronos-titanium-watch",
    sku: "UTV-WTC-309",
    title: "Vajra Pro Titanium AMOLED Smartwatch \u2014 Saddle Edition",
    brand: "Vajra Labs",
    category: "Watches",
    description: "Forged Grade-5 brushed titanium case paired with curved sapphire crystal and a full-grain dark saddle leather strap. Tracks ECG, dual-band GPS routes, SpO2, skin temperature, and UPI tap-and-pay compatibility with 10-day battery endurance.",
    price: 16499,
    mrp: 24999,
    stock: 14,
    ratingAvg: 4.6,
    reviewCount: 274,
    imageUrl: "/src/assets/images/product_smartwatch_pro_1797844589825.jpg",
    fallbackTone: "titanium-slate",
    sellerName: "UtsavKart Assured",
    warranty: "1 Year Replacement Warranty",
    highlights: [
      '1.92" LTPO Sapphire Curved AMOLED Display',
      "Grade-5 titanium chassis, 5ATM waterproof",
      "10-day battery life with magnetic dock",
      "Dual-band GPS & Bluetooth calling"
    ],
    specs: {
      Case: "45mm Brushed Titanium",
      Display: "410 \xD7 502 AMOLED",
      Strap: "22mm Italian Saddle Leather",
      WaterRating: "5 ATM (50m)",
      Sensors: "ECG, SpO2, HR, GPS"
    },
    isFlashDeal: true,
    flashDealEndsAt: hoursFromNow(18)
  },
  {
    id: "prod-moradabad-brass-lamp",
    sku: "UTV-HMD-412",
    title: "Hammered Brass Table Lamp & Geometric Diya Set",
    brand: "Dhatu Atelier",
    category: "Home & Decor",
    description: "A handcrafted festive lighting duo combining a matte-black and hammered-brass linen shade lamp with a faceted solid brass geometric diya bowl. Designed to cast warm architectural light across consoles, dining tables, and entryway niches.",
    price: 3299,
    mrp: 5999,
    stock: 35,
    ratingAvg: 4.9,
    reviewCount: 129,
    imageUrl: "/src/assets/images/product_brass_decor_1797844590247.jpg",
    fallbackTone: "brass-linen",
    sellerName: "Dhatu Crafts India",
    warranty: "7 Day Easy Return \xB7 6 Month Finish Guarantee",
    highlights: [
      "Solid hand-hammered Moradabad brass finish",
      "Natural unbleached linen drum shade included",
      "Matching geometric brass diya candle bowl",
      "Braided charcoal cord with inline dimmer switch"
    ],
    specs: {
      Material: "Brass & Matte Powder Steel",
      LampHeight: "34 cm",
      BulbSocket: "E27 Warm LED (Included)",
      DiyaWeight: "420 g solid brass",
      Origin: "Moradabad, India"
    },
    isFlashDeal: true,
    flashDealEndsAt: hoursFromNow(11)
  },
  {
    id: "prod-leher-mirrorless-camera",
    sku: "UTV-CAM-505",
    title: "Leher X200 Compact Mirrorless Camera (23mm f/2)",
    brand: "Leher Optics",
    category: "Cameras",
    description: "Built for travel storytellers and creators, the Leher X200 houses a 26MP APS-C sensor inside a tactile matte-black and brushed-silver magnesium body. Ships with a sharp 23mm f/2 weather-sealed prime lens and braided cognac leather wrist strap.",
    price: 58999,
    mrp: 72999,
    stock: 7,
    ratingAvg: 4.8,
    reviewCount: 94,
    imageUrl: "/src/assets/images/product_mirrorless_camera_1797844588199.jpg",
    fallbackTone: "obsidian-silver",
    sellerName: "UtsavKart Assured",
    warranty: "2 Year India Service Warranty",
    highlights: [
      "26.1MP APS-C CMOS Sensor with 4K 60fps Video",
      "Fast 23mm f/2 multi-coated prime lens",
      "Classic tactile shutter & exposure dials",
      "Includes braided cognac leather wrist strap"
    ],
    specs: {
      Sensor: "26.1MP APS-C",
      Video: "4K / 60fps 10-bit",
      Lens: "23mm f/2 Equivalent 35mm",
      Weight: "432 g body only",
      Storage: "Dual UHS-II SD"
    },
    isFlashDeal: false
  },
  {
    id: "prod-deccan-soundbar-pro",
    sku: "UTV-ELC-608",
    title: "Deccan Acoustic 5.1 Dolby Atmos Soundbar System",
    brand: "Kaveri Audio",
    category: "Electronics",
    description: "Cinema-grade room sound wrapped in charcoal acoustic fabric and warm copper trim. Features dedicated wireless subwoofer, dual up-firing height channels, HDMI eARC pass-through, and custom dialogue clarity tuning for movies and live cricket.",
    price: 21999,
    mrp: 34999,
    stock: 11,
    ratingAvg: 4.5,
    reviewCount: 215,
    imageUrl: "/src/assets/images/product_electronics_soundbar_1797846246753.jpg",
    fallbackTone: "charcoal-copper",
    sellerName: "UtsavKart Assured",
    warranty: "1 Year On-Site Warranty",
    highlights: [
      "480W RMS true 5.1 Dolby Atmos output",
      "8-inch wireless deep-bass subwoofer",
      "HDMI eARC, Optical, and Bluetooth 5.3",
      "Wall-mount template & brackets included"
    ],
    specs: {
      Power: "480W RMS",
      Channels: "5.1 with Up-firing Drivers",
      Subwoofer: '8" Wireless',
      Dimensions: "98 \xD7 11 \xD7 6.5 cm",
      Audio: "Dolby Atmos / DTS:X"
    },
    isFlashDeal: false
  },
  {
    id: "prod-sandalwood-oud-elixir",
    sku: "UTV-BTY-701",
    title: "Mysore Sandalwood & Saffron Extrait de Parfum (100ml)",
    brand: "Aranya Botanicals",
    category: "Beauty",
    description: "Small-batch aged extrait blending warm Kashmir saffron threads, creamy Mysore sandalwood, roasted cardamom, and dark amber resin. Housed in a heavy smoked-charcoal glass flacon with solid brass atomizer cap.",
    price: 3899,
    mrp: 5499,
    stock: 42,
    ratingAvg: 4.7,
    reviewCount: 168,
    imageUrl: "/src/assets/images/product_beauty_parfum_1797846248954.jpg",
    fallbackTone: "saffron-ivory",
    sellerName: "Aranya Official",
    warranty: "Authentic Seal Guaranteed",
    highlights: [
      "30% pure perfume oil concentration",
      "12+ hour skin longevity in humid climates",
      "Notes: Saffron, Cardamom, Sandalwood, Amber",
      "Vegan, IFRA-certified, cruelty-free"
    ],
    specs: {
      Volume: "100 ml",
      Concentration: "Extrait de Parfum",
      TopNotes: "Kashmir Saffron, Cardamom",
      BaseNotes: "Mysore Sandalwood, Resin",
      Origin: "Bengaluru, India"
    },
    isFlashDeal: false
  },
  {
    id: "prod-suryakant-desk-charger",
    sku: "UTV-ELC-814",
    title: "Surya 3-in-1 Qi2 Magnetic Folding Charging Stand",
    brand: "Vajra Labs",
    category: "Electronics",
    description: "Machined anodized charcoal aluminum travel station that simultaneously fast-charges your smartphone (15W Qi2), wireless earbuds, and smartwatch. Folds flat to wallet thickness with a braided 2m saffron-weave USB-C cable.",
    price: 2799,
    mrp: 4999,
    stock: 54,
    ratingAvg: 4.6,
    reviewCount: 308,
    imageUrl: "/src/assets/images/product_electronics_charger_1797846250579.jpg",
    fallbackTone: "titanium-slate",
    sellerName: "UtsavKart Assured",
    warranty: "18 Month Brand Warranty",
    highlights: [
      "15W Qi2 certified magnetic fast charging",
      "Anodized aerospace aluminum folding hinge",
      "Integrated temperature & surge protection",
      "Includes 35W GaN adapter in box"
    ],
    specs: {
      Output: "15W Phone + 5W Watch + 5W Buds",
      Material: "CNC Aluminum",
      Weight: "195 g",
      Cable: "2m Braided USB-C",
      Certification: "Qi2 & BIS Approved"
    },
    isFlashDeal: false
  },
  {
    id: "prod-malabar-copper-carafe",
    sku: "UTV-HMD-902",
    title: "Artisanal Hammered Copper Water Carafe & Tumbler Duo",
    brand: "Dhatu Atelier",
    category: "Home & Decor",
    description: "Pure food-grade hammered copper bedside carafe (950ml) with two matching tumblers featuring lacquer-sealed exteriors that resist tarnishing while keeping interiors pure and easy to clean.",
    price: 1899,
    mrp: 2999,
    stock: 4,
    ratingAvg: 4.8,
    reviewCount: 89,
    imageUrl: "/src/assets/images/product_decor_copper_1797846598421.jpg",
    fallbackTone: "brass-linen",
    sellerName: "Dhatu Crafts India",
    warranty: "7 Day Easy Return \xB7 1 Year Finish Warranty",
    highlights: [
      "99.9% pure food-grade hammered copper",
      "Includes 950ml carafe & 2 matching tumblers",
      "Gift-ready charcoal festive box packaging",
      "Easy lemon-salt care guide enclosed"
    ],
    specs: {
      Capacity: "950 ml Carafe / 280 ml Tumbler",
      Pieces: "3 Piece Set",
      Finish: "Hand-Hammered Lacquer",
      Weight: "690 g total",
      Origin: "Jaipur, India"
    },
    isFlashDeal: false
  }
];
var RECIPES = {
  Audio: {
    code: "AUD",
    brands: ["Kaveri Audio", "NavaSound", "Swar Acoustics", "Raga Labs", "Malhar Hi-Fi", "Vayu Audio", "Sangeet Pro", "Tala Sound", "Dhwani", "Megh Audio"],
    models: [
      "True Wireless ANC Earbuds",
      "Studio Monitor Headphones",
      "Portable Bluetooth Party Speaker",
      "Open-Ear Sport Earphones",
      "USB Condenser Podcast Mic",
      "Wired Hi-Res In-Ear Monitors",
      "Compact Soundbar 2.1",
      "Neckband Bass Earphones",
      "Desktop Bookshelf Speakers",
      "Wireless Karaoke Mic System"
    ],
    variants: ["Charcoal Edition", "Copper Trim", "Matte Slate", "Saffron Acoustic", "Pro Series"],
    priceRange: [1299, 18999],
    tone: "charcoal-copper",
    seller: "UtsavKart Assured",
    warranty: "1 Year Brand Warranty \xB7 7 Day Easy Return",
    photoPool: [],
    buildSpecs: (i, brand, variant) => ({
      Brand: brand,
      Edition: variant,
      Connectivity: i % 2 === 0 ? "Bluetooth 5.4 / USB-C" : "Bluetooth 5.3 / Aux",
      Battery: `${18 + i % 7 * 6} Hours Playback`,
      WaterResistance: i % 3 === 0 ? "IPX5 Splashproof" : "IPX4 Daily Resistant"
    }),
    buildHighlights: (model, variant) => [
      `${variant} custom acoustic tuning for clear vocals`,
      `Balanced bass signature crafted for ${model.toLowerCase()}`,
      "USB-C rapid charge and multi-device pairing",
      "Covered by 7-day hassle-free returns"
    ],
    buildDescription: (brand, model, variant) => `Designed by ${brand}, this ${model} (${variant}) combines low-distortion drivers with comfortable all-day ergonomics. Tuned for crisp dialogue, deep punchy lows, and dependable wireless stability for work calls, travel, and festive playlists.`
  },
  Fashion: {
    code: "FSH",
    brands: ["Kesariya Looms", "Vastra House", "Indigo Guild", "Zari Studio", "Kalamkari Co", "Deccan Threads", "Sutra Atelier", "Rajasthani Weaves", "LoomCraft", "Banares Edit"],
    models: [
      "Handloom Silk Kurta Set",
      "Embroidered Nehru Jacket",
      "Chanderi Festive Dupatta",
      "Linen Mandarin Collar Shirt",
      "Banarasi Brocade Stole",
      "Tailored Festive Sherwani",
      "Block-Print Cotton Kurta",
      "Raw Silk Bandi Vest",
      "Pure Tussar Silk Saree",
      "Pleated Palazzo Ethnic Set"
    ],
    variants: ["Saffron Gold", "Warm Ivory", "Charcoal Weave", "Deep Marigold", "Sandstone"],
    priceRange: [1199, 12499],
    tone: "saffron-ivory",
    seller: "Kesariya Official",
    warranty: "7 Day Easy Return & Size Exchange",
    photoPool: [],
    buildSpecs: (i, brand, variant) => ({
      Brand: brand,
      Colorway: variant,
      Fabric: i % 2 === 0 ? "Mulberry Silk Cotton Blend" : "Handspun Breathable Linen",
      Fit: i % 3 === 0 ? "Tailored Festive Fit" : "Comfort Regular Fit",
      Care: i % 2 === 0 ? "Dry Clean Only" : "Gentle Cold Hand Wash"
    }),
    buildHighlights: (model, variant) => [
      `Authentic artisanal weave in ${variant}`,
      `Soft inner lining suited for warm festive evenings`,
      `Quality-checked stitching on every ${model.toLowerCase()}`,
      "Free 7-day returns & instant size exchange"
    ],
    buildDescription: (brand, model, variant) => `Crafted by ${brand}, this ${model} in ${variant} celebrates Indian textile heritage with contemporary tailoring. Breathable natural yarns, refined buttons, and durable seams make it effortless for celebrations, office festivities, and family gatherings.`
  },
  Watches: {
    code: "WTC",
    brands: ["Vajra Labs", "Kaal Horology", "Surya Watch Co", "Tempo India", "Astra Time", "ChronoCraft", "Tara Studio", "Shikhar Wear", "Samay Reserve", "Krono"],
    models: [
      "Titanium AMOLED Smartwatch",
      "Automatic Mechanical Dress Watch",
      "Chronograph Sapphire Quartz",
      "Ultra Rugged GPS Sports Watch",
      "Slim Minimalist Mesh Watch",
      "Solar Field Analog Watch",
      "Ceramic Bezel Hybrid Watch",
      "Dual-Time GMT Traveler Watch",
      "Rose Brass Festive Dress Watch",
      "Fitness Calling Smart Band Pro"
    ],
    variants: ["Obsidian Strap", "Saddle Leather", "Brushed Steel", "Saffron Accent", "Matte Titanium"],
    priceRange: [1999, 28999],
    tone: "titanium-slate",
    seller: "UtsavKart Assured",
    warranty: "1 Year Brand Warranty \xB7 7 Day Easy Return",
    photoPool: [],
    buildSpecs: (i, brand, variant) => ({
      Brand: brand,
      Finish: variant,
      CaseDiameter: `${38 + i % 4 * 2} mm`,
      WaterResistance: i % 2 === 0 ? "5 ATM (50m)" : "10 ATM (100m)",
      Glass: i % 3 === 0 ? "Sapphire Crystal" : "Hardened Mineral Glass"
    }),
    buildHighlights: (model, variant) => [
      `${variant} finish built for daily durability`,
      `Precision timekeeping on every ${model.toLowerCase()}`,
      "Scratch-resistant crystal and comfortable hypoallergenic strap",
      "Includes gift-ready charcoal box and 7-day return guarantee"
    ],
    buildDescription: (brand, model, variant) => `Engineered by ${brand}, the ${model} (${variant}) pairs balanced wrist proportions with durable metallurgy and crisp dial legibility. Ideal for formal occasions, fitness routines, and festive gifting.`
  },
  "Home & Decor": {
    code: "HMD",
    brands: ["Dhatu Atelier", "Mitti & Brass", "Kala Ghar", "Udaipur Living", "Chinar Home", "Banyan Craft", "Saffron Nest", "Jaipur Decor", "Ankur Studio", "Kashi Vessels"],
    models: [
      "Hammered Brass Table Lamp",
      "Geometric Diya Candle Set",
      "Pure Copper Serving Jug",
      "Hand-Cast Urli Centerpiece Bowl",
      "Minimalist Pendant Lantern",
      "Ceramic Matte Tea Set (6-Pc)",
      "Woven Cotton Table Runner",
      "Marble Coaster & Tray Duo",
      "Smoked Glass Reed Diffuser",
      "Carved Mango Wood Serving Board"
    ],
    variants: ["Antique Brass", "Matte Charcoal", "Warm Terracotta", "Linen Gold", "Oxidized Copper"],
    priceRange: [899, 8999],
    tone: "brass-linen",
    seller: "Dhatu Crafts India",
    warranty: "7 Day Easy Return \xB7 Craftsmanship Guarantee",
    photoPool: [],
    buildSpecs: (i, brand, variant) => ({
      Brand: brand,
      Finish: variant,
      Material: i % 2 === 0 ? "Solid Brass / Steel" : "Artisanal Ceramic / Hardwood",
      Origin: i % 3 === 0 ? "Moradabad, India" : "Jaipur, India",
      Care: "Wipe dry with soft microfiber cloth"
    }),
    buildHighlights: (model, variant) => [
      `Hand-finished ${variant.toLowerCase()} artisanal detailing`,
      `Designed to elevate living spaces with warm glow`,
      `Protective festive packaging for safe shipping`,
      "7-day easy replacement or return policy"
    ],
    buildDescription: (brand, model, variant) => `Handcrafted for ${brand}, this ${model} in ${variant} blends traditional Indian workshop skill with calm contemporary geometry. A lasting accent piece for dining consoles, reading corners, and thoughtful housewarming gifts.`
  },
  Cameras: {
    code: "CAM",
    brands: ["Leher Optics", "Chitra Gear", "Drishti Labs", "Aperture India", "LensCraft", "Photonix", "Kino Pro", "FocusOne", "Prism Works", "Sagar Optics"],
    models: [
      "Compact Mirrorless Camera Body",
      "Prime 35mm f/1.8 Autofocus Lens",
      "4K Action Vlog Camera",
      "3-Axis Smartphone Gimbal Stabilizer",
      "Carbon Fiber Travel Tripod",
      "Instant Print Analog Camera",
      "Bi-Color Studio LED Panel",
      "Weather-Sealed Camera Backpack",
      "ND Variable Glass Lens Filter",
      "Dual-Slot UHS-II Card Reader Kit"
    ],
    variants: ["Obsidian Matte", "Brushed Silver", "Cognac Strap Kit", "Creator Bundle", "Weather-Sealed"],
    priceRange: [1999, 68999],
    tone: "obsidian-silver",
    seller: "UtsavKart Assured",
    warranty: "2 Year India Service Warranty \xB7 7 Day Return",
    photoPool: [],
    buildSpecs: (i, brand, variant) => ({
      Brand: brand,
      Configuration: variant,
      MountCompatibility: i % 2 === 0 ? 'Universal / Standard 1/4"' : "Full-Frame & APS-C",
      BodyMaterial: i % 3 === 0 ? "Magnesium Alloy" : "Anodized Aluminum",
      Warranty: "2 Years Authorized India"
    }),
    buildHighlights: (model, variant) => [
      `${variant} engineered for crisp field reliability`,
      `Low-weight ergonomic handling for travel shoots`,
      `Includes protective pouch and quick-start guide`,
      "Backed by verified 7-day easy returns"
    ],
    buildDescription: (brand, model, variant) => `Built for storytellers by ${brand}, the ${model} (${variant}) delivers dependable optical precision and tactile build quality in a compact travel footprint. Ready for portraits, street photography, weddings, and 4K content creation.`
  },
  Electronics: {
    code: "ELC",
    brands: ["Vajra Labs", "Kaveri Tech", "Nirman Devices", "AstraCompute", "VoltEdge", "ZestTech", "Indra Electronics", "Pragati Systems", "CoreDeck", "BreezeTech"],
    models: [
      "65W GaN Fast Wall Charger",
      "3-in-1 Qi2 Magnetic Charging Stand",
      "20000mAh PD Power Bank",
      "Mechanical Wireless Keyboard",
      "Ergonomic Vertical Bluetooth Mouse",
      "USB-C 8-in-1 Aluminum Hub",
      '27" QHD IPS Desk Monitor',
      "Smart Wi-Fi Air Purifier Mini",
      "Mesh Wi-Fi 6 Dual-Band Router",
      "Portable NVMe 1TB SSD Drive"
    ],
    variants: ["Charcoal Aluminum", "Graphite Pro", "Saffron Braid", "Compact Series", "FastCharge Gen2"],
    priceRange: [999, 24999],
    tone: "titanium-slate",
    seller: "UtsavKart Assured",
    warranty: "18 Month Replacement Warranty \xB7 7 Day Return",
    photoPool: [],
    buildSpecs: (i, brand, variant) => ({
      Brand: brand,
      Series: variant,
      Certification: "BIS Certified \xB7 Surge Safe",
      Connectivity: i % 2 === 0 ? "USB-C PD 3.1 / Wi-Fi 6" : "USB 3.2 Gen2 / BT 5.3",
      Compatibility: "Windows, macOS, Android & iOS"
    }),
    buildHighlights: (model, variant) => [
      `${variant} with intelligent thermal protection`,
      `Streamlined charcoal aesthetic for tidy desks`,
      "Includes braided cable and quick setup card",
      "Easy 7-day return window for peace of mind"
    ],
    buildDescription: (brand, model, variant) => `Created by ${brand}, this ${model} (${variant}) delivers reliable daily productivity with BIS-certified power safety and minimalist anodized hardware. Engineered for modern work-from-home setups and effortless travel.`
  },
  Beauty: {
    code: "BTY",
    brands: ["Aranya Botanicals", "Kesar Skin", "Veda Pure", "Neem & Saffron", "Lotus Ritual", "Deccan Apothecary", "Sandalwood Co", "Aura Herbals", "Prana Care", "Saffron Dew"],
    models: [
      "Saffron & Vitamin C Glow Serum",
      "Mysore Sandalwood Extrait de Parfum",
      "Kumkumadi Night Repair Oil",
      "Hydrating Rosewater Face Mist",
      "Charcoal Clay Detox Face Mask",
      "Cold-Pressed Almond Body Oil",
      "Ceramide Barrier Daily Moisturizer",
      "SPF 50 Matte Fluid Sunscreen",
      "Shea & Cardamom Lip Balm Duo",
      "Festive Grooming Essential Gift Box"
    ],
    variants: ["30 ml Glass Dropper", "100 ml Reserve", "Travel Mini Trio", "Sensitive Care", "Festive Edition"],
    priceRange: [599, 4499],
    tone: "saffron-ivory",
    seller: "Aranya Official",
    warranty: "Authentic Seal Guaranteed \xB7 7 Day Easy Return",
    photoPool: [],
    buildSpecs: (i, brand, variant) => ({
      Brand: brand,
      PackSize: variant,
      SkinType: i % 2 === 0 ? "All Skin Types" : "Dry & Combination Skin",
      Formulation: "Dermatologically Tested \xB7 Cruelty-Free",
      ShelfLife: "24 Months from Mfg"
    }),
    buildHighlights: (model, variant) => [
      `Clean botanical formula in ${variant.toLowerCase()}`,
      "Free from parabens, sulfates, and harsh mineral oils",
      "Small-batch crafted with traceable Indian ingredients",
      "Sealed tamper-proof packaging with 7-day return support"
    ],
    buildDescription: (brand, model, variant) => `Formulated by ${brand}, this ${model} (${variant}) brings together gentle modern skincare science and heritage botanicals like Kashmir saffron, sandalwood, and cold-pressed seed oils. Balanced for humid Indian weather and daily rituals.`
  }
};
var REAL_PHOTOS = {
  headphones: "/src/assets/images/product_flagship_headphones_1797844587810.jpg",
  earbuds: "/src/assets/images/product_audio_earbuds_1797846249134.jpg",
  speaker: "/src/assets/images/product_audio_speaker_1797846597643.jpg",
  soundbar: "/src/assets/images/product_electronics_soundbar_1797846246753.jpg",
  kurta: "/src/assets/images/product_festive_kurta_1797844590182.jpg",
  saree: "/src/assets/images/product_fashion_saree_1797846249411.jpg",
  shirt: "/src/assets/images/product_fashion_shirt_1797846598607.jpg",
  smartwatch: "/src/assets/images/product_smartwatch_pro_1797844589825.jpg",
  chronograph: "/src/assets/images/product_watch_chronograph_1797846251290.jpg",
  lamp: "/src/assets/images/product_brass_decor_1797844590247.jpg",
  copper: "/src/assets/images/product_decor_copper_1797846598421.jpg",
  camera: "/src/assets/images/product_mirrorless_camera_1797844588199.jpg",
  lens: "/src/assets/images/product_camera_lens_1797846598953.jpg",
  charger: "/src/assets/images/product_electronics_charger_1797846250579.jpg",
  keyboard: "/src/assets/images/product_electronics_keyboard_1797846598805.jpg",
  parfum: "/src/assets/images/product_beauty_parfum_1797846248954.jpg",
  serum: "/src/assets/images/product_beauty_serum_1797846598386.jpg"
};
function pickRealPhotoForProduct(category, title, description) {
  const hay = `${title} ${description}`.toLowerCase();
  if (category === "Audio") {
    if (hay.includes("earbud") || hay.includes("in-ear") || hay.includes("earphone") || hay.includes("neckband")) {
      return REAL_PHOTOS.earbuds;
    }
    if (hay.includes("soundbar")) return REAL_PHOTOS.soundbar;
    if (hay.includes("speaker") || hay.includes("bookshelf") || hay.includes("karaoke") || hay.includes("mic")) {
      return REAL_PHOTOS.speaker;
    }
    return REAL_PHOTOS.headphones;
  }
  if (category === "Fashion") {
    if (hay.includes("saree") || hay.includes("dupatta") || hay.includes("stole") || hay.includes("brocade")) {
      return REAL_PHOTOS.saree;
    }
    if (hay.includes("shirt") || hay.includes("linen") || hay.includes("cotton kurta")) {
      return REAL_PHOTOS.shirt;
    }
    return REAL_PHOTOS.kurta;
  }
  if (category === "Watches") {
    if (hay.includes("smartwatch") || hay.includes("smart band") || hay.includes("amoled") || hay.includes("gps")) {
      return REAL_PHOTOS.smartwatch;
    }
    return REAL_PHOTOS.chronograph;
  }
  if (category === "Home & Decor") {
    if (hay.includes("copper") || hay.includes("jug") || hay.includes("carafe") || hay.includes("urli") || hay.includes("serving") || hay.includes("tea")) {
      return REAL_PHOTOS.copper;
    }
    return REAL_PHOTOS.lamp;
  }
  if (category === "Cameras") {
    if (hay.includes("lens") || hay.includes("filter") || hay.includes("tripod") || hay.includes("gimbal") || hay.includes("card reader")) {
      return REAL_PHOTOS.lens;
    }
    return REAL_PHOTOS.camera;
  }
  if (category === "Electronics") {
    if (hay.includes("soundbar") || hay.includes("dolby")) return REAL_PHOTOS.soundbar;
    if (hay.includes("keyboard") || hay.includes("mouse") || hay.includes("monitor") || hay.includes("hub") || hay.includes("ssd")) {
      return REAL_PHOTOS.keyboard;
    }
    return REAL_PHOTOS.charger;
  }
  if (hay.includes("serum") || hay.includes("oil") || hay.includes("dropper") || hay.includes("moisturizer") || hay.includes("sunscreen") || hay.includes("mask")) {
    return REAL_PHOTOS.serum;
  }
  return REAL_PHOTOS.parfum;
}
function generateProductsForCategory(category, existingCount) {
  const recipe = RECIPES[category];
  const needed = Math.max(0, 50 - existingCount);
  const items = [];
  const [minP, maxP] = recipe.priceRange;
  const span = maxP - minP;
  for (let i = 1; i <= needed; i++) {
    const brand = recipe.brands[(i - 1) % recipe.brands.length];
    const model = recipe.models[(i - 1) % recipe.models.length];
    const variant = recipe.variants[Math.floor((i - 1) / recipe.models.length) % recipe.variants.length];
    const numSuffix = i + 100;
    const ratio = i * 37 % 100 / 100;
    const rawPrice = minP + Math.round(span * ratio);
    const price = Math.max(499, Math.round(rawPrice / 100) * 100 - 1);
    const discountPct = 15 + i * 7 % 36;
    const mrp = Math.max(
      price + 200,
      Math.round(price / (1 - discountPct / 100) / 100) * 100 - 1
    );
    const ratingAvg = Number((3.9 + i * 13 % 11 / 10).toFixed(1));
    const reviewCount = 24 + i * 41 % 680;
    const stock = i % 17 === 0 ? 3 : 8 + i * 11 % 65;
    const slug = `${recipe.code.toLowerCase()}-${String(i).padStart(2, "0")}`;
    const productId = `prod-${slug}`;
    const title = `${brand} ${model} \u2014 ${variant}`;
    const description = recipe.buildDescription(brand, model, variant);
    const imageUrl = pickRealPhotoForProduct(category, title, description);
    items.push({
      id: productId,
      sku: `UTV-${recipe.code}-${numSuffix}`,
      title,
      brand,
      category,
      description,
      price,
      mrp,
      stock,
      ratingAvg: Math.min(4.9, ratingAvg),
      reviewCount,
      imageUrl,
      fallbackTone: recipe.tone,
      sellerName: recipe.seller,
      warranty: recipe.warranty,
      highlights: recipe.buildHighlights(model, variant),
      specs: recipe.buildSpecs(i, brand, variant),
      isFlashDeal: i === 1 && category === "Electronics",
      ...i === 1 && category === "Electronics" ? { flashDealEndsAt: hoursFromNow(16) } : {}
    });
  }
  return items;
}
var ALL_PRODUCTS = (() => {
  const counts = {
    Audio: 0,
    Fashion: 0,
    Watches: 0,
    "Home & Decor": 0,
    Cameras: 0,
    Electronics: 0,
    Beauty: 0
  };
  for (const p of FLAGSHIP_PRODUCTS) counts[p.category] += 1;
  const generated = [];
  for (const cat of PRODUCT_CATEGORIES) {
    generated.push(...generateProductsForCategory(cat, counts[cat]));
  }
  return [...FLAGSHIP_PRODUCTS, ...generated];
})();
var SEED_COUPONS = [
  {
    id: "FESTIVE10",
    code: "FESTIVE10",
    description: "10% off on festive orders above \u20B92,000 (up to \u20B91,500)",
    discountType: "percent",
    value: 10,
    minCartValue: 2e3,
    maxDiscount: 1500,
    active: true
  },
  {
    id: "SAFFRON500",
    code: "SAFFRON500",
    description: "Flat \u20B9500 off on orders above \u20B94,999",
    discountType: "flat",
    value: 500,
    minCartValue: 4999,
    maxDiscount: 500,
    active: true
  },
  {
    id: "FIRSTBUY",
    code: "FIRSTBUY",
    description: "Flat \u20B9300 welcome discount on orders above \u20B91,499",
    discountType: "flat",
    value: 300,
    minCartValue: 1499,
    maxDiscount: 300,
    active: true
  }
];
var PINCODE_ZONES = {
  "1": { city: "New Delhi / NCR", state: "Delhi", days: 2, cod: true },
  "2": { city: "Lucknow / Noida", state: "Uttar Pradesh", days: 3, cod: true },
  "3": { city: "Jaipur / Ahmedabad", state: "Rajasthan / Gujarat", days: 3, cod: true },
  "4": { city: "Mumbai / Pune", state: "Maharashtra", days: 2, cod: true },
  "5": { city: "Bengaluru / Hyderabad", state: "Karnataka / Telangana", days: 2, cod: true },
  "6": { city: "Chennai / Kochi", state: "Tamil Nadu / Kerala", days: 2, cod: true },
  "7": { city: "Kolkata / Bhubaneswar", state: "West Bengal / Odisha", days: 3, cod: true },
  "8": { city: "Patna / Ranchi", state: "Bihar / Jharkhand", days: 4, cod: true },
  "9": { city: "Army / Special Zone", state: "India Post", days: 6, cod: false }
};
var TITLE_MATCH = {
  headphones: /headphone/i,
  earbuds: /bud/i,
  speaker: /speaker/i,
  soundbar: /soundbar/i,
  festive_kurta: /kurta/i,
  saree: /saree/i,
  shirt: /shirt/i,
  smartwatch: /watch/i,
  chronograph: /chronograph/i,
  brass_decor: /brass|lamp|diya/i,
  copper: /copper/i,
  mirrorless: /camera/i,
  lens: /lens/i,
  charger: /charg/i,
  keyboard: /keyboard/i,
  parfum: /parfum|perfume|oud|attar/i,
  serum: /serum/i
};
var usedPhotos = /* @__PURE__ */ new Set();
var SEED_PRODUCTS = ALL_PRODUCTS.filter((p) => {
  const key = Object.keys(TITLE_MATCH).find((k) => p.imageUrl.includes(k));
  if (!key || usedPhotos.has(p.imageUrl) || !TITLE_MATCH[key].test(p.title)) return false;
  usedPhotos.add(p.imageUrl);
  return true;
});
function checkPincodeServiceability(rawCode) {
  const code = String(rawCode || "").trim();
  if (!/^[1-9][0-9]{5}$/.test(code)) {
    return {
      valid: false,
      serviceable: false,
      pincode: code,
      message: "Please enter a valid 6-digit Indian pincode."
    };
  }
  const zone = PINCODE_ZONES[code[0]] || PINCODE_ZONES["5"];
  const deliveryDate = new Date(Date.now() + zone.days * 24 * 60 * 60 * 1e3);
  const formattedDate = deliveryDate.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short"
  });
  return {
    valid: true,
    serviceable: true,
    pincode: code,
    city: zone.city,
    state: zone.state,
    estimatedDays: zone.days,
    estimatedDate: formattedDate,
    codAvailable: zone.cod,
    freeDeliveryAbove: 999,
    expressAvailable: zone.days <= 2,
    message: `Delivery by ${formattedDate} to ${zone.city}`
  };
}
function calculateOrderPricing(items, coupon, pincode) {
  const safeItems = Array.isArray(items) ? items : [];
  let mrpTotal = 0;
  let subtotal = 0;
  for (const item of safeItems) {
    const qty = Math.max(0, Math.min(20, Math.floor(Number(item.quantity) || 0)));
    const price = Math.max(0, Number(item.price) || 0);
    const mrp = Math.max(price, Number(item.mrp) || price);
    mrpTotal += mrp * qty;
    subtotal += price * qty;
  }
  const mrpSavings = Math.max(0, mrpTotal - subtotal);
  let couponDiscount = 0;
  let couponApplied = null;
  let couponError = null;
  if (coupon) {
    if (!coupon.active) {
      couponError = `Coupon ${coupon.code} is currently inactive.`;
    } else if (subtotal < coupon.minCartValue) {
      couponError = `Add \u20B9${(coupon.minCartValue - subtotal).toLocaleString("en-IN")} more to unlock ${coupon.code}.`;
    } else if (coupon.discountType === "percent") {
      couponDiscount = Math.min(
        coupon.maxDiscount || Infinity,
        Math.round(subtotal * coupon.value / 100)
      );
      couponApplied = coupon.code;
    } else {
      couponDiscount = Math.min(coupon.maxDiscount || coupon.value, coupon.value);
      couponApplied = coupon.code;
    }
  }
  const afterCoupon = Math.max(0, subtotal - couponDiscount);
  const deliveryFee = subtotal === 0 ? 0 : afterCoupon >= 999 ? 0 : 79;
  const totalAmount = afterCoupon + deliveryFee;
  const serviceability = pincode ? checkPincodeServiceability(pincode) : null;
  return {
    mrpTotal,
    subtotal,
    mrpSavings,
    couponDiscount,
    couponApplied,
    couponError,
    deliveryFee,
    freeDeliveryUnlocked: afterCoupon >= 999 || subtotal === 0,
    amountToFreeDelivery: afterCoupon >= 999 ? 0 : Math.max(0, 999 - afterCoupon),
    totalAmount,
    estimatedDelivery: serviceability?.serviceable ? `By ${serviceability.estimatedDate}` : "3\u20135 business days"
  };
}

// backend/routes/api.ts
var apiRouter = Router();
apiRouter.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "utsavkart-rest-api",
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  });
});
apiRouter.get("/categories", (_req, res) => {
  const counts = { All: SEED_PRODUCTS.length };
  for (const p of SEED_PRODUCTS) {
    counts[p.category] = (counts[p.category] || 0) + 1;
  }
  res.json({ categories: CATEGORIES, counts, total: SEED_PRODUCTS.length });
});
apiRouter.get("/products", (req, res) => {
  const q = String(req.query.q || "").trim().toLowerCase();
  const category = String(req.query.category || "All").trim();
  const brand = String(req.query.brand || "").trim();
  const minPrice = Number(req.query.minPrice || 0);
  const maxPrice = Number(req.query.maxPrice || 1e7);
  const minRating = Number(req.query.minRating || 0);
  const inStock = req.query.inStock === "true";
  const sort = String(req.query.sort || "featured");
  let results = SEED_PRODUCTS.filter((p) => {
    if (category && category !== "All" && p.category !== category) return false;
    if (brand && p.brand !== brand) return false;
    if (p.price < minPrice || p.price > maxPrice) return false;
    if (p.ratingAvg < minRating) return false;
    if (inStock && p.stock <= 0) return false;
    if (q) {
      const hay = `${p.title} ${p.brand} ${p.category} ${p.description}`.toLowerCase();
      return hay.includes(q);
    }
    return true;
  });
  if (sort === "price_asc") results = [...results].sort((a, b) => a.price - b.price);
  else if (sort === "price_desc") results = [...results].sort((a, b) => b.price - a.price);
  else if (sort === "rating") results = [...results].sort((a, b) => b.ratingAvg - a.ratingAvg);
  else if (sort === "discount") {
    results = [...results].sort(
      (a, b) => (b.mrp - b.price) / b.mrp - (a.mrp - a.price) / a.mrp
    );
  }
  res.json({ total: results.length, products: results });
});
apiRouter.get("/products/:id", (req, res) => {
  const id = String(req.params.id || "").trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
    res.status(400).json({ error: "Invalid product ID format." });
    return;
  }
  const product = SEED_PRODUCTS.find((p) => p.id === id);
  if (!product) {
    res.status(404).json({ error: "Product not found." });
    return;
  }
  res.json({ product });
});
apiRouter.get("/deals/flash", (_req, res) => {
  const deals = SEED_PRODUCTS.filter((p) => p.isFlashDeal);
  res.json({ total: deals.length, deals });
});
apiRouter.get("/pincode/:code", (req, res) => {
  const code = String(req.params.code || "").trim();
  const result = checkPincodeServiceability(code);
  if (!result.valid) {
    res.status(400).json(result);
    return;
  }
  res.json(result);
});
apiRouter.get("/coupons", (_req, res) => {
  res.json({ coupons: SEED_COUPONS.filter((c) => c.active) });
});
apiRouter.post("/coupons/validate", (req, res) => {
  const rawCode = String(req.body?.code || "").trim().toUpperCase();
  const subtotal = Math.max(0, Number(req.body?.subtotal || 0));
  const customCoupons = Array.isArray(req.body?.availableCoupons) ? req.body.availableCoupons : SEED_COUPONS;
  if (!/^[A-Z0-9]{3,24}$/.test(rawCode)) {
    res.status(400).json({ valid: false, message: "Enter a valid alphanumeric coupon code." });
    return;
  }
  const coupon = customCoupons.find((c) => c.code === rawCode);
  if (!coupon) {
    res.status(404).json({ valid: false, message: `Coupon "${rawCode}" was not found.` });
    return;
  }
  if (!coupon.active) {
    res.status(400).json({ valid: false, message: `Coupon "${rawCode}" is no longer active.` });
    return;
  }
  if (subtotal < coupon.minCartValue) {
    res.status(400).json({
      valid: false,
      message: `Minimum order value of \u20B9${coupon.minCartValue.toLocaleString("en-IN")} required for ${coupon.code}.`
    });
    return;
  }
  const discount = coupon.discountType === "percent" ? Math.min(coupon.maxDiscount || Infinity, Math.round(subtotal * coupon.value / 100)) : Math.min(coupon.maxDiscount || coupon.value, coupon.value);
  res.json({
    valid: true,
    coupon,
    discount,
    message: `Applied ${coupon.code} \u2014 you saved \u20B9${discount.toLocaleString("en-IN")}.`
  });
});
apiRouter.post("/pricing/calculate", (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  const couponCode = String(req.body?.couponCode || "").trim().toUpperCase();
  const pincode = String(req.body?.pincode || "").trim();
  const availableCoupons = Array.isArray(req.body?.availableCoupons) ? req.body.availableCoupons : SEED_COUPONS;
  const coupon = couponCode ? availableCoupons.find((c) => c.code === couponCode) || null : null;
  const breakdown = calculateOrderPricing(items, coupon, pincode || void 0);
  res.json({ breakdown });
});
apiRouter.post("/payments/razorpay/order", async (req, res) => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    res.status(500).json({ message: "Payment gateway is not configured." });
    return;
  }
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  const couponCode = String(req.body?.couponCode || "").trim().toUpperCase();
  const coupon = couponCode ? SEED_COUPONS.find((c) => c.code === couponCode) || null : null;
  const breakdown = calculateOrderPricing(items, coupon, String(req.body?.pincode || "") || void 0);
  const amount = Math.round(Number(breakdown.totalAmount) * 100);
  if (!items.length || !Number.isFinite(amount) || amount < 100) {
    res.status(400).json({ message: "Invalid order amount." });
    return;
  }
  const rzp = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64")
    },
    body: JSON.stringify({ amount, currency: "INR", receipt: `rcpt_${Date.now()}` })
  });
  const data = await rzp.json();
  if (!rzp.ok) {
    res.status(502).json({ message: data?.error?.description || "Could not create payment order." });
    return;
  }
  res.json({ keyId, orderId: data.id, amount: data.amount, currency: data.currency });
});
apiRouter.post("/payments/razorpay/verify", (req, res) => {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body || {};
  if (!keySecret || !orderId || !paymentId || !signature) {
    res.status(400).json({ verified: false, message: "Missing payment details." });
    return;
  }
  const expected = createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature));
  const ok = a.length === b.length && timingSafeEqual(a, b);
  res.status(ok ? 200 : 400).json({ verified: ok });
});

// backend/vercel.ts
var app = express();
app.use(express.json({ limit: "1mb" }));
app.use("/api", apiRouter);
var vercel_default = app;
export {
  vercel_default as default
};
