/* ═══════════════════════════════════════════════════════════════════════
   رفتار صفحهٔ سینمایی نوروتور
   ───────────────────────────────────────────────────────────────────────
   همهٔ اجزا با JS ساخته می‌شوند تا اگر جاوااسکریپت در دسترس نبود، صفحه
   حداقل محتوای اصلی (هیرو، مسیر سفر، متن‌ها) را داشته باشد.

   قواعد مهم:
   • هیچ ورودی کاربر به innerHTML نمی‌رود بدون escape.
   • اگر API جواب نداد، عدد معتبر ذخیره‌شده نشان داده می‌شود (هرگز خالی).
   • در prefers-reduced-motion انیمیشن‌ها خاموش می‌شوند.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  const D = window.NOUROTOUR_MOTION;
  if (!D) return;

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const escapeHTML = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));

  const faNum = D.faNum;


  /* ── ۱. اندازهٔ فونت واقعی برای اعداد ──────────────────────────────── */
  const setText = (el, value) => {
    if (!el) return;
    const next = String(value ?? "");
    if (el.textContent !== next) el.textContent = next;
  };


  /* ═══════════ ۲. هدر چسبان + نوار پیشرفت ═══════════ */
  function initScrollChrome() {
    const header = $("#header");
    const progress = $("#progress");
    const toTop = $("#toTop");
    let ticking = false;

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;

        header.classList.toggle("is-stuck", y > 24);
        progress.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
        toTop.classList.toggle("is-visible", y > window.innerHeight * 0.7);

        ticking = false;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    toTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }


  /* ═══════════ ۳. منوی موبایل ═══════════ */
  function initMenu() {
    const menu = $("#mobileMenu");
    const openBtn = $("#menuBtn");
    const closeBtn = $("#menuClose");
    const links = $$("a", menu);
    let lastFocus = null;

    const open = () => {
      lastFocus = document.activeElement;
      menu.hidden = false;
      requestAnimationFrame(() => menu.classList.add("is-open"));
      openBtn.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
      links.forEach((a, i) => {
        a.style.transitionDelay = `${80 + i * 55}ms`;
      });
      closeBtn.focus({ preventScroll: true });
    };

    const close = () => {
      menu.classList.remove("is-open");
      openBtn.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
      links.forEach((a) => { a.style.transitionDelay = ""; });
      setTimeout(() => { menu.hidden = true; }, 350);
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    };

    openBtn.addEventListener("click", open);
    closeBtn.addEventListener("click", close);
    links.forEach((a) => a.addEventListener("click", close));

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menu.classList.contains("is-open")) close();
    });
  }


  /* ═══════════ ۴. ویدیوی هیرو — فقط اگر مرورگر اجازه بدهد ═══════════
     پوستر همیشه باقی می‌ماند: تا فریم اول نرسیده، همان تصویر دیده می‌شود و
     اگر فایل هرگز بارگیری نشود (شبکهٔ بسته / فایل حذف‌شده) باز هم صفحه
     خالی نمی‌ماند؛ چون خودِ عنصر video یک پس‌زمینهٔ تصویری هم دارد.
     ═══════════════════════════════════════════════════════════════════ */
  function initHeroVideo() {
    const video = $("#heroVideo");
    if (!video) return;

    // در اینترنت کم‌سرعت، حالت کم‌مصرف یا با احترام به prefers-reduced-motion،
    // فقط تصویر می‌ماند و هیچ بایتی ویدیو دانلود نمی‌شود.
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const slowNet = conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ""));
    if (reduceMotion || slowNet || !video.canPlayType("video/mp4")) return;

    let started = false;

    const start = () => {
      if (started) return;
      started = true;
      const p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => { /* پخش خودکار مجاز نبود؛ تصویر پوستر باقی می‌ماند */ });
      }
    };

    video.preload = "auto";
    video.addEventListener("canplay", start, { once: true });
    video.addEventListener("loadeddata", start, { once: true });

    // اگر بارگیری تا ۸ ثانیه شروع نشد، برای صرفه‌جویی در داده متوقفش می‌کنیم
    setTimeout(() => {
      if (video.readyState === 0) {
        video.removeAttribute("src");
        video.preload = "none";
      }
    }, 8000);

    video.load();
  }


  /* ═══════════ ۵. شمارندهٔ آمار هیرو ═══════════ */
  function initCounters() {
    const nodes = $$("[data-count]");
    if (!nodes.length) return;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      nodes.forEach((n) => {
        n.textContent = faNum(n.dataset.count) + (n.dataset.suffix || "");
      });
      return;
    }

    const run = (el) => {
      const target = Number(el.dataset.count) || 0;
      const suffix = el.dataset.suffix || "";
      const dur = 1500;
      const t0 = performance.now();

      const step = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = faNum(Math.round(target * eased)) + suffix;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          run(e.target);
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.4 });

    nodes.forEach((n) => io.observe(n));
  }


  /* ═══════════ ۶. انیمیشن ورود در اسکرول ═══════════ */
  function initReveal() {
    const items = $$(".reveal");
    if (!items.length) return;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach((i) => i.classList.add("is-in"));
      return;
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });

    items.forEach((i) => io.observe(i));
  }


  /* ═══════════ ۷. پارالاکس ملایم ═══════════ */
  function initParallax() {
    if (reduceMotion) return;
    const band = $("#interludeBg");
    if (!band) return;

    let raf = null;
    const update = () => {
      const r = band.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > window.innerHeight + 200) { raf = null; return; }
      const progress = (window.innerHeight - r.top) / (window.innerHeight + r.height);
      const shift = (Math.min(1, Math.max(0, progress)) - 0.5) * 90;
      band.style.transform = `scale(1.12) translateY(${shift.toFixed(1)}px)`;
      raf = null;
    };

    window.addEventListener("scroll", () => {
      if (raf === null) raf = requestAnimationFrame(update);
    }, { passive: true });
    update();
  }


  /* ═══════════ ۸. ساختن محتوای ثابت ═══════════ */
  function renderStatic() {
    // مسیر سفر
    const chapters = $("#chapterList");
    if (chapters) {
      chapters.innerHTML = D.chapters.map((c, i) => `
        <article class="chapter reveal" style="--d:${i * 110}ms">
          <span class="chapter-n">${escapeHTML(c.n)}</span>
          <h3>${escapeHTML(c.title)}</h3>
          <p>${escapeHTML(c.text)}</p>
        </article>
      `).join("");
    }

    // خدمات
    const services = $("#serviceGrid");
    if (services) {
      services.innerHTML = D.services.map((s, i) => `
        <article class="service reveal" style="--d:${i * 70}ms">
          <span class="service-icon"><svg class="icon" aria-hidden="true"><use href="#i-${escapeHTML(s.icon)}"></use></svg></span>
          <h3>${escapeHTML(s.title)}</h3>
          <p>${escapeHTML(s.text)}</p>
        </article>
      `).join("");
    }

    // میان‌پرده
    setText($("#interludeEyebrow"), D.interlude.eyebrow);
    setText($("#interludeTitle"), D.interlude.title);
    setText($("#interludeText"), D.interlude.text);

    // نقل قول
    setText($("#quoteText"), D.testimonial.quote);
    setText($("#quoteName"), D.testimonial.name);
    setText($("#quoteTrip"), D.testimonial.trip);

    // CTA پایانی — ورودی سایت اصلی
    const ctaEyebrow = $(".final-cta .eyebrow");
    if (ctaEyebrow && D.cta.eyebrow) setText(ctaEyebrow, D.cta.eyebrow);
    setText($("#ctaTitle"), D.cta.title);
    setText($("#ctaText"), D.cta.text);

    const ctaPrimary = $("#ctaPrimary");
    if (ctaPrimary && D.cta.primary) {
      ctaPrimary.href = D.cta.primary.href;
      const label = $("span", ctaPrimary);
      if (label) setText(label, D.cta.primary.label);
    }

    // فوتر: سال شمسی
    setText($("#footerYear"),
      new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric" }).format(new Date()));

    // اطلاعات تماس از منبع واحد
    const b = D.brand;
    $$("[data-brand-phone]").forEach((a) => { a.href = b.phoneHref; });
    $$("[data-brand-whatsapp]").forEach((a) => { a.href = b.whatsappHref; });
    $$("[data-brand-telegram]").forEach((a) => { a.href = b.telegramHref; });
    $$("[data-brand-email]").forEach((a) => { a.href = b.emailHref; });
    $$("[data-brand-phone-text]").forEach((e) => setText(e, b.phone));
    $$("[data-brand-whatsapp-text]").forEach((e) => setText(e, b.whatsapp));
    $$("[data-brand-telegram-text]").forEach((e) => setText(e, b.telegram));
    $$("[data-brand-email-text]").forEach((e) => setText(e, b.email));
    $$("[data-brand-address]").forEach((e) => setText(e, b.address));
    $$("[data-brand-hours]").forEach((e) => setText(e, b.hours));
  }


  /* ═══════════ ۹. کارت تور ═══════════ */
  function tourCard(tour, factor) {
    const final = D.finalOf(tour, factor);
    const list = D.priceOf(tour, factor);
    const hasDiscount = tour.discount > 0;
    // جداکنندهٔ اعشار فارسی (U+066B) در فونت شبیه «/» دیده می‌شود و با تاریخ
    // اشتباه گرفته می‌شود؛ برای امتیاز، نقطهٔ معمولی خواناتر است.
    const rating = Number(tour.rating).toFixed(1).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
    const trip = D.daysUntil(tour);

    const priceMarkup = hasDiscount
      ? `<span class="price-old">${faNum(list)} تومان</span>
         <span class="price-now">${faNum(final)}<small>&nbsp;تومان</small></span>
         <span class="price-tag">${faNum(tour.discount)}٪ تخفیف</span>`
      : `<span class="price-now">${faNum(final)}<small>&nbsp;تومان</small></span>
         <span class="price-tag">شروع قیمت از</span>`;

    return `
      <article class="tour reveal" style="--d:${(tour.id % 3) * 90}ms">
        <div class="tour-media">
          <picture>
            <source type="image/webp" srcset="${escapeHTML(tour.image)}.webp">
            <img src="${escapeHTML(tour.image)}.jpg"
                 alt="${escapeHTML(tour.title)} — ${escapeHTML(tour.city)}"
                 loading="lazy" decoding="async" width="640" height="349">
          </picture>
          <span class="tour-badge">${escapeHTML(tour.badge)}</span>
          <div class="tour-cap">
            <span class="stars" aria-label="امتیاز ${rating} از ۵">★ ${rating}</span>
            <span class="seats">${faNum(tour.capacity)} ظرفیت باقی‌مانده</span>
          </div>
        </div>

        <div class="tour-body">
          <span class="tour-route">${escapeHTML(tour.country)} · ${escapeHTML(tour.city)}</span>
          <h3 class="tour-title">${escapeHTML(tour.title)}</h3>
          <p class="tour-desc">${escapeHTML(tour.description)}</p>

          <div class="tour-meta">
            <span><svg class="icon" aria-hidden="true"><use href="#i-calendar"></use></svg>${faNum(tour.days)} روز و ${faNum(tour.nights)} شب</span>
            <span><svg class="icon" aria-hidden="true"><use href="#i-hotel"></use></svg><bdi>${escapeHTML(tour.hotel)}</bdi></span>
            <span><svg class="icon" aria-hidden="true"><use href="#i-plane"></use></svg><bdi>${escapeHTML(tour.airline)}</bdi></span>
          </div>

          <div class="tour-foot">
            <div class="price-block">${priceMarkup}</div>
            <a class="tour-link" href="#cta" aria-label="استعلام ${escapeHTML(tour.title)}" title="استعلام قیمت">
              <svg class="icon" aria-hidden="true"><use href="#i-arrow"></use></svg>
            </a>
          </div>
        </div>
      </article>
    `;
  }

  function renderTours(factor) {
    const grid = $("#tourGrid");
    if (!grid) return;
    grid.innerHTML = D.tours.map((t) => tourCard(t, factor)).join("");
    setText($("#toursCount"), `${faNum(D.tours.length)} برنامه`);

    // کارت‌های تازه‌ساخته‌شده هم باید در اسکرول ظاهر شوند
    initReveal();
  }


  /* ═══════════ ۱۰. دادهٔ زنده ═══════════ */
  const FX_URL = "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json";
  const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";
  const TEHRAN = { lat: 35.6892, lon: 51.389 };

  const safe = (v, d = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : d;
  };

  async function fetchJSON(url, ms = 8000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  /* ساعت و تاریخ تهران — همیشه با منطقهٔ زمانی صریح */
  function tickClock() {
    const now = new Date();
    const time = new Intl.DateTimeFormat("fa-IR", {
      timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit"
    }).format(now);
    const date = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
      timeZone: "Asia/Tehran", weekday: "long", day: "numeric", month: "long"
    }).format(now);

    setText($("#liveClock"), time);
    setText($("#liveDate"), date);
  }

  /* نرخ ارز — همان API و همان منطق صفحهٔ اصلی */
  async function loadFx() {
    const note = $("#liveFxNote");
    try {
      const data = await fetchJSON(FX_URL);
      const irr = safe(data && data.usd && data.usd.irr);
      if (!irr) throw new Error("no irr");

      const toman = Math.round(irr / 10);
      const factor = D.irrFactor(irr);

      setText($("#liveFx"), `$${faNum(toman)}`);
      setText(note, `دلار — ${D.faDate(new Date())}`);

      // قیمت تورها با همین نرخ بازرندر می‌شوند
      renderTours(factor);
      setText($("#priceNote"),
        `قیمت‌ها بر پایهٔ نرخ ارز ${faNum(toman)} تومان (دریافت امروز) محاسبه شده است؛ ` +
        `تغییر بیش از ۶٪ در روز، به‌صورت پله‌ای اعمال می‌شود تا قیمت‌ها جهش نکنند.`);

      return factor;
    } catch (e) {
      // شبکه یا API در دسترس نبود — عدد معتبر مبنای صفحهٔ اصلی
      const toman = D.pricing.fallbackToman;
      setText($("#liveFx"), `$${faNum(toman)}`);
      setText(note, "نرخ مبنا — بدون اتصال");
      renderTours(1);
      setText($("#priceNote"),
        `اتصال به سرویس نرخ ارز برقرار نشد؛ قیمت‌ها با نرخ مبنای ${faNum(toman)} تومان نمایش داده می‌شوند.`);
      return 1;
    }
  }

  /* آب‌وهوای تهران — زنده، با بازگشت به مقدار معقول */
  async function loadWeather() {
    try {
      const url = `${WEATHER_URL}?latitude=${TEHRAN.lat}&longitude=${TEHRAN.lon}` +
        `&current=temperature_2m,weather_code&timezone=auto&forecast_days=1`;
      const data = await fetchJSON(url);
      const temp = safe(data && data.current && data.current.temperature_2m, NaN);

      if (!Number.isFinite(temp)) throw new Error("no temp");

      const code = safe(data.current.weather_code, 0);
      setText($("#liveWeather"), `${faNum(Math.round(temp))}°`);
      setText($("#liveWeatherNote"), `تهران — ${weatherLabel(code)}`);
    } catch (e) {
      setText($("#liveWeather"), "—");
      setText($("#liveWeatherNote"), "آب‌وهوا در دسترس نیست");
    }
  }

  function weatherLabel(code) {
    if (code === 0) return "آفتابی";
    if (code <= 2) return "کمی ابری";
    if (code === 3) return "ابری";
    if (code === 45 || code === 48) return "مه";
    if (code >= 51 && code <= 67) return "بارانی";
    if (code >= 71 && code <= 77) return "برفی";
    if (code >= 80 && code <= 82) return "رگبار";
    if (code >= 95) return "طوفانی";
    return "متغیر";
  }


  /* ═══════════ ۱۱. راه‌اندازی ═══════════ */
  function boot() {
    renderStatic();
    renderTours(1);   // ابتدا با نرخ مبنا؛ بعد با نرخ زنده جایگزین می‌شود

    initScrollChrome();
    initMenu();
    initHeroVideo();
    initCounters();
    initReveal();
    initParallax();

    tickClock();
    setInterval(tickClock, 30000);

    loadFx();
    loadWeather();

    // اگر کاربر بعد از قطعی به شبکه برگشت، داده تازه می‌شود
    window.addEventListener("online", () => { loadFx(); loadWeather(); });
    setInterval(loadFx, 20 * 60 * 1000);        // هر ۲۰ دقیقه
    setInterval(loadWeather, 30 * 60 * 1000);   // هر ۳۰ دقیقه
  }

  /* ═══════════ ⑨ خروج به سایت اصلی — بدون اینتروی تکراری ═══════════
     هر لینکی که به ../index.html می‌رود، پیش از رفتن یک نشانه می‌گذارد؛
     آن‌طرف اینتروی تمام‌صفحه یک‌بار دیده شده و دوباره نشان داده نمی‌شود.
     دلیلش ساده است: بازدیدکننده همین حالا «شروع ماجراجویی» را زده است.
     ═══════════════════════════════════════════════════════════════════ */
  function markWelcomeExit() {
    document.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest('a[href*="index.html"]');
      if (!a) return;
      try { sessionStorage.setItem("nourotour_welcome_jump", "1"); } catch (err) { /* بی‌اهمیت */ }
    }, true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
    document.addEventListener("DOMContentLoaded", markWelcomeExit, { once: true });
  } else {
    boot();
    markWelcomeExit();
  }
})();
