/* ═══════════════════════════════════════════════════════════════════════
   دادهٔ صفحهٔ سینمایی نوروتور
   ───────────────────────────────────────────────────────────────────────
   این فایل تنها منبع دادهٔ صفحه است. هر تور، قیمت پایه (دلاری)، امتیاز و
   ظرفیت را از همین‌جا می‌خواند تا با صفحهٔ اصلی nourotour.ir یکی بماند.
   فرمول قیمت هم عیناً همان فرمول صفحهٔ اصلی است (پایین توضیح داده شده).
   ═══════════════════════════════════════════════════════════════════════ */

window.NOUROTOUR_MOTION = (function () {
  "use strict";

  /* ── برند و تماس ───────────────────────────────────────────────────── */
  const brand = {
    name: "نوروتور",
    latin: "NOUROTOUR",
    tagline: "سفر فراتر از انتظار",
    phone: "۰۲۱-۵۵۹۰۵۳۱۱",
    phoneHref: "tel:+982155905311",
    emergency: "۰۹۳۸-۵۲۷-۸۲۵۷",
    emergencyHref: "tel:+989385278257",
    whatsapp: "۰۹۹۶-۰۶۷-۶۵۲۶",
    whatsappHref: "https://wa.me/989960676526",
    telegram: "@nourotour_ir_bot",
    telegramHref: "https://t.me/nourotour_ir_bot",
    email: "nourotour@gmail.com",
    emailHref: "mailto:nourotour@gmail.com",
    address: "تهران، سید خندان، ابتدای خ آگاهی، نبش کوچه کابلی، پلاک ۱۰، واحد ۱۳",
    hours: "شنبه تا پنج‌شنبه، ۹ تا ۱۸",
    siteHref: "../index.html"
  };

  /* ── اقتصاد قیمت: عیناً همان مقادیر صفحهٔ اصلی ──────────────────────── */
  const pricing = {
    baseUsd: 295000,        // تومان به ازای دلار در لحظهٔ تعریف پایه‌ها
    baselineIrr: 1983718,   // ریال به ازای دلار — مبنای تعدیل
    clampMin: 0.94,
    clampMax: 1.06,
    // نرخ رسمی API برای بازهٔ ۱٬۹۸۳٬۷۱۸ ÷ ۱۰
    fallbackToman: 198372
  };

  /* ── تورها ─────────────────────────────────────────────────────────── */
  const tours = [
    {
      id: 1, slug: "istanbul", title: "تور لوکس استانبول",
      city: "استانبول", country: "ترکیه", badge: "پرفروش",
      days: 5, nights: 4, discount: 8, rating: 4.9, capacity: 7,
      hotel: "هتل CVK Park Bosphorus", airline: "ترکیش ایرلاینز",
      basePriceUsd: 242, image: "img/istanbul",
      description: "اقامتی ممتاز در قلب استانبول همراه با گشت بسفر، محله بالات و مراکز خرید منتخب.",
      highlights: ["گشت اختصاصی بسفر", "بازدید از سلطان احمد", "خرید از مراکز منتخب", "پشتیبانی فارسی‌زبان"]
    },
    {
      id: 2, slug: "dubai", title: "تور ممتاز دبی",
      city: "دبی", country: "امارات", badge: "لوکس",
      days: 4, nights: 3, discount: 5, rating: 4.8, capacity: 5,
      hotel: "هتل ۵ ستاره Marina", airline: "امارات",
      basePriceUsd: 203, image: "img/dubai",
      description: "سفر خانوادگی به دبی با اقامت ممتاز، ترانسفر اختصاصی و برنامه تفریحی انعطاف‌پذیر.",
      highlights: ["برج خلیفه", "دبی مال", "مارینا", "تور صحرای اختیاری"]
    },
    {
      id: 3, slug: "antalya", title: "آنتالیا؛ ساحل مدیترانه",
      city: "آنتالیا", country: "ترکیه", badge: "خانوادگی",
      days: 7, nights: 6, discount: 10, rating: 4.8, capacity: 9,
      hotel: "هتل UALL پنج ستاره", airline: "پگاسوس",
      basePriceUsd: 217, image: "img/antalya",
      description: "هفت روز استراحت در ساحل مدیترانه با خدمات کامل هتل و برنامه مناسب خانواده.",
      highlights: ["ساحل اختصاصی", "همه‌چیز تمام", "بازی‌های آبی", "شب‌های موسیقی"]
    },
    {
      id: 4, slug: "tbilisi", title: "تفلیس و طبیعت گرجستان",
      city: "تفلیس", country: "گرجستان", badge: "طبیعت‌گردی",
      days: 6, nights: 5, discount: 6, rating: 4.7, capacity: 12,
      hotel: "هتل ۴ ستاره مرکز شهر", airline: "وارش",
      basePriceUsd: 144, image: "img/tbilisi",
      description: "ترکیبی از بافت تاریخی تفلیس، طبیعت قفقاز و تجربه غذاهای محلی گرجستان.",
      highlights: ["گشت شهری", "طبیعت قفقاز", "غذای محلی", "راهنمای فارسی"]
    },
    {
      id: 5, slug: "bangkok", title: "بانکوک و پوکت",
      city: "بانکوک", country: "تایلند", badge: "ترکیبی",
      days: 9, nights: 8, discount: 7, rating: 4.9, capacity: 6,
      hotel: "هتل‌های ۵ و ۴ ستاره", airline: "قطر ایرویز",
      basePriceUsd: 400, image: "img/bangkok",
      description: "تور ترکیبی شهر و ساحل با اقامت در بانکوک و پوکت و برنامه‌های متنوع تفریحی.",
      highlights: ["قایق سواری پوکت", "معابد بانکوک", "شب‌های بازار", "ترانسفر داخلی"]
    },
    {
      id: 6, slug: "kish", title: "کیش؛ تعطیلات طلایی",
      city: "کیش", country: "ایران", badge: "داخلی",
      days: 4, nights: 3, discount: 4, rating: 4.8, capacity: 14,
      hotel: "هتل داریوش", airline: "کیش ایر",
      basePriceUsd: 76, image: "img/kish",
      description: "اقامت آرام در جزیره کیش با دسترسی مناسب به ساحل و مراکز تفریحی.",
      highlights: ["ساحل مرجانی", "خرید بدون عوارض", "تفریحات آبی", "استقبال فرودگاهی"]
    },
    {
      id: 7, slug: "qeshm", title: "قشم و جزایر ناز",
      city: "قشم", country: "ایران", badge: "ماجراجویی",
      days: 4, nights: 3, discount: 0, rating: 4.7, capacity: 16,
      hotel: "هتل آرتا", airline: "قشم ایر",
      basePriceUsd: 65, image: "img/qeshm",
      description: "سفر به شگفتی‌های ژئوپارک قشم، دره ستارگان، جنگل حرا و جزایر ناز.",
      highlights: ["دره ستارگان", "جنگل حرا", "جزایر ناز", "راهنمای محلی"]
    },
    {
      id: 8, slug: "shiraz", title: "شیراز؛ مسیر شعر و تاریخ",
      city: "شیراز", country: "ایران", badge: "فرهنگی",
      days: 4, nights: 3, discount: 3, rating: 4.9, capacity: 11,
      hotel: "بوتیک هتل سنتی", airline: "ماهان",
      basePriceUsd: 54, image: "img/shiraz",
      description: "تجربه‌ای فرهنگی میان باغ‌های شیراز، حافظیه، تخت جمشید و بافت تاریخی.",
      highlights: ["حافظیه", "تخت جمشید", "باغ ارم", "راهنمای فرهنگی"]
    },
    {
      id: 9, slug: "mashhad", title: "مشهد؛ سفر آرامش",
      city: "مشهد", country: "ایران", badge: "زیارتی",
      days: 3, nights: 2, discount: 5, rating: 4.8, capacity: 18,
      hotel: "هتل ۵ ستاره نزدیک حرم", airline: "ایران ایرتور",
      basePriceUsd: 46, image: "img/mashhad",
      description: "سفر برنامه‌ریزی‌شده به مشهد با اقامت نزدیک حرم و خدمات مناسب خانواده.",
      highlights: ["اقامت نزدیک حرم", "ترانسفر فرودگاهی", "صبحانه و ناهار", "پشتیبانی محلی"]
    },
    {
      id: 10, slug: "yazd", title: "یزد؛ اقامت در دل تاریخ",
      city: "یزد", country: "ایران", badge: "میراث جهانی",
      days: 3, nights: 2, discount: 0, rating: 4.7, capacity: 10,
      hotel: "خانه تاریخی مرمت‌شده", airline: "ایران ایر",
      basePriceUsd: 42, image: "img/yazd",
      description: "قدم زدن در کوچه‌های خشتی، بازدید از بادگیرها و اقامت در خانه‌ای تاریخی.",
      highlights: ["بافت تاریخی", "بادگیرها", "اقامت سنتی", "راهنمای محلی"]
    }
  ];

  /* ── محتوای ثابت صفحه ─────────────────────────────────────────────── */

  const chapters = [
    { n: "۰۱", title: "انتخاب مقصد", text: "با گفت‌وگویی کوتاه، سبک سفر، بودجه و زمان شما را می‌شناسیم." },
    { n: "۰۲", title: "طراحی مسیر", text: "برنامهٔ روزبه‌روز، هتل و پرواز را متناسب با شما می‌چینیم." },
    { n: "۰۳", title: "همراهی سفر", text: "از لحظهٔ خروج تا بازگشت، پشتیبانی فارسی‌زبان در دسترس است." }
  ];

  const services = [
    { icon: "stamp", title: "ویزا و وقت سفارت", text: "بررسی مدارک، تکمیل فرم، رزرو وقت و پیگیری پرونده." },
    { icon: "plane", title: "بلیت و پرواز", text: "انتخاب پرواز مناسب با بهترین بازهٔ زمانی و قیمت." },
    { icon: "hotel", title: "رزرو هتل", text: "هتل‌های معتبر داخلی و خارجی متناسب با بودجه." },
    { icon: "shield", title: "بیمهٔ مسافرت", text: "پوشش بین‌المللی متناسب با مقصد و طول سفر." },
    { icon: "compass", title: "طراحی سفر اختصاصی", text: "برنامهٔ شخصی بر اساس زمان، علاقه و تعداد مسافران." },
    { icon: "headset", title: "پشتیبانی ۲۴/۷", text: "خط اضطراری سفر، پیش و در طول سفر." }
  ];

  const interlude = {
    eyebrow: "روایت نوروتور",
    title: "از فراز قله‌ها تا سکوت دریا",
    text: "سفر برای ما جابه‌جایی میان دو نقطه نیست؛ پیوندی است که میان یک تصمیم و یک خاطره شکل می‌گیرد. نوروتور این مسیر را از نخستین گفت‌وگو تا بازگشت، همراه شما طراحی می‌کند."
  };

  const testimonial = {
    quote: "هتل، پرواز و ترانسفر دقیقاً همان‌قدر منظم بود که قول داده بودند. یک هماهنگی آرام از اول تا آخر سفر.",
    name: "نگار محمدی",
    trip: "تور استانبول"
  };

  const cta = {
    eyebrow: "خوش آمدید",
    title: "این تازه شروع سفر است",
    text: "این صفحه فقط یک خوش‌آمدگویی بود. فهرست کامل تورها، قیمت‌های زنده، مجلهٔ سفر و فرم مشاوره در سایت اصلی نوروتور منتظر شماست.",
    primary: { label: "ورود به سایت اصلی", href: "../index.html" },
    secondary: { label: "مشاوره در واتساپ", href: "https://wa.me/989960676526" }
  };

  /* ═════════════════════════════════════════════════════════════════════
     محاسبهٔ قیمت — همان فرمول صفحهٔ اصلی
     قیمت ریالی = basePriceUsd × baseUsd × clamp(irrNow / baselineIrr, ۰٫۹۴, ۱٫۰۶)
     ═════════════════════════════════════════════════════════════════════ */
  function irrFactor(irrNow) {
    const p = pricing;
    if (!irrNow || !p.baselineIrr) return 1;
    const raw = irrNow / p.baselineIrr;
    return Math.min(p.clampMax, Math.max(p.clampMin, raw));
  }

  function priceOf(tour, factor) {
    const toman = tour.basePriceUsd * pricing.baseUsd * (factor || 1);
    return Math.round(toman / 1000) * 1000;
  }

  function finalOf(tour, factor) {
    return Math.round(priceOf(tour, factor) * (1 - (tour.discount || 0) / 100));
  }

  /* — قالب‌بندی عدد فارسی با جداکنندهٔ هزارگان — */
  function faNum(value) {
    return Number(value || 0).toLocaleString("fa-IR");
  }

  /* — روزهای باقی‌مانده تا سفر، از روی شناسه پخش می‌شود (برای تنوع طبیعی) — */
  function daysUntil(tour) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const ahead = 11 + ((tour.id * 7) % 19); // بین ۱۱ تا ۲۹ روز
    const d = new Date(today.getTime() + ahead * 86400000);
    return { iso: d, ahead };
  }

  /* — تاریخ شمسی کوتاه — */
  const faDate = (date) =>
    new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
      day: "numeric",
      month: "long"
    }).format(date);

  return {
    brand, pricing, tours, chapters, services, interlude, testimonial, cta,
    irrFactor, priceOf, finalOf, faNum, daysUntil, faDate
  };
})();
