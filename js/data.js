/**
 * KORDO Brand - Data & Internationalization (i18n)
 * 5 Products with 5 Colors and 5 Sizes each
 * Full support for Kurdish (کوردی), English, and Arabic (العربية)
 */

let PRODUCTS_DATA = [
  {
    id: 1,
    name: {
      ku: "هودی سترێت-وێری کوردی",
      en: "Kurdish Heritage Streetwear Hoodie",
      ar: "هودي ستريت وير كوردي"
    },
    category: {
      ku: "هودی و چاکەت",
      en: "Hoodies & Jackets",
      ar: "هوديات وسترات"
    },
    price: 45000,
    rating: 4.9,
    reviewsCount: 128,
    badge: {
      ku: "پڕفرۆشترین",
      en: "Best Seller",
      ar: "الأكثر مبيعاً"
    },
    description: {
      ku: "هودییەکی مۆدێرن بە کوالێتی بەرز و پەمووی 100٪ی سروشتی، دیزاین کراوە بە ئیلهام وەرگرتن لە مۆتیفی نەریتی کوردی بە شێوازێکی سترێت-وێری سەردەمییانە.",
      en: "A modern heavyweight hoodie crafted from 100% premium combed cotton, blending contemporary urban streetwear with authentic Kurdish heritage typography.",
      ar: "هودي عصري مصنوع من القطن الطبيعي 100٪ عالي الجودة، يجمع بين أسلوب الشارع الحضري ولمسات من التراث الكوردي الأنيق."
    },
    colors: [
      { id: "black", hex: "#18181b", name: { ku: "ڕەشی مات", en: "Matte Black", ar: "أسود مات" } },
      { id: "beige", hex: "#d4b996", name: { ku: "بێجی کراوە", en: "Sand Beige", ar: "بيج رملي" } },
      { id: "olive", hex: "#4b5320", name: { ku: "سەوزی زەیتی", en: "Olive Green", ar: "أخضر زيتي" } },
      { id: "navy", hex: "#1e293b", name: { ku: "نیلی تاریک", en: "Deep Navy", ar: "كحلي داكن" } },
      { id: "gray", hex: "#94a3b8", name: { ku: "ڕەساسی کال", en: "Heather Gray", ar: "رمادي فاتح" } }
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    imageSvg: "hoodie"
  },
  {
    id: 2,
    name: {
      ku: "تی-شێرتی ئۆڤەرسایز مۆدێرن",
      en: "Minimalist Oversized Tee",
      ar: "تيشيرت أوفرسايز مينيمال"
    },
    category: {
      ku: "تی-شێرت",
      en: "T-Shirts",
      ar: "تيشيرتات"
    },
    price: 25000,
    rating: 4.8,
    reviewsCount: 95,
    badge: {
      ku: "دیزاینی نوێ",
      en: "New Arrival",
      ar: "وصل حديثاً"
    },
    description: {
      ku: "تی-شێرتی ئۆڤەرسایزی پشتبەستوو بە شێوازی کەمترین دیزاین، تەواو ئاسوودە بۆ بەکارهێنانی ڕۆژانە و وەرزی هاوین و پاییز.",
      en: "Heavyweight drop-shoulder oversized t-shirt designed for maximum daily comfort and modern minimalist silhouette.",
      ar: "تيشيرت بقصة أوفرسايز واسعة وتصميم بسيط مريح للغاية مناسب للإطلالات اليومية وأيام الصيف والخريف."
    },
    colors: [
      { id: "pure-black", hex: "#09090b", name: { ku: "ڕەشی قەترانی", en: "Pitch Black", ar: "أسود داكن" } },
      { id: "off-white", hex: "#f8fafc", name: { ku: "شیری بەفری", en: "Off-White", ar: "أبيض عاجي" } },
      { id: "sage", hex: "#84a98c", name: { ku: "سەوزی کاڵ", en: "Sage Green", ar: "أخضر هادئ" } },
      { id: "mocha", hex: "#795548", name: { ku: "قاوەیی مۆکا", en: "Mocha Brown", ar: "بني موكا" } },
      { id: "teal", hex: "#0f766e", name: { ku: "شینی دەریایی", en: "Deep Teal", ar: "أزرق تيل" } }
    ],
    sizes: ["XS", "S", "M", "L", "XL"],
    imageSvg: "tshirt"
  },
  {
    id: 3,
    name: {
      ku: "کراسی کلاسیک کەتان",
      en: "Classic Linen Artisan Shirt",
      ar: "قميص كتان كلاسيكي فاخر"
    },
    category: {
      ku: "کراس",
      en: "Shirts",
      ar: "قمصان"
    },
    price: 38000,
    rating: 4.7,
    reviewsCount: 64,
    badge: {
      ku: "کوالێتی شاهانە",
      en: "Premium",
      ar: "فاخر"
    },
    description: {
      ku: "کراسێکی فێنک لە کەتانی 100٪ سروشتی کە هەوای ناوخۆ تێپەڕ دەکات، شیاو بۆ بۆنەی فەرمی و دەوامی زانکۆ و دانیشتنی تایبەت.",
      en: "Breathable pure organic linen button-up shirt tailored with relaxed elegance, ideal for smart-casual events and warm weather.",
      ar: "قميص كتان طبيعي 100٪ خفيف وجيد التهوية، مفصل بأناقة كلاسيكية تلائم المناسبات الرسمية والجامعة."
    },
    colors: [
      { id: "snow", hex: "#ffffff", name: { ku: "سپی ڕۆشن", en: "Snow White", ar: "أبيض ناصع" } },
      { id: "sky", hex: "#38bdf8", name: { ku: "شینی ئاسمانی", en: "Sky Blue", ar: "أزرق سماوي" } },
      { id: "sand", hex: "#d6c7a1", name: { ku: "خاکی گەنمی", en: "Sand Dune", ar: "رملي طبيعي" } },
      { id: "olive-linen", hex: "#556b2f", name: { ku: "زەیتوونی کاڵ", en: "Soft Olive", ar: "زيتوني هادئ" } },
      { id: "charcoal", hex: "#27272a", name: { ku: "ڕەساسی خەڵووزی", en: "Charcoal", ar: "فحمي" } }
    ],
    sizes: ["S", "M", "L", "XL", "XXL"],
    imageSvg: "shirt"
  },
  {
    id: 4,
    name: {
      ku: "چاکەتی پاییزەی تایبەت",
      en: "Urban Heritage Windbreaker Jacket",
      ar: "سترة حضرية عازلة للرياح"
    },
    category: {
      ku: "هودی و چاکەت",
      en: "Hoodies & Jackets",
      ar: "هوديات وسترات"
    },
    price: 75000,
    rating: 5.0,
    reviewsCount: 82,
    badge: {
      ku: "تایبەت",
      en: "Exclusive",
      ar: "حصري"
    },
    description: {
      ku: "چاکەتێکی چڕ و بەهێز بۆ وەرزی پاییز و زستان، دژە باران و با بە بەتاڵەی گەرم و گیرفانی تایبەت بە مۆبایل و کەلوپەل.",
      en: "Windproof and weather-resistant urban jacket featuring ergonomic cutlines, thermal inner lining, and secure inner EDC pockets.",
      ar: "سترة عصرية مقاومة للماء والرياح مصممة لأيام الشتاء والخريف مع بطانة دافئة وجيوب عملية متطورة."
    },
    colors: [
      { id: "dark-espresso", hex: "#3e2723", name: { ku: "قاوەیی تۆخ", en: "Dark Espresso", ar: "بني داكن" } },
      { id: "midnight", hex: "#111827", name: { ku: "ڕەشی شەوانە", en: "Midnight Black", ar: "أسود ليلي" } },
      { id: "army-khaki", hex: "#5c533e", name: { ku: "خاکی سەربازی", en: "Army Khaki", ar: "خاكي عسكري" } },
      { id: "burgundy", hex: "#6b1d2f", name: { ku: "مارۆنی شاهانە", en: "Royal Burgundy", ar: "عنابي ملكي" } },
      { id: "forest", hex: "#14532d", name: { ku: "سەوزی دارستان", en: "Forest Green", ar: "أخضر غابي" } }
    ],
    sizes: ["M", "L", "XL", "XXL", "3XL"],
    imageSvg: "jacket"
  },
  {
    id: 5,
    name: {
      ku: "جانتای دەستی چەرمی لۆکاڵ",
      en: "Handcrafted Local Leather Tote Bag",
      ar: "حقيبة يد جلدية مصنوعة يدوياً"
    },
    category: {
      ku: "ئێکسسوارات",
      en: "Accessories",
      ar: "إكسسوارات"
    },
    price: 55000,
    rating: 4.9,
    reviewsCount: 51,
    badge: {
      ku: "دەستکرد",
      en: "Handmade",
      ar: "صناعة يدوية"
    },
    description: {
      ku: "جانتایەکی دەستکرد لە چەرمی سروشتی ناوخۆیی درووستکراوە لەلایەن وەستاکانی کوردستان، گونجاو بۆ هەڵگرتنی لاپتۆپ، کتێب و کەلوپەلی شەخسی بە پارێزراوی.",
      en: "Artisanal full-grain genuine leather tote crafted locally in Kurdistan with dedicated laptop compartment and brass hardware.",
      ar: "حقيبة جلدية طبيعية فاخرة صُنعت يدوياً على أيدي أمهر الحرفيين في كوردستان، مثالية لحمل اللابتوب والكتب بأناقة متناهية."
    },
    colors: [
      { id: "caramel", hex: "#b45309", name: { ku: "قاوەیی کارامێڵ", en: "Caramel Tan", ar: "كراميل دافئ" } },
      { id: "royal-black", hex: "#000000", name: { ku: "ڕەشی لوکس", en: "Luxury Black", ar: "أسود فخم" } },
      { id: "vintage-brown", hex: "#78350f", name: { ku: "قاوەیی ڤینتەیج", en: "Vintage Brown", ar: "بني كلاسيكي" } },
      { id: "olive-leather", hex: "#3f4a36", name: { ku: "زەیتوونی چەرم", en: "Olive Hide", ar: "زيتي جلدي" } },
      { id: "deep-merlot", hex: "#881337", name: { ku: "سووری مەیلەوڕەش", en: "Deep Merlot", ar: "خمري داكن" } }
    ],
    sizes: ["Mini (مینی)", "Compact (کۆمپەکت)", "Standard (ستاندارد)", "Office (ئۆفیس)", "Travel (گەشتیاری)"],
    imageSvg: "bag"
  }
];

const TRANSLATIONS = {
  ku: {
    brandName: "کووردۆ",
    brandTagline: "براندی جلوبەرگی مۆدێرنی کوردستان",
    navHome: "سەرەکی",
    navProducts: "بەرهەمەکان",
    navAbout: "دەربارەی براند",
    navCart: "سەبەتە",
    navContact: "پەیوەندی و سکاڵا",
    currency: "د.ع",
    
    // Hero Section
    heroBadge: "نوێترین کۆلێکشن 2026 / 2027",
    heroTitle: "ستایلی مۆدێرن، ناسنامەی کوردەواری",
    heroSubtitle: "یەکەمین براندی ناوخۆیی کوردی کە کوالێتی بەرز و ستایلی شەقامی مۆدێرن (Streetwear) بەرهەم دەهێنێت. جلوبەرگێک شایستەی کەسایەتی تۆ.",
    heroShopBtn: "سەیری بەرهەمەکان بکە",
    heroAboutBtn: "چیڕۆکی کووردۆ",
    heroStatProducts: "بەرهەمی لۆکاڵ",
    heroStatClients: "کڕیاری ڕازی",
    heroStatRating: "هەڵسەنگاندنی زێڕین",

    // Features Section
    feature1Title: "درووستکراوی ناوخۆ",
    feature1Desc: "بەدەستی وەستا و گەنجانی کوردستان بەرزترین پێوەر بەرهەم دەهێنرێت",
    feature2Title: "گەیاندنی خێرا",
    feature2Desc: "گەیاندن لە ماوەی ٢٤ بۆ ٤٨ کاتژمێر بۆ هەموو شارەکانی کوردستان و عێراق",
    feature3Title: "پشتیوانی و گەرەنتی",
    feature3Desc: "دەتوانی لە ماوەی ٧ ڕۆژدا بگۆڕیت یان بگەڕێنیتەوە بەبێ کێشە",

    // Products Page & Sections
    featuredTitle: "بەرهەمە تایبەتەکانمان",
    featuredSubtitle: "کۆلێکشنێکی دەستنیشانکراو لە 5 بەرهەمی نایاب کە هەریەکەیان خاوەنی 5 ڕەنگ و 5 قەبارەیە",
    filterAll: "هەموو",
    filterHoodie: "هودی و چاکەت",
    filterTee: "تی-شێرت",
    filterShirt: "کراس",
    filterBag: "ئێکسسوارات",
    addToCart: "زیادکردن بۆ سەبەتە",
    viewDetails: "وردەکاری بەرهەم",
    selectSize: "قەبارە:",
    selectColor: "ڕەنگ:",
    inStock: "لە کۆگا بەردەستە",
    priceLabel: "نرخ:",

    // Cart Page
    cartTitle: "سەبەتەی کڕینەکەت",
    cartSubtitle: "پێداچوونەوە بە بەرهەمەکان، قەبارە، ڕەنگ و ژمارەی داواکارییەکانت بکە",
    cartEmpty: "سەبەتەکەت لە ئێستادا بەتاڵە!",
    cartEmptyDesc: "هیچ بەرهەمێکت زیاد نەکردووە، سەردانی بەشی بەرهەمەکان بکە و ستایلی خۆت هەڵبژێرە.",
    continueShopping: "گەڕانەوە بۆ فرۆشگا",
    itemColor: "ڕەنگ:",
    itemSize: "قەبارە:",
    itemQty: "ژمارە:",
    itemSubtotal: "کۆی گشتی:",
    remove: "سڕینەوە",
    orderSummary: "کورتەی داواکاری",
    subtotal: "کۆی بەرهەمەکان:",
    deliveryFee: "کرێی گەیاندن:",
    deliveryFree: "بێبەرامبەر (Free)",
    grandTotal: "کۆی کۆتایی بۆ دان:",
    proceedToCheckout: "تەواوکردنی داواکردن",

    // Checkout Section
    checkoutTitle: "زانیاری و تەواوکردنی داواکاری",
    checkoutSubtitle: "تکایە زانیارییەکان بە درووستی پڕبکەرەوە بۆ گەیاندنی خێرا",
    fullName: "ناوی تەواو:",
    fullNamePlaceholder: "بۆ نموونە: ئارام ئەحمەد",
    phone: "ژمارەی مۆبایل:",
    phonePlaceholder: "0750 123 4567 یان 0770 123 4567",
    city: "شار:",
    citySelect: "شاری خۆت دیاری بکە...",
    cityErbil: "هەولێر (Erbil)",
    citySulaymaniyah: "سلێمانی (Sulaymaniyah)",
    cityDuhok: "دهۆک (Duhok)",
    cityHalabja: "هەڵەبجە (Halabja)",
    cityKirkuk: "کەرکووک (Kirkuk)",
    cityOther: "شار و شارۆچکەکانی تر",
    address: "ناونیشانی تەواو (گەڕەک، کۆڵان، نزیکترین شوێنی دیار):",
    addressPlaceholder: "بۆ نموونە: سلێمانی، بەختیاری، نزیک باخی گشتی",
    paymentMethod: "شێوازی پارەدان:",
    cod: "کاش لە کاتی وەرگرتنی کاڵا (Cash on Delivery)",
    fastPay: "فاست پەی (FastPay)",
    fib: "بانکی یەکەمی عێراقی (FIB)",
    notes: "تێبینی تایبەت بۆ گەیاندن (ئارەزوومەندانە):",
    notesPlaceholder: "کاتی گونجاو بۆ پەیوەندی یان هەر داواکارییەکی تر...",
    confirmOrderBtn: "داواکارییەکە بنێرە و پشتڕاستی بکەرەوە",

    // Success Modal
    orderSuccessTitle: "داواکارییەکەت بە سەرکەوتوویی تۆمارکرا!",
    orderSuccessDesc: "سوپاس بۆ متمانەکردنت بە براندی کووردۆ. تیمی پەیوەندیمان لە ماوەی چەند خولەکێکدا پەیوەندیت پێوە دەکەن بۆ ناردنی کەلوپەلەکان.",
    orderIdLabel: "کۆدی داواکاری:",
    orderCustomer: "کڕیار:",
    orderPhone: "مۆبایل:",
    orderAddress: "ناونیشان:",
    orderTotal: "کۆی گشتی:",
    orderPrint: "چاپکردنی پسوولە (Print Receipt)",
    orderClose: "داخستن و گەڕانەوە",

    // About & Contact Page
    aboutTitle: "دەربارەی کووردۆ (KURDO)",
    aboutSubtitle: "براندێکی ناوخۆیی لە پێناو ناساندنی ستایلێکی مۆدێرن بە هەستی دڵسۆزی بۆ کوردستان",
    storyHeading: "چیڕۆکی سەرکەوتنی براندەکەمان",
    storyP1: "کووردۆ لە ساڵی ٢٠٢٤ لە دڵی شاری سلێمانی و هەولێرەوە لەلایەن کۆمەڵێک گەنجی خولیای دیزاین و مۆدێلینگ دامەزرا. ئامانجمان تێکشکاندنی ئەو باوەڕە بوو کە پێیوایە جلوبەرگی کوالێتی بەرز تەنها دەبێت براندی بیانی بێت.",
    storyP2: "هەموو قوماش و تەقەڵێک بە وردبینییەکی زۆر هەڵدەبژێردرێت. ئێمە کار لەگەڵ بەرگدروو و دیزاینەرە لێهاتووەکانی ناوخۆ دەکەین بۆ ڕەخساندنی هەلی کار و بەرهەمهێنانی کاڵایەک کە هەڵگری ڕۆحی گەنجانەی کوردەواری بێت.",
    missionTitle: "پەیامی ئێمە",
    missionDesc: "دابینکردنی مۆدێرنترین جلوبەرگی ڕۆژانە بە نرخێکی شایستە و کوالێتییەکی جیهانی، بەبێ بەفیڕۆدانی ناسنامە و کلتووری خۆماڵی.",
    visionTitle: "دیدگای داهاتوو",
    visionDesc: "بوون بە پێشەنگی پیشەسازی پۆشاکی کوردی لە ڕۆژهەڵاتی ناوەڕاست و هەناردەکردنی بەرهەمی خۆماڵی بۆ دەرەوەی وڵات.",

    // Contact Numbers
    contactHeading: "پەیوەندیکردن بە فرۆشگا و بەشی سکاڵا",
    contactSub: "دەرگامان هەمیشە کراوەیە بۆ ڕەخنە، پێشنیار و داواکارییەکانتان",
    storePhoneTitle: "ژمارەی مۆبایلی فرۆشگا (داواکاری و زانیاری)",
    storePhone: "+964 750 501 3736",
    complaintPhoneTitle: "ژمارەی تایبەت بە سکاڵا و سەرنجەکان (بەڕێوەبەرایەتی)",
    complaintPhone: "+964 770 531 9093",
    emailTitle: "ئیمەیڵی فەرمی:",
    email: "mhamadmariewan@gmail.com",
    workHoursTitle: "کاتی دەوام:",
    workHours: "ڕۆژانە لە ١٠:٠٠ی بەیانی تا ١١:٠٠ی شەو",
    addressTitle: "ناونیشانی لقەکان:",
    address1: "سلێمانی: شەقامی سالم، تەنیشت تەلارە مۆدێرنەکان",
    address2: "هەولێر: دریم سیتی، مۆڵی براندە ناوخۆییەکان",

    // Feedback Form
    sendMessageTitle: "نامە یان سکاڵای ڕاستەوخۆ بنێرە",
    sendBtn: "نامەکە بنێرە",
    messageSentSuccess: "پەیامەکەت بە سەرکەوتوویی گەیشتە بەشی بەڕێوەبەرایەتی، بە زووترین کات وەڵام دەدەینەوە.",

    // Footer
    footerDesc: "کووردۆ براند - یەکەمین فرۆشگای ئۆنلاینی فەرمی بۆ پۆشاکی مۆدێرن و ناوخۆیی لە کوردستان. دیزاین کراوە بۆ کەسانی خاوەن ستایلی تایبەت.",
    quickLinks: "بەستەرە خێراکان",
    socialTitle: "سۆشیاڵ میدیاکانمان",
    socialSubtitle: "لە تۆڕە کۆمەڵایەتییەکان لەگەڵمان بە بۆ نوێترین ئۆفەر و کاڵا نوێیەکان:",
    rights: "سەرجەم مافەکانی پارێزراوە بۆ کووردۆ براند © 2026",
    toastAdded: "بەرهەم زیادکرا بۆ سەبەتەی کڕین!",
    themeLight: "ڕووناک",
    themeDark: "تاریک"
  },

  en: {
    brandName: "KURDO",
    brandTagline: "Modern Kurdish Apparel & Lifestyle",
    navHome: "Home",
    navProducts: "Products",
    navAbout: "About Brand",
    navCart: "Cart",
    navContact: "Contact & Complaints",
    currency: "IQD",

    heroBadge: "New Collection 2026 / 2027",
    heroTitle: "Modern Aesthetics, Kurdish Identity",
    heroSubtitle: "The pioneering local streetwear brand in Kurdistan combining ethical heavyweight craftsmanship with urban contemporary fashion.",
    heroShopBtn: "Explore Products",
    heroAboutBtn: "Our Story",
    heroStatProducts: "Local Pieces",
    heroStatClients: "Happy Customers",
    heroStatRating: "Star Rating",

    feature1Title: "Locally Crafted",
    feature1Desc: "Tailored by passionate young Kurdish artisans with supreme attention to detail",
    feature2Title: "Express Delivery",
    feature2Desc: "Door-to-door delivery within 24-48 hours across Kurdistan and Iraq",
    feature3Title: "Support & Exchange",
    feature3Desc: "Hassle-free 7-day exchange and friendly customer support",

    featuredTitle: "Signature Showcase",
    featuredSubtitle: "Curated lineup of 5 iconic local garments, each engineered in 5 distinct colors and 5 standard sizes",
    filterAll: "All",
    filterHoodie: "Hoodies & Jackets",
    filterTee: "T-Shirts",
    filterShirt: "Shirts",
    filterBag: "Accessories",
    addToCart: "Add to Cart",
    viewDetails: "View Details",
    selectSize: "Size:",
    selectColor: "Color:",
    inStock: "In Stock",
    priceLabel: "Price:",

    cartTitle: "Your Shopping Bag",
    cartSubtitle: "Review your selected items, tailor colors, sizes, and quantities before checkout",
    cartEmpty: "Your bag is currently empty!",
    cartEmptyDesc: "You haven't added any products yet. Browse our catalog and elevate your wardrobe.",
    continueShopping: "Continue Shopping",
    itemColor: "Color:",
    itemSize: "Size:",
    itemQty: "Quantity:",
    itemSubtotal: "Subtotal:",
    remove: "Remove",
    orderSummary: "Order Summary",
    subtotal: "Items Total:",
    deliveryFee: "Delivery Fee:",
    deliveryFree: "Free",
    grandTotal: "Grand Total:",
    proceedToCheckout: "Proceed to Checkout",

    checkoutTitle: "Delivery & Order Details",
    checkoutSubtitle: "Please fill out your delivery credentials accurately for swift dispatch",
    fullName: "Full Name:",
    fullNamePlaceholder: "e.g. Aram Ahmed",
    phone: "Phone Number:",
    phonePlaceholder: "0750 501 3736 or 0770 531 9093",
    city: "City:",
    citySelect: "Select your city...",
    cityErbil: "Erbil",
    citySulaymaniyah: "Sulaymaniyah",
    cityDuhok: "Duhok",
    cityHalabja: "Halabja",
    cityKirkuk: "Kirkuk",
    cityOther: "Other Cities & Towns",
    address: "Detailed Street Address (Neighborhood, Street, Landmark):",
    addressPlaceholder: "e.g. Sulaymaniyah, Bakhtiari St, near Central Park",
    paymentMethod: "Payment Method:",
    cod: "Cash on Delivery (COD)",
    fastPay: "FastPay",
    fib: "First Iraqi Bank (FIB)",
    notes: "Special Delivery Instructions (Optional):",
    notesPlaceholder: "Best call time or gate instructions...",
    confirmOrderBtn: "Confirm & Place Order",

    orderSuccessTitle: "Order Placed Successfully!",
    orderSuccessDesc: "Thank you for supporting KORDO Local Brand. Our team will contact you shortly to dispatch your parcel.",
    orderIdLabel: "Order Reference:",
    orderCustomer: "Customer:",
    orderPhone: "Phone:",
    orderAddress: "Delivery Address:",
    orderTotal: "Grand Total:",
    orderPrint: "Print Official Receipt",
    orderClose: "Done & Back to Store",

    aboutTitle: "About KORDO Brand",
    aboutSubtitle: "Empowering contemporary regional fashion with heart, soul, and unwavering local dedication",
    storyHeading: "The Journey of Our Brand",
    storyP1: "Founded in 2024 across Sulaymaniyah and Erbil, KORDO began with a vision to redefine homegrown fashion. We proved that world-class garment quality, cutting-edge fits, and luxury finishing can be designed and produced right here at home.",
    storyP2: "From heavyweight organic cotton to genuine Kurdish leatherwork, we partner with skilled regional craftspeople, generating local employment while honoring timeless elegance.",
    missionTitle: "Our Mission",
    missionDesc: "To provide world-standard contemporary streetwear and daily wardrobe staples without sacrificing cultural authenticity or accessible pricing.",
    visionTitle: "Our Vision",
    visionDesc: "To lead the modern apparel movement across the Middle East as the foremost Kurdish streetwear brand.",

    contactHeading: "Store Contacts & Complaints Department",
    contactSub: "We prioritize open communication, your feedback fuels our quality",
    storePhoneTitle: "Store Customer Service (Orders & Inquiries)",
    storePhone: "+964 750 501 3736",
    complaintPhoneTitle: "Dedicated Complaints & Suggestions Line (Executive)",
    complaintPhone: "+964 770 531 9093",
    emailTitle: "Official Email:",
    email: "mhamadmariewan@gmail.com",
    workHoursTitle: "Operating Hours:",
    workHours: "Daily 10:00 AM – 11:00 PM",
    addressTitle: "Studio Locations:",
    address1: "Sulaymaniyah: Salim Street, Modern Tower Suite",
    address2: "Erbil: Dream City, Designers District",

    sendMessageTitle: "Direct Message or Complaint",
    sendBtn: "Send Message",
    messageSentSuccess: "Your message has been directly submitted to management. We will reach back promptly.",

    footerDesc: "KORDO Brand – The premier online flagship for modern authentic Kurdish lifestyle and apparel.",
    quickLinks: "Quick Navigation",
    socialTitle: "Our Social Media",
    socialSubtitle: "Follow us on social media for the latest offers and new arrivals:",
    rights: "All Rights Reserved © 2026 KORDO Brand",
    toastAdded: "Item added to your shopping cart!",
    themeLight: "Light",
    themeDark: "Dark"
  },

  ar: {
    brandName: "كوردو",
    brandTagline: "العلامة المحلية الرائدة للأزياء العصرية في كوردستان",
    navHome: "الرئيسية",
    navProducts: "المنتجات",
    navAbout: "عن العلامة",
    navCart: "السلة",
    navContact: "الاتصال والشكاوى",
    currency: "د.ع",

    heroBadge: "التشكيلة الجديدة 2026 / 2027",
    heroTitle: "أناقة عصرية بهوية كوردية أصيلة",
    heroSubtitle: "أول علامة تجارية محلية تجمع بين الجودة الفائقة وأسلوب ملابس الشارع العصرية. قطع صُممت خصيصاً لتعكس تميزك.",
    heroShopBtn: "تصفح المنتجات",
    heroAboutBtn: "قصة كوردو",
    heroStatProducts: "منتجات محلية",
    heroStatClients: "عملاء راضون",
    heroStatRating: "تقييم ذهبي",

    feature1Title: "صناعة محلية متقنة",
    feature1Desc: "مصنوعة بأيادي شباب وحرفيي كوردستان بأعلى المعايير العالمية",
    feature2Title: "توصيل فوري وسريع",
    feature2Desc: "توصيل خلال ٢٤ إلى ٤٨ ساعة لجميع مدن كوردستان ومحافظات العراق",
    feature3Title: "ضمان واستبدال",
    feature3Desc: "إمكانية الاستبدال والاسترجاع خلال ٧ أيام بكل سهولة ويسر",

    featuredTitle: "تشكيلتنا المميزة",
    featuredSubtitle: "مجموعة مختارة من 5 منتجات فاخرة، كل منتج متوفر بـ 5 ألوان و 5 مقاسات مختلفة",
    filterAll: "الكل",
    filterHoodie: "هوديات وسترات",
    filterTee: "تيشيرتات",
    filterShirt: "قمصان",
    filterBag: "إكسسوارات",
    addToCart: "إضافة إلى السلة",
    viewDetails: "تفاصيل المنتج",
    selectSize: "المقاس:",
    selectColor: "اللون:",
    inStock: "متوفر في المخزن",
    priceLabel: "السعر:",

    cartTitle: "سلة المشتريات",
    cartSubtitle: "راجع منتجاتك، وحدد الألوان والمقاسات والكميات قبل تأكيد الطلب",
    cartEmpty: "سلة مشترياتك فارغة حالياً!",
    cartEmptyDesc: "لم تقم بإضافة أي منتج بعد. تصفح متجرنا واختر ما يناسب ذوقك الرفيع.",
    continueShopping: "العودة إلى المتجر",
    itemColor: "اللون:",
    itemSize: "المقاس:",
    itemQty: "الكمية:",
    itemSubtotal: "المجموع الفرعي:",
    remove: "حذف",
    orderSummary: "ملخص الطلب",
    subtotal: "مجموع المنتجات:",
    deliveryFee: "أجور التوصيل:",
    deliveryFree: "مجاني",
    grandTotal: "المجموع النهائي:",
    proceedToCheckout: "متابعة الطلب",

    checkoutTitle: "بيانات التوصيل وإنهاء الطلب",
    checkoutSubtitle: "يرجى تعبئة المعلومات بدقة لضمان سرعة إيصال الطلب إليك",
    fullName: "الاسم الكامل:",
    fullNamePlaceholder: "مثال: آرام أحمد",
    phone: "رقم الهاتف المحمول:",
    phonePlaceholder: "0750 123 4567 أو 0770 123 4567",
    city: "المدينة / المحافظة:",
    citySelect: "اختر مدينتك...",
    cityErbil: "أربيل (Erbil)",
    citySulaymaniyah: "السليمانية (Sulaymaniyah)",
    cityDuhok: "دهوك (Duhok)",
    cityHalabja: "حلبجة (Halabja)",
    cityKirkuk: "كركوك (Kirkuk)",
    cityOther: "باقي المدن والمحافظات",
    address: "العنوان بالتفصيل (الحي، الشارع، أقرب نقطة دالة):",
    addressPlaceholder: "مثال: السليمانية، شارع بختياري، قرب الحديقة العامة",
    paymentMethod: "طريقة الدفع:",
    cod: "الدفع عند الاستلام (Cash on Delivery)",
    fastPay: "فاست باي (FastPay)",
    fib: "المصرف العراقي الأول (FIB)",
    notes: "ملاحظات إضافية للتوصيل (اختياري):",
    notesPlaceholder: "الوقت المفضل للاتصال أو أي ملاحظات أخرى...",
    confirmOrderBtn: "تأكيد وإرسال الطلب",

    orderSuccessTitle: "تم تسجيل طلبك بنجاح!",
    orderSuccessDesc: "شكراً لثقتك بعلامة كوردو المحلية. سيتواصل معك فريقنا خلال دقائق لتأكيد الشحن.",
    orderIdLabel: "رقم الطلب المرجعي:",
    orderCustomer: "الزبون:",
    orderPhone: "الهاتف:",
    orderAddress: "عنوان التوصيل:",
    orderTotal: "المبلغ الإجمالي:",
    orderPrint: "طباعة الفاتورة الرسمية",
    orderClose: "إغلاق والعودة للمتجر",

    aboutTitle: "عن كوردو (KURDO)",
    aboutSubtitle: "علامة تجارية محلية تسعى لتقديم أرقى الأزياء العصرية بانتماء وشغف حقيقي",
    storyHeading: "قصة نشأة علامتنا",
    storyP1: "انطلقت كوردو عام ٢٠٢٤ من مدينتي السليمانية وأربيل على أيدي شباب طموحين شغوفين بالتصميم والأزياء، بهدف كسر الصورة النمطية وإثبات أن الجودة الفاخرة يمكن أن تصنع محلياً وبأعلى المقاييس.",
    storyP2: "نختار الأقمشة الطبيعية بدقة فائقة ونعمل جنباً إلى جنب مع الخياطين والحرفيين المحليين لخلق فرص عمل ودعم الاقتصاد الوطني، مع الحفاظ على بصمة كوردية أصيلة بروح عصرية.",
    missionTitle: "رسالتنا",
    missionDesc: "توفير ملابس عصرية بمواصفات عالمية وأسعار مدروسة، تجمع بين البساطة والجمال والهوية الأصيلة.",
    visionTitle: "رؤيتنا المستقبلية",
    visionDesc: "أن نكون الوجهة الأولى للأزياء الشبابية الحديثة في الشرق الأوسط وتصدير المنتجات المحلية عالمياً.",

    contactHeading: "أرقام التواصل وإدارة الشكاوى",
    contactSub: "أبوابنا مفتوحة دائماً لاستقبال اقتراحاتكم وشكاواكم لتقديم الأفضل دائماً",
    storePhoneTitle: "رقم هاتف المتجر (للطلبات والاستفسارات العامة)",
    storePhone: "+964 750 501 3736",
    complaintPhoneTitle: "الرقم المخصص للشكاوى والمقترحات (مباشر مع الإدارة)",
    complaintPhone: "+964 770 531 9093",
    emailTitle: "البريد الإلكتروني الرسمي:",
    email: "mhamadmariewan@gmail.com",
    workHoursTitle: "ساعات العمل:",
    workHours: "يومياً من الساعة 10:00 صباحاً حتى 11:00 مساءً",
    addressTitle: "عناوين الفروع:",
    address1: "السليمانية: شارع سالم، بجانب الأبراج الحديثة",
    address2: "أربيل: دريم سيتي، مجمع العلامات المحلية",

    sendMessageTitle: "أرسل رسالة أو شكوى مباشرة",
    sendBtn: "إرسال الرسالة",
    messageSentSuccess: "وصلت رسالتك مباشرة إلى إدارة المتجر، وسنقوم بالرد عليك في أقرب وقت.",

    footerDesc: "كوردو براند – المتجر الإلكتروني الرائد للأزياء العصرية والمحلية في كوردستان.",
    quickLinks: "روابط سريعة",
    socialTitle: "حساباتنا على مواقع التواصل",
    socialSubtitle: "تابعنا على مواقع التواصل الاجتماعي للحصول على أحدث العروض والمنتجات الجديدة:",
    rights: "جميع الحقوق محفوظة لعلامة كوردو © 2026",
    toastAdded: "تمت إضافة المنتج إلى سلة المشتريات!",
    themeLight: "فاتح",
    themeDark: "داكن"
  }
};

/**
 * Generate Product SVG Artwork
 * High-definition vector graphics tailored for each product category
 */
function getProductSvg(type, colorHex = "#18181b") {
  if (type === "hoodie") {
    return `
      <svg viewBox="0 0 400 400" class="product-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="grad-hoodie-${colorHex.replace('#', '')}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${colorHex}" stop-opacity="0.9" />
            <stop offset="100%" stop-color="${colorHex}" stop-opacity="1" />
          </linearGradient>
          <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="12" stdDeviation="10" flood-opacity="0.25" />
          </filter>
        </defs>
        <path d="M120 70 Q200 40 280 70 L340 140 L300 170 L270 140 L270 330 Q270 340 260 340 L140 340 Q130 340 130 330 L130 140 L100 170 L60 140 Z" 
              fill="url(#grad-hoodie-${colorHex.replace('#', '')})" filter="url(#shadow)" />
        <!-- Hood curve -->
        <path d="M150 75 Q200 120 250 75 Q200 50 150 75 Z" fill="#000000" opacity="0.25" />
        <!-- Kangaroo pocket -->
        <path d="M160 230 L240 230 L250 290 L150 290 Z" fill="#000000" opacity="0.18" rx="8" />
        <!-- Drawstrings -->
        <line x1="185" y1="105" x2="185" y2="165" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.8" />
        <line x1="215" y1="105" x2="215" y2="155" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.8" />
        <!-- Kurdish script / Logo subtle embroidery -->
        <text x="200" y="175" font-family="Arial, sans-serif" font-weight="900" font-size="14" fill="#d4af37" text-anchor="middle" letter-spacing="3">K Ô R D O</text>
      </svg>
    `;
  } else if (type === "tshirt") {
    return `
      <svg viewBox="0 0 400 400" class="product-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="shadow-t" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="10" stdDeviation="8" flood-opacity="0.2" />
          </filter>
        </defs>
        <path d="M130 80 Q200 110 270 80 L350 130 L310 180 L275 160 L275 340 L125 340 L125 160 L90 180 L50 130 Z" 
              fill="${colorHex}" filter="url(#shadow-t)" stroke="rgba(255,255,255,0.1)" stroke-width="1.5" />
        <!-- Crew collar -->
        <path d="M165 80 Q200 115 235 80" fill="none" stroke="rgba(0,0,0,0.25)" stroke-width="8" stroke-linecap="round" />
        <!-- Modern Chest Typography -->
        <text x="200" y="210" font-family="Arial, sans-serif" font-weight="800" font-size="16" fill="#d4af37" text-anchor="middle" letter-spacing="4">KORDO STUDIO</text>
        <text x="200" y="230" font-family="Arial, sans-serif" font-weight="500" font-size="9" fill="rgba(255,255,255,0.7)" text-anchor="middle" letter-spacing="2">HEAVYWEIGHT COTTON</text>
      </svg>
    `;
  } else if (type === "shirt") {
    return `
      <svg viewBox="0 0 400 400" class="product-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="shadow-s" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="10" stdDeviation="8" flood-opacity="0.2" />
          </filter>
        </defs>
        <path d="M135 80 L200 65 L265 80 L340 130 L310 175 L270 155 L270 340 L130 340 L130 155 L90 175 L60 130 Z" 
              fill="${colorHex}" filter="url(#shadow-s)" stroke="rgba(0,0,0,0.15)" stroke-width="1.5" />
        <!-- Collar folds -->
        <path d="M150 80 L185 125 L200 80 L215 125 L250 80 Z" fill="rgba(0,0,0,0.15)" />
        <!-- Button line -->
        <line x1="200" y1="125" x2="200" y2="340" stroke="rgba(0,0,0,0.2)" stroke-width="2" />
        <circle cx="200" cy="155" r="3.5" fill="#d4af37" />
        <circle cx="200" cy="195" r="3.5" fill="#d4af37" />
        <circle cx="200" cy="235" r="3.5" fill="#d4af37" />
        <circle cx="200" cy="275" r="3.5" fill="#d4af37" />
        <!-- Pocket -->
        <path d="M150 170 L180 170 L180 210 L165 220 L150 210 Z" fill="none" stroke="rgba(0,0,0,0.2)" stroke-width="2" />
      </svg>
    `;
  } else if (type === "jacket") {
    return `
      <svg viewBox="0 0 400 400" class="product-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="shadow-j" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="12" stdDeviation="10" flood-opacity="0.3" />
          </filter>
        </defs>
        <path d="M140 70 L260 70 L345 130 L315 190 L275 160 L275 345 L125 345 L125 160 L85 190 L55 130 Z" 
              fill="${colorHex}" filter="url(#shadow-j)" />
        <!-- High tactical collar -->
        <path d="M150 55 L250 55 L250 85 L150 85 Z" fill="${colorHex}" stroke="rgba(0,0,0,0.3)" stroke-width="2" rx="4" />
        <!-- Heavy central metal zipper -->
        <line x1="200" y1="85" x2="200" y2="345" stroke="#d4af37" stroke-width="4" stroke-dasharray="4,2" />
        <!-- Side Zipped Pockets -->
        <line x1="145" y1="230" x2="175" y2="250" stroke="#d4af37" stroke-width="3" stroke-linecap="round" />
        <line x1="255" y1="230" x2="225" y2="250" stroke="#d4af37" stroke-width="3" stroke-linecap="round" />
        <!-- Arm patch / Kurdish sun emblem badge -->
        <circle cx="95" cy="140" r="14" fill="#d4af37" />
        <polygon points="95,130 98,137 105,140 98,143 95,150 92,143 85,140 92,137" fill="#111827" />
      </svg>
    `;
  } else {
    // Leather Bag
    return `
      <svg viewBox="0 0 400 400" class="product-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="shadow-b" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="14" stdDeviation="12" flood-opacity="0.3" />
          </filter>
        </defs>
        <!-- Handles -->
        <path d="M155 180 L155 90 Q200 40 245 90 L245 180" fill="none" stroke="#d4af37" stroke-width="9" stroke-linecap="round" />
        <!-- Tote Body -->
        <path d="M110 160 L290 160 L275 340 Q275 350 265 350 L135 350 Q125 350 125 340 Z" 
              fill="${colorHex}" filter="url(#shadow-b)" stroke="rgba(255,255,255,0.15)" stroke-width="2" />
        <!-- Stitching line -->
        <path d="M125 175 L275 175 L263 335 L137 335 Z" fill="none" stroke="#d4af37" stroke-width="1.8" stroke-dasharray="5,3" opacity="0.6" />
        <!-- Front brass emblem -->
        <rect x="180" y="225" width="40" height="24" rx="4" fill="#d4af37" />
        <text x="200" y="241" font-family="Arial, sans-serif" font-weight="900" font-size="9" fill="#18181b" text-anchor="middle">KÔRDO</text>
      </svg>
    `;
  }
}

/**
 * Global Category Management Helpers
 */
function getCustomCategories() {
  const defaultCats = [
    { key: "hoodie", name_ku: "هودی و چاکەت", name_en: "Hoodies & Jackets", name_ar: "هوديات وجاكيتات" },
    { key: "tee", name_ku: "تی-شێرت", name_en: "T-Shirts", name_ar: "تيشيرتات" },
    { key: "shirt", name_ku: "کراس", name_en: "Shirts", name_ar: "قمصان" },
    { key: "bag", name_ku: "ئێکسسوارات و جانتا", name_en: "Bags & Accessories", name_ar: "حقائب وإكسسوارات" }
  ];
  try {
    const stored = JSON.parse(localStorage.getItem('kordo_custom_categories'));
    if (Array.isArray(stored) && stored.length > 0) return stored;
  } catch (e) {}
  return defaultCats;
}

function saveCustomCategories(cats) {
  localStorage.setItem('kordo_custom_categories', JSON.stringify(cats));
}

/**
 * Universal Currency & Price Formatter
 * Available globally across all pages and scripts
 */
window.formatPrice = function(amount) {
  if (amount === undefined || amount === null || isNaN(amount)) return '0 د.ع';
  const lang = (typeof state !== 'undefined' && state && state.lang) ? state.lang : (localStorage.getItem('kurdo_lang') || 'ku');
  const currency = (typeof TRANSLATIONS !== 'undefined' && TRANSLATIONS[lang] && TRANSLATIONS[lang].currency) 
    ? TRANSLATIONS[lang].currency 
    : 'د.ع';
  return Number(amount).toLocaleString() + ' ' + currency;
};

/**
 * Resolve human-readable category name from category key or object
 */
window.resolveCategoryDisplayName = function(catVal, lang = 'ku') {
  if (!catVal) return '';
  const cats = (typeof getCustomCategories === 'function') ? getCustomCategories() : [];
  let raw = (typeof catVal === 'object') ? (catVal[lang] || catVal.ku || catVal.en || '') : String(catVal);
  const matched = cats.find(c =>
    c.key === raw ||
    c.name_ku === raw ||
    c.name_en === raw ||
    c.name_ar === raw ||
    (typeof catVal === 'object' && (c.key === catVal.key || c.key === catVal.ku))
  );
  if (matched) {
    return (lang === 'en' ? (matched.name_en || matched.name_ku) : (lang === 'ar' ? (matched.name_ar || matched.name_ku) : matched.name_ku));
  }
  return raw;
};

/**
 * Auto-Resize, Normalize & Compress Uploaded Product Images (keeps HD crisp quality & prevents localStorage 5MB overflow)
 */
window.compressAndNormalizeImage = function(fileOrDataUrl, maxDim = 800, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const processImageSrc = (src) => {
      const img = new Image();
      img.onload = function() {
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        try {
          const compressed = canvas.toDataURL('image/jpeg', quality);
          resolve(compressed);
        } catch (err) {
          resolve(src);
        }
      };
      img.onerror = () => resolve(src);
      img.src = src;
    };

    if (typeof fileOrDataUrl === 'string') {
      processImageSrc(fileOrDataUrl);
    } else if (fileOrDataUrl instanceof Blob || fileOrDataUrl instanceof File) {
      const reader = new FileReader();
      reader.onload = (e) => processImageSrc(e.target.result);
      reader.onerror = (e) => reject(e);
      reader.readAsDataURL(fileOrDataUrl);
    } else {
      resolve(null);
    }
  });
};

/**
 * Safe LocalStorage JSON Reader Helpers (prevents crashes on corrupted storage data)
 */
window.safeJsonParse = function(raw, fallback = null) {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch (e) {
    return fallback;
  }
};

window.readStorageJson = function(key, fallback = []) {
  try {
    return window.safeJsonParse(localStorage.getItem(key), fallback);
  } catch (e) {
    return fallback;
  }
};

/**
 * Shared Toast Notification Helper (Available on Storefront, Admin & Manager Panels)
 */
if (typeof window.showToast !== 'function') {
  window.showToast = function(message, icon = '✓', duration = 3500) {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
      <span class="toast-icon">${icon}</span>
      <span>${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(15px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  };
}

/**
 * Normalize Eastern Arabic / Persian digits to ASCII for safe date parsing
 */
window.normalizeDigitsForDate = function(str) {
  if (str === undefined || str === null) return '';
  return String(str)
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
};

/**
 * Format a Date object as local SQL timestamp string: YYYY-MM-DD HH:MM:SS
 */
window.formatLocalTimestamp = function(dateInput = new Date()) {
  const d = (dateInput instanceof Date && !isNaN(dateInput.getTime())) ? dateInput : new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

/**
 * Safely parse any order object, epoch ms, ISO string, or SQLite timestamp into a valid Date
 */
window.parseOrderDate = function(input) {
  if (!input) return null;
  if (input instanceof Date) return isNaN(input.getTime()) ? null : input;

  if (typeof input === 'number') {
    if (input > 1e11) {
      const d = new Date(input);
      return isNaN(d.getTime()) ? null : d;
    }
    return null;
  }

  if (typeof input === 'object') {
    const ts = Number(input.created_timestamp || input.timestamp || input.approvedAt || 0);
    if (ts > 1e11) {
      const d = new Date(ts);
      if (!isNaN(d.getTime())) return d;
    }
    const rawStr = input.created_at || input.createdAt || input.orderDateTime || input.date || input.orderDate;
    if (rawStr) {
      const parsed = window.parseOrderDate(rawStr);
      if (parsed) return parsed;
    }
    const idNum = Number(input.id);
    if (idNum > 1e11) {
      const d = new Date(idNum);
      if (!isNaN(d.getTime())) return d;
    }
    return null;
  }

  const normalized = window.normalizeDigitsForDate(String(input)).trim();
  if (!normalized) return null;

  // Match SQLite / SQL format: "YYYY-MM-DD HH:MM:SS" (treat as local time unless TZ suffix exists)
  const sqlMatch = normalized.match(/^(\d{4})-(\d{1,2})-(\d{1,2})[T\s](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/);
  if (sqlMatch) {
    const d = new Date(
      Number(sqlMatch[1]),
      Number(sqlMatch[2]) - 1,
      Number(sqlMatch[3]),
      Number(sqlMatch[4]),
      Number(sqlMatch[5]),
      Number(sqlMatch[6] || 0)
    );
    return isNaN(d.getTime()) ? null : d;
  }

  if (/^\d{12,14}$/.test(normalized)) {
    const d = new Date(Number(normalized));
    return isNaN(d.getTime()) ? null : d;
  }

  const parsed = new Date(normalized);
  return isNaN(parsed.getTime()) ? null : parsed;
};

/**
 * Extract formatted Date & Time strings (YYYY/MM/DD & hh:mm AM/PM)
 */
window.formatOrderDateTimeParts = function(input) {
  const d = window.parseOrderDate(input);
  if (!d) {
    const fallback = (input && typeof input === 'object')
      ? (input.created_at || input.orderDate || 'تازە')
      : (input || 'تازە');
    return { date: String(fallback), time: '', full: String(fallback), isParsed: false };
  }

  const pad = n => String(n).padStart(2, '0');
  const dateStr = `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
  const hours24 = d.getHours();
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 || 12;
  const timeStr = `${pad(hours12)}:${pad(d.getMinutes())} ${period}`;

  return {
    date: dateStr,
    time: timeStr,
    full: `${dateStr} • ${timeStr}`,
    isParsed: true
  };
};

/**
 * Plain-text Date & Time label for Toasts and text notices
 */
window.formatOrderDateTimeText = function(input) {
  const parts = window.formatOrderDateTimeParts(input);
  return parts.time ? `📅 ${parts.date} | 🕒 ${parts.time}` : `📅 ${parts.date}`;
};

/**
 * HTML Date & Time Badge for Customer, Admin & Manager tables/cards
 */
window.renderOrderDateTimeBadge = function(input, stacked = false) {
  const parts = window.formatOrderDateTimeParts(input);
  if (!parts.time) {
    return `<span style="font-size:0.8rem; color:var(--text-secondary);">📅 ${parts.date}</span>`;
  }
  if (stacked) {
    return `
      <div style="display:flex; flex-direction:column; gap:0.2rem; font-size:0.78rem; line-height:1.35;">
        <span dir="ltr" style="font-weight:700; color:var(--text-primary); white-space:nowrap;">📅 ${parts.date}</span>
        <span dir="ltr" style="color:var(--gold-400); font-weight:700; font-family:monospace; white-space:nowrap;">🕒 ${parts.time}</span>
      </div>
    `;
  }
  return `
    <span style="display:inline-flex; align-items:center; gap:0.45rem; flex-wrap:wrap; font-size:0.82rem; color:var(--text-secondary); background:var(--bg-surface); border:1px solid var(--border-color); padding:0.22rem 0.6rem; border-radius:8px;">
      <span dir="ltr" style="font-weight:700; color:var(--text-primary);">📅 ${parts.date}</span>
      <span style="opacity:0.5;">•</span>
      <span dir="ltr" style="color:var(--gold-400); font-weight:700; font-family:monospace;">🕒 ${parts.time}</span>
    </span>
  `;
};

/**
 * Render Live Incoming Order Alert Banner in Admin & Manager Dashboards
 */
window.showLiveNewOrderBanner = function(bannerId, order, viewActionExpr) {
  const banner = document.getElementById(bannerId);
  if (!banner || !order) return;

  const code = order.order_code || order.orderId || ('#' + order.id);
  const custName = order.customer_name || order.name || 'کڕیار';
  const total = Number(order.total_amount || order.totalAmount || 0).toLocaleString();
  const dateHtml = window.renderOrderDateTimeBadge(order, false);

  banner.style.display = 'block';
  banner.innerHTML = `
    <div style="background:linear-gradient(135deg, rgba(234,179,8,0.18), rgba(34,197,94,0.12)); border:1.5px solid var(--gold-500); border-radius:var(--radius-lg); padding:1rem 1.25rem; margin-bottom:1.5rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem; box-shadow:0 8px 25px rgba(234,179,8,0.18);">
      <div style="display:flex; align-items:center; gap:0.85rem; flex-wrap:wrap;">
        <span style="font-size:1.8rem;">🔔</span>
        <div>
          <div style="font-weight:900; font-size:1rem; color:var(--gold-400); margin-bottom:0.25rem;">
            داواکارییەکی نوێ گەیشت! <strong dir="ltr" style="font-family:monospace; color:var(--text-primary);">#${code}</strong>
          </div>
          <div style="font-size:0.86rem; color:var(--text-secondary); display:flex; align-items:center; flex-wrap:wrap; gap:0.65rem;">
            <span>کڕیار: <strong style="color:var(--text-primary);">${custName}</strong></span>
            <span>•</span>
            <span>کۆی نرخ: <strong style="color:#22c55e;">${total} د.ع</strong></span>
            <span>•</span>
            ${dateHtml}
          </div>
        </div>
      </div>
      <div style="display:flex; align-items:center; gap:0.5rem;">
        ${viewActionExpr ? `<button type="button" class="btn btn-primary" style="padding:0.45rem 0.9rem; font-size:0.82rem;" onclick="${viewActionExpr}">بینینی داواکاری ←</button>` : ''}
        <button type="button" class="btn btn-outline" style="padding:0.35rem 0.7rem; font-size:0.85rem;" onclick="document.getElementById('${bannerId}').style.display='none'" title="داخستن">✕</button>
      </div>
    </div>
  `;
};

/**
 * Shared Cloud-Sync Helpers (Netlify Functions + Postgres with LocalStorage fallback)
 */
window.mapServerProductToStorefront = function(p) {
  if (!p) return null;
  let parsedColors = Array.isArray(p.colors) ? p.colors : [];
  if (!Array.isArray(parsedColors) || parsedColors.length === 0) {
    if (p.colors_json) parsedColors = window.safeJsonParse(p.colors_json, []);
  }
  let parsedSizes = Array.isArray(p.sizes) ? p.sizes : [];
  if (!Array.isArray(parsedSizes) || parsedSizes.length === 0) {
    if (p.sizes_json) parsedSizes = window.safeJsonParse(p.sizes_json, ["S", "M", "L", "XL"]);
  }
  if (!Array.isArray(parsedSizes) || parsedSizes.length === 0) {
    parsedSizes = ["S", "M", "L", "XL"];
  }
  let parsedGallery = Array.isArray(p.gallery) ? p.gallery : [];
  if ((!Array.isArray(parsedGallery) || parsedGallery.length === 0) && p.gallery_json) {
    parsedGallery = window.safeJsonParse(p.gallery_json, []);
  }

  const nameKu = (typeof p.name === 'object' && p.name) ? (p.name.ku || p.name_ku || 'بەرهەم') : (p.name_ku || p.name || 'بەرهەم');
  const nameEn = (typeof p.name === 'object' && p.name) ? (p.name.en || nameKu) : (p.name_en || nameKu);
  const nameAr = (typeof p.name === 'object' && p.name) ? (p.name.ar || nameKu) : (p.name_ar || nameKu);
  const catVal = (typeof p.category === 'object' && p.category) ? (p.category.key || p.category.ku || '') : (p.category || '');
  const discount = Number(p.discount_percent) || 0;

  return {
    id: p.id,
    name: { ku: nameKu, en: nameEn, ar: nameAr },
    name_ku: nameKu,
    category: { ku: catVal, en: catVal, ar: catVal },
    categoryKey: catVal,
    price: Number(p.price) || 0,
    discount_percent: discount,
    rating: Number(p.rating) || 4.9,
    reviewsCount: Number(p.reviews_count || p.reviewsCount) || 100,
    badge: { ku: discount > 0 ? `داشکان ${discount}%` : (p.badge || 'تایبەت'), en: 'Featured', ar: 'مميز' },
    description: { ku: p.description_ku || '', en: '', ar: '' },
    description_ku: p.description_ku || '',
    colors: Array.isArray(parsedColors) ? parsedColors : [],
    sizes: parsedSizes,
    imageSvg: p.image_type || p.imageSvg || 'hoodie',
    image_type: p.image_type || p.imageSvg || 'hoodie',
    image_url: p.image_url || p.image || null,
    image: p.image_url || p.image || null,
    gallery: Array.isArray(parsedGallery) ? parsedGallery : [],
    images: Array.isArray(parsedGallery) ? parsedGallery : []
  };
};

window.syncCategoriesFromServer = async function() {
  try {
    const res = await fetch('/api/categories');
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.categories) && data.categories.length > 0) {
        saveCustomCategories(data.categories);
        return data.categories;
      }
    }
  } catch (e) {}
  return getCustomCategories();
};

window.saveCategoryWithServer = async function(catObj) {
  const cats = getCustomCategories();
  if (!cats.some(c => c.key === catObj.key)) {
    cats.push(catObj);
    saveCustomCategories(cats);
  }
  try {
    await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(catObj)
    });
  } catch (e) {}
  return cats;
};

window.deleteCategoryWithServer = async function(key) {
  let cats = getCustomCategories().filter(c => c.key !== key);
  saveCustomCategories(cats);
  try {
    await fetch(`/api/categories/${encodeURIComponent(key)}`, { method: 'DELETE' });
  } catch (e) {}
  return cats;
};

window.fetchProductsWithFallback = async function() {
  try {
    const res = await fetch('/api/products');
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.products)) {
        return { products: data.products, serverLoaded: true };
      }
    }
  } catch (e) {}
  return { products: [], serverLoaded: false };
};

window.fetchOrdersWithFallback = async function(apiUrl = '/api/admin/orders') {
  try {
    const res = await fetch(apiUrl);
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.orders)) {
        return { orders: data.orders, serverLoaded: true };
      }
    }
  } catch (e) {}
  return {
    orders: window.readStorageJson('kordo_all_orders', []),
    serverLoaded: false
  };
};

window.fetchCancellationsWithFallback = async function() {
  try {
    const res = await fetch('/api/cancellations');
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.cancellations)) {
        return { cancellations: data.cancellations, serverLoaded: true };
      }
    }
  } catch (e) {}
  return {
    cancellations: window.readStorageJson('kordo_cancellation_requests', []),
    serverLoaded: false
  };
};

window.registerCustomerOrderCode = function(orderCode) {
  if (!orderCode) return;
  const code = String(orderCode).trim();
  if (!code) return;
  const list = window.readStorageJson('kordo_customer_order_codes', []);
  const next = [code, ...list.filter(c => String(c) !== code)].slice(0, 25);
  try {
    localStorage.setItem('kordo_customer_order_codes', JSON.stringify(next));
  } catch (e) {}
};

window.getCustomerOrderCodes = function() {
  const codes = new Set();
  window.readStorageJson('kordo_customer_order_codes', []).forEach(c => {
    if (c) codes.add(String(c).trim());
  });
  const last = window.readStorageJson('kordo_last_customer_order', null);
  if (last && (last.order_code || last.orderId)) {
    codes.add(String(last.order_code || last.orderId).trim());
  }
  window.readStorageJson('kordo_all_orders', []).slice(0, 20).forEach(o => {
    const c = o.order_code || o.orderId;
    if (c) codes.add(String(c).trim());
  });
  return Array.from(codes).filter(Boolean).slice(0, 25);
};

window.hasShownOrderNotification = function(orderCode, status) {
  const key = `${orderCode}:${status || 'Approved'}`;
  const map = window.readStorageJson('kordo_shown_order_notifications', {});
  return Boolean(map && map[key]);
};

window.markOrderNotificationShown = function(orderCode, status) {
  if (!orderCode) return;
  const key = `${orderCode}:${status || 'Approved'}`;
  const map = window.readStorageJson('kordo_shown_order_notifications', {});
  map[key] = Date.now();
  try {
    localStorage.setItem('kordo_shown_order_notifications', JSON.stringify(map));
  } catch (e) {}
};


