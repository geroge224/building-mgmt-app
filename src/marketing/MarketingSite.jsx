import { useEffect, useState } from "react";

/* =============================================================
   AR FAMILY GROUP — public marketing site (Hebrew RTL).
   Editorial design system defined in ./marketing.css (scoped
   under `.mk-site` so it never interferes with the app).

   Placeholders — edit these before shipping:
     WHATSAPP_NUMBER  E.164 without leading + (e.g. 972501234567)
     PHONE_DISPLAY    Human-readable phone
     EMAIL            Contact email
     LOGO_SRC         Path in /public

   Netlify form:
     A hidden `<form name="contact">` is declared in index.html so
     Netlify picks it up at build time. This React form uses the
     same `name` and same field names. Do not rename either without
     updating the other.
   ============================================================= */

const WHATSAPP_NUMBER = "972522010132";
const PHONE_DISPLAY   = "052-201-0132";
const PHONE_TEL       = "0522010132";
const EMAIL           = "INFO@ARFAMILYGROUP.CO.IL";
const LOGO_SRC        = "/logo.jpg";

/* Hero carousel slides. Add / reorder / replace by editing this array only —
   no other code changes required. `alt` is empty because the hero copy
   already conveys the meaning; the slides are decorative. */
const HERO_SLIDES = [
  { src: "/images/hero-building-1.jpg", alt: "" },
  { src: "/images/hero-building-2.jpg", alt: "" },
  { src: "/images/hero-building-3.jpg", alt: "" },
];
const HERO_SLIDE_INTERVAL_MS = 5500;

const NAV = [
  { id: "hero",     label: "ראשי" },
  { id: "about",    label: "מי אנחנו" },
  { id: "services", label: "השירותים שלנו" },
  { id: "why",      label: "למה לבחור בנו" },
  { id: "how",      label: "איך זה עובד" },
  { id: "contact",  label: "צור קשר" },
];

export default function MarketingSite() {
  const [a11yOpen, setA11yOpen] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    const prevDir = html.dir, prevLang = html.lang;
    html.dir = "rtl"; html.lang = "he";
    document.title = "AR FAMILY GROUP · ניהול ואחזקת מבנים";
    return () => { html.dir = prevDir; html.lang = prevLang; };
  }, []);

  return (
    <div className="mk-site" dir="rtl" lang="he">
      <a href="#content" className="mk-skip">דלגו לתוכן הראשי</a>
      <Header />
      <main id="content">
        <Hero />
        <Stats />
        <About />
        <Services />
        <WhatWeSolve />
        <WhyChooseUs />
        <HowItWorks />
        <PropertyTypes />
        <TrustSection />
        <Testimonials />
        <ContactCTA />
        <FAQ />
      </main>
      <Footer onOpenA11y={() => setA11yOpen(true)} />
      <WhatsAppFloat />
      <MobileBar />
      <A11yStatement open={a11yOpen} onClose={() => setA11yOpen(false)} />
    </div>
  );
}

/* Sticky bottom action bar for phones — Hi-Tech pattern.
   Primary CTA + WhatsApp glyph in a pill. Desktop hides via CSS. */
function MobileBar() {
  const go = (e) => {
    e.preventDefault();
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <div className="mk-mobile-bar" role="region" aria-label="פעולות מהירות">
      <a href="#contact" className="mk-mb-btn mk-mb-btn--primary" onClick={go}>
        קבלו הצעת מחיר
      </a>
      <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer"
         className="mk-mb-btn mk-mb-btn--wa" aria-label="דברו איתנו בוואטסאפ">
        <WhatsAppGlyph solid />
      </a>
    </div>
  );
}

/* ============================================================
   HEADER
   ============================================================ */
function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen]         = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const go = (id) => (e) => {
    e.preventDefault();
    setOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <header className={`mk-header ${scrolled ? "is-scrolled" : ""}`}>
      <div className="mk-container mk-header__row">
        <a href="#hero" className="mk-brand" onClick={go("hero")}>
          <img src={LOGO_SRC} alt="AR FAMILY GROUP" className="mk-brand__logo" />
          <div>
            <div className="mk-brand__name">AR FAMILY GROUP</div>
            <div className="mk-brand__sub">ניהול ואחזקת מבנים</div>
          </div>
        </a>

        <nav className={`mk-nav ${open ? "is-open" : ""}`} aria-label="ניווט ראשי">
          {NAV.map((n) => (
            <a key={n.id} href={`#${n.id}`} onClick={go(n.id)} className="mk-nav__link">
              {n.label}
            </a>
          ))}
          <a href="#contact" onClick={go("contact")} className="mk-btn mk-btn--primary mk-nav__cta">
            קבלו הצעת מחיר
          </a>
        </nav>

        <button className="mk-burger" aria-label="פתיחת תפריט"
                aria-expanded={open ? "true" : "false"}
                onClick={() => setOpen((v) => !v)}>
          <span></span><span></span><span></span>
        </button>
      </div>
    </header>
  );
}

/* ============================================================
   HERO — premium Israeli residential focus
   ============================================================ */
const HERO_TRUST = [
  "זמינות גבוהה לכל תקלה",
  "שקיפות מלאה מול הוועד והדיירים",
  "אחריות אמיתית על הבניין",
];

function Hero() {
  return (
    <section id="hero" className="mk-hero">
      <div className="mk-hero__bg" aria-hidden="true">
        <IsraeliSkyline />
        <div className="mk-hero__glow" />
      </div>

      <div className="mk-container mk-hero__inner">
        <div className="mk-hero__copy">
          <span className="mk-hero__eyebrow">
            <span className="mk-hero__eyebrow-dot" aria-hidden="true" />
            AR FAMILY GROUP · ניהול ואחזקת מבנים
          </span>

          <h1 className="mk-hero__title">
            ניהול הבניין שלכם.
            <span className="mk-hero__title-2">בסטנדרט ישראלי חדש.</span>
          </h1>

          <p className="mk-hero__sub">
            AR FAMILY GROUP מלווה בנייני מגורים, ועדי בתים ובעלי נכסים
            בשירות ניהול ואחזקה מקצה לקצה. שירות אנושי, זמינות אמיתית
            ואחריות מלאה על כל בניין שבניהולנו.
          </p>

          <ul className="mk-hero__trust" aria-label="ההבטחות שלנו">
            {HERO_TRUST.map((t) => (
              <li key={t} className="mk-hero__trust-item">
                <CheckMark />
                <span>{t}</span>
              </li>
            ))}
          </ul>

          <div className="mk-hero__cta">
            <a href="#contact" className="mk-btn mk-btn--primary mk-btn--lg"
               onClick={(e) => { e.preventDefault();
                 document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" }); }}>
              קבלו הצעת מחיר
            </a>
            <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer"
               className="mk-btn mk-btn--wa mk-btn--lg">
              <WhatsAppGlyph solid /> דברו איתנו בוואטסאפ
            </a>
          </div>

          <div className="mk-hero__meta">
            <span className="mk-hero__meta-item">
              <StarMark /> שירות אישי לכל בניין
            </span>
            <span className="mk-hero__meta-sep" aria-hidden="true" />
            <a href={`tel:${PHONE_TEL}`} className="mk-hero__meta-item mk-hero__meta-link">
              <PhoneIcon /> <bdi>{PHONE_DISPLAY}</bdi>
            </a>
          </div>
        </div>

        <HeroCarousel />
      </div>
    </section>
  );
}

/* ============================================================
   HERO CAROUSEL — premium fade slider
   - Cross-fade between HERO_SLIDES every HERO_SLIDE_INTERVAL_MS
   - Pauses on hover / focus, respects prefers-reduced-motion
   - Keyboard-accessible dots, aria-live polite for a11y
   - First slide eager-loaded for LCP; rest lazy
   ============================================================ */
function HeroCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || paused || HERO_SLIDES.length <= 1) return;
    const t = setInterval(() => {
      setIndex((i) => (i + 1) % HERO_SLIDES.length);
    }, HERO_SLIDE_INTERVAL_MS);
    return () => clearInterval(t);
  }, [paused]);

  const go = (i) => setIndex(((i % HERO_SLIDES.length) + HERO_SLIDES.length) % HERO_SLIDES.length);

  return (
    <figure
      className="mk-hero__figure"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="mk-hero__figure-frame" aria-hidden="true" />

      <div className="mk-hero__carousel" aria-live="polite" aria-roledescription="carousel">
        {HERO_SLIDES.map((s, i) => (
          <img
            key={s.src}
            src={s.src}
            alt={s.alt}
            className={`mk-hero__slide ${i === index ? "is-active" : ""}`}
            loading={i === 0 ? "eager" : "lazy"}
            decoding={i === 0 ? "async" : "async"}
            fetchpriority={i === 0 ? "high" : "auto"}
            aria-hidden={i === index ? "false" : "true"}
            draggable={false}
          />
        ))}
      </div>

      <div className="mk-hero__figure-glow" aria-hidden="true" />
      <div className="mk-hero__figure-vignette" aria-hidden="true" />

      <div className="mk-hero__badge mk-hero__badge--top" aria-hidden="true">
        <span className="mk-hero__badge-icon"><ShieldMark /></span>
        <div>
          <div className="mk-hero__badge-value">אחריות מלאה</div>
          <div className="mk-hero__badge-label">על כל בניין שבניהולנו</div>
        </div>
      </div>

      <div className="mk-hero__badge mk-hero__badge--bottom" aria-hidden="true">
        <span className="mk-hero__badge-icon"><ClockMark /></span>
        <div>
          <div className="mk-hero__badge-value">זמינות גבוהה</div>
          <div className="mk-hero__badge-label">מענה מהיר לכל תקלה</div>
        </div>
      </div>

      {HERO_SLIDES.length > 1 && (
        <div className="mk-hero__dots" role="tablist" aria-label="בחירת תמונה">
          {HERO_SLIDES.map((_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === index ? "true" : "false"}
              aria-label={`תמונה ${i + 1}`}
              className={`mk-hero__dot ${i === index ? "is-active" : ""}`}
              onClick={() => go(i)}
            />
          ))}
        </div>
      )}
    </figure>
  );
}

/* ============================================================
   STATS — premium numeric strip, gold hairlines, RTL bidi-safe
   ============================================================ */
const STATS = [
  { value: "100%", label: "אחריות מלאה על כל בניין בניהולנו" },
  { value: "24/6", label: "זמינות גבוהה למענה על תקלות ופניות" },
  { value: "1:1",  label: "ליווי אישי לכל ועד בית ולכל דייר" },
  { value: "A+",   label: "סטנדרט שירות של חברה מובילה בתחום" },
];
function Stats() {
  return (
    <section aria-label="נתונים על השירות" className="mk-stats-section">
      <div className="mk-container">
        <div className="mk-stats">
          {STATS.map((s) => (
            <div key={s.label} className="mk-stat">
              <div className="mk-stat__value"><bdi>{s.value}</bdi></div>
              <div className="mk-stat__label">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   ABOUT — editorial, drop-cap paragraph + values panel
   ============================================================ */
function About() {
  const values = [
    "אחריות", "זמינות",
    "שקיפות", "סדר",
    "מקצועיות", "שירות אישי",
  ];
  return (
    <section id="about" className="mk-section mk-section--paper">
      <div className="mk-container">
        <SectionHead
          eyebrow="מי אנחנו"
          title="ניהול מבנים כמו שצריך. ברור, אנושי, מסודר."
        />
        <div className="mk-about">
          <div className="mk-about__lead">
            <p>
              <strong>AR FAMILY GROUP</strong> היא חברה לניהול ואחזקת מבנים
              המתמקדת בשירות מקצועי, אמין ושקוף לדיירים, ועדי בתים ובעלי נכסים.
            </p>
            <p>
              אנחנו מלווים בנייני מגורים ונכסים בניהול השוטף: טיפול בפניות
              דיירים, תיאום בעלי מקצוע, תחזוקה מונעת, בדיקות תקופתיות, ניהול
              מערכות הבניין ותקשורת ברורה עם ועד הבית והדיירים.
            </p>
            <p>
              המטרה שלנו פשוטה: להעניק לבניין שלכם שקט, סדר וביטחון לאורך כל
              הדרך.
            </p>
          </div>

          <aside className="mk-about__panel" aria-label="ערכי החברה">
            <div className="mk-about__panel-title">
              השירות מתחיל בערכים שאנחנו מביאים לכל בניין.
            </div>
            <ul className="mk-values">
              {values.map((v) => (
                <li key={v} className="mk-value">
                  <span className="mk-value__mark" /> {v}
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   SERVICES
   ============================================================ */
const SERVICES = [
  { icon: <BuildingIcon />, title: "ניהול ועד בית",
    body: "ניהול שוטף של צרכי הבניין, טיפול בפניות דיירים, תיאום ספקים ושמירה על סדר תפעולי." },
  { icon: <WrenchIcon />, title: "אחזקה שוטפת",
    body: "טיפול בתקלות, בדיקות תקופתיות, תחזוקה מונעת ומענה לצרכי הבניין לאורך כל השנה." },
  { icon: <BroomIcon />, title: "ניקיון ותחזוקת שטחים משותפים",
    body: "שמירה על סביבת מגורים נקייה, מסודרת ונעימה לדיירים ולאורחים." },
  { icon: <AlertIcon />, title: "טיפול בתקלות וקריאות שירות",
    body: "קבלת פניות, תיעדוף תקלות, תיאום בעלי מקצוע ומעקב עד לסיום הטיפול." },
  { icon: <NetworkIcon />, title: "ניהול ספקים ובעלי מקצוע",
    body: "עבודה מול אנשי מקצוע אמינים בתחומי חשמל, אינסטלציה, מעליות, ניקיון, גינון ועוד." },
  { icon: <CoinsIcon />, title: "גבייה וניהול שוטף",
    body: "סיוע בארגון התשלומים, מעקב אחר הוצאות ותפעול כלכלי מסודר של הבניין." },
  { icon: <ShieldIcon />, title: "בדיקות תקופתיות",
    body: "מעקב אחר מערכות הבניין, בטיחות, תחזוקה מונעת והיערכות לתקלות לפני שהן הופכות לבעיה." },
  { icon: <HeartIcon />, title: "ליווי אישי לדיירים ולוועד",
    body: "שירות זמין, ברור ואנושי שמעניק לדיירים תחושת ביטחון ושקט." },
];
function Services() {
  return (
    <section id="services" className="mk-section mk-section--light">
      <div className="mk-container">
        <SectionHead
          center
          eyebrow="השירותים שלנו"
          title="מעטפת ניהול ואחזקה מלאה, מקצה לקצה"
          sub="מעטפת ניהול ואחזקה מלאה לבנייני מגורים, ועדי בתים ונכסים."
        />
        <div className="mk-services">
          {SERVICES.map((s) => (
            <article key={s.title} className="mk-svc">
              <div className="mk-svc__icon">{s.icon}</div>
              <h3 className="mk-svc__title">{s.title}</h3>
              <p className="mk-svc__body">{s.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   WHAT WE SOLVE
   ============================================================ */
const SOLVE_LESS = [
  "פחות עומס על ועד הבית",
  "פחות רדיפה אחרי בעלי מקצוע",
  "פחות אי סדר מול דיירים",
  "פחות תקלות שנופלות בין הכיסאות",
];
const SOLVE_MORE = [
  "יותר שקיפות בקבלת ההחלטות",
  "יותר סדר בניהול השוטף",
  "יותר שקט נפשי לדיירים ולוועד",
  "תחזוקה שוטפת ומנוהלת לאורך זמן",
];
function WhatWeSolve() {
  return (
    <section id="solve" className="mk-section mk-section--paper">
      <div className="mk-container">
        <SectionHead
          center
          eyebrow="מה אנחנו פותרים"
          title="מה אנחנו פותרים עבורכם?"
          sub="ניהול בניין לא צריך להרגיש כמו עבודה שנייה. תפקידנו להוריד מכם את העומס ולהחזיר סדר וביטחון לניהול היומיומי."
        />
        <div className="mk-solve">
          <div className="mk-solve__col mk-solve__col--less">
            <div className="mk-solve__kicker">פחות</div>
            <ul>
              {SOLVE_LESS.map((s) => (
                <li key={s}><span className="mk-solve__minus" aria-hidden="true" />{s}</li>
              ))}
            </ul>
          </div>
          <div className="mk-solve__col mk-solve__col--more">
            <div className="mk-solve__kicker">יותר</div>
            <ul>
              {SOLVE_MORE.map((s) => (
                <li key={s}><span className="mk-solve__plus" aria-hidden="true">+</span>{s}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   WHY — editorial ledger
   ============================================================ */
const REASONS = [
  "שירות מקצועי ואמין",
  "זמינות גבוהה לדיירים ולוועד",
  "ניהול מסודר ושקוף",
  "טיפול מהיר בתקלות",
  "עבודה מול ספקים איכותיים",
  "יחס אישי לכל בניין",
  "סטנדרט שירות גבוה",
  "שקט נפשי לדיירים ולוועד",
];
function WhyChooseUs() {
  return (
    <section id="why" className="mk-section mk-section--dark">
      <div className="mk-container">
        <SectionHead
          onDark
          eyebrow="למה לבחור בנו"
          title="למה לבחור ב AR FAMILY GROUP?"
          sub="שמונה סיבות שהופכות את ההבדל בין ניהול שגרתי לניהול שמרגישים בכל יום."
        />
        <div className="mk-why">
          {REASONS.map((r, i) => (
            <div key={r} className="mk-why__row">
              <span className="mk-why__num">{String(i + 1).padStart(2, "0")}</span>
              <span className="mk-why__text">{r}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   HOW IT WORKS
   ============================================================ */
const STEPS = [
  { n: "01", title: "שיחת היכרות",
    body: "נבין את צרכי הבניין, מספר הדירות, מצב התחזוקה והציפיות של הדיירים והוועד." },
  { n: "02", title: "בדיקת הבניין",
    body: "נבצע סקירה ראשונית של הבניין, השטחים המשותפים, המערכות והצרכים התפעוליים." },
  { n: "03", title: "בניית תכנית שירות",
    body: "נציע תכנית ניהול ואחזקה שמתאימה בדיוק לבניין שלכם." },
  { n: "04", title: "תחילת עבודה",
    body: "מתחילים לנהל את הבניין בצורה מסודרת, מקצועית ושקופה." },
];
function HowItWorks() {
  return (
    <section id="how" className="mk-section mk-section--paper">
      <div className="mk-container">
        <SectionHead
          center
          eyebrow="איך מתחילים"
          title="ארבעה צעדים פשוטים לניהול מקצועי"
        />
        <ul className="mk-steps">
          {STEPS.map((s) => (
            <li key={s.n} className="mk-step">
              <h3 className="mk-step__title">{s.title}</h3>
              <p className="mk-step__body">{s.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ============================================================
   PROPERTY TYPES
   ============================================================ */
const PROPERTIES = [
  "בנייני מגורים",
  "ועדי בתים",
  "נכסים פרטיים",
  "מתחמי מגורים",
  "בניינים חדשים",
  "בניינים קיימים שצריכים סדר וניהול מקצועי",
];
function PropertyTypes() {
  return (
    <section id="properties" className="mk-section mk-section--light">
      <div className="mk-container">
        <SectionHead
          center
          eyebrow="למי השירות מתאים"
          title="פתרונות לכל סוג של בניין"
        />
        <div className="mk-props">
          {PROPERTIES.map((p) => (
            <span key={p} className="mk-prop">
              <span className="mk-prop__dot" aria-hidden="true" />
              {p}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   TRUST
   ============================================================ */
function TrustSection() {
  return (
    <section id="trust" className="mk-section mk-section--trust">
      <div className="mk-container mk-trust">
        <div className="mk-trust__eyebrow">הסטנדרט של AR FAMILY GROUP</div>
        <h2 className="mk-trust__title">
          ניהול שמרגישים בבניין.
        </h2>
        <p className="mk-trust__lead">
          כשיש מי שמנהל את הבניין בצורה נכונה, הדיירים מרגישים את זה בכל יום.
        </p>
        <p className="mk-trust__lead">
          פחות אי ודאות, פחות רדיפה אחרי בעלי מקצוע, פחות עומס על ועד הבית.
          יותר סדר, שקיפות ושקט נפשי.
        </p>
        <div className="mk-trust__rule" />
      </div>
    </section>
  );
}

/* ============================================================
   TESTIMONIALS — committee-chair quotes, premium editorial cards
   Replace with real client quotes + names as soon as available.
   Keep to three so the grid stays balanced on desktop and stacks
   cleanly on mobile.
   ============================================================ */
const TESTIMONIALS = [
  {
    quote:
      "מאז שהחברה מנהלת לנו את הבניין הכל אחר. יש סדר, יש מענה, ויש עם מי לדבר. שקט אמיתי לוועד ולדיירים.",
    name:  "יו״ר ועד בית",
    role:  "בניין מגורים, מרכז הארץ",
    initials: "י.ל",
  },
  {
    quote:
      "שירות מקצועי, זמין ואמין. תקלות נסגרות מהר, הדוחות ברורים, והדיירים מרגישים שמישהו באמת אחראי על הבניין.",
    name:  "בעלת נכסים",
    role:  "מספר בניינים להשקעה",
    initials: "מ.ק",
  },
  {
    quote:
      "עברנו אליהם אחרי שנים של בלגן. תוך חודש הכל התייצב. תחזוקה מסודרת, ספקים איכותיים ותקשורת ישרה עם ועד הבית.",
    name:  "חבר ועד בית",
    role:  "בניין מגורים, השרון",
    initials: "א.ר",
  },
];
function Testimonials() {
  return (
    <section id="testimonials" className="mk-section mk-section--paper">
      <div className="mk-container">
        <SectionHead
          center
          eyebrow="מה הלקוחות שלנו אומרים"
          title="ועדי בתים ובעלי נכסים ממליצים"
          sub="הצצה קטנה לדרך שבה אנחנו עובדים, מנקודת המבט של האנשים שסומכים עלינו על ניהול הבניין שלהם."
        />
        <div className="mk-testis">
          {TESTIMONIALS.map((t) => (
            <figure key={t.quote} className="mk-testi">
              <QuoteMark />
              <blockquote className="mk-testi__quote">{t.quote}</blockquote>
              <figcaption className="mk-testi__cap">
                <span className="mk-testi__avatar" aria-hidden="true">{t.initials}</span>
                <span className="mk-testi__who">
                  <span className="mk-testi__name">{t.name}</span>
                  <span className="mk-testi__role">{t.role}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
function QuoteMark() {
  return (
    <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"
         className="mk-testi__mark">
      <path d="M9 21c-1.7 0-3-1.3-3-3v-1c0-4.4 3.6-8 8-8v3c-2.8 0-5 2.2-5 5h0c1.7 0 3 1.3 3 3s-1.3 3-3 3zm12 0c-1.7 0-3-1.3-3-3v-1c0-4.4 3.6-8 8-8v3c-2.8 0-5 2.2-5 5h0c1.7 0 3 1.3 3 3s-1.3 3-3 3z"
            fill="currentColor" opacity="0.85"/>
    </svg>
  );
}

/* ============================================================
   CONTACT
   ============================================================ */
function ContactCTA() {
  const [sent, setSent] = useState(false);

  const onSubmit = (e) => {
    // Netlify handles the POST when deployed. On localhost, fall back to
    // mailto so `npm run dev` also has a usable path.
    if (window.location.hostname === "localhost") {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const body = [
        `שם: ${f.get("name") || ""}`,
        `טלפון: ${f.get("phone") || ""}`,
        `עיר: ${f.get("city") || ""}`,
        `מס׳ דירות: ${f.get("units") || ""}`,
        "",
        `הודעה: ${f.get("message") || ""}`,
      ].join("\n");
      window.location.href =
        `mailto:${EMAIL}?subject=${encodeURIComponent("פנייה מהאתר")}&body=${encodeURIComponent(body)}`;
      setSent(true);
    }
  };

  return (
    <section id="contact" className="mk-section mk-section--cta">
      <div className="mk-container mk-cta">
        <div className="mk-cta__intro">
          <SectionHead
            eyebrow="בואו נדבר"
            title="רוצים לנהל את הבניין בצורה מקצועית יותר?"
          />
          <p className="mk-cta__intro-copy">
            השאירו פרטים ונחזור אליכם לשיחת היכרות קצרה, ללא התחייבות.
            אנחנו כאן כדי לענות לכל שאלה, להבין את צרכי הבניין ולהציע תכנית
            ניהול שמתאימה בדיוק לכם.
          </p>

          <div className="mk-cta__contacts">
            <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer"
               className="mk-cta__contact">
              <span className="mk-cta__contact-icon"><WhatsAppGlyph /></span>
              דברו איתנו בוואטסאפ
            </a>
            <a href={`tel:${PHONE_TEL}`} className="mk-cta__contact">
              <span className="mk-cta__contact-icon"><PhoneIcon /></span>
              <bdi>{PHONE_DISPLAY}</bdi>
            </a>
            <a href={`mailto:${EMAIL}`} className="mk-cta__contact">
              <span className="mk-cta__contact-icon"><MailIcon /></span>
              <bdi>{EMAIL}</bdi>
            </a>
          </div>
        </div>

        <form className="mk-cta__form"
              name="contact"
              method="POST"
              data-netlify="true"
              netlify-honeypot="bot-field"
              onSubmit={onSubmit}>
          <input type="hidden" name="form-name" value="contact" />
          <p style={{ display: "none" }}>
            <label>Do not fill this out: <input name="bot-field" /></label>
          </p>

          <div className="mk-cta__form-title">
            השאירו פרטים ונחזור אליכם
          </div>

          <label className="mk-field">
            <span>שם מלא</span>
            <input name="name" type="text" required autoComplete="name" />
          </label>
          <label className="mk-field">
            <span>טלפון</span>
            <input name="phone" type="tel" required autoComplete="tel"
                   placeholder="050-0000000" />
          </label>
          <label className="mk-field">
            <span>עיר</span>
            <input name="city" type="text" />
          </label>
          <label className="mk-field">
            <span>מספר דירות בבניין</span>
            <input name="units" type="number" min="1" />
          </label>
          <label className="mk-field mk-field--full">
            <span>הודעה</span>
            <textarea name="message" rows="4"
                      placeholder="כתבו לנו על הבניין שלכם" />
          </label>

          <div className="mk-cta__form-cta">
            <button type="submit" className="mk-btn mk-btn--primary">
              שליחת פרטים
            </button>
            <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer"
               className="mk-btn mk-btn--ghost">
              <WhatsAppGlyph /> דברו איתנו בוואטסאפ
            </a>
          </div>

          {sent && (
            <p className="mk-form__ok">
              תודה! פתחנו לכם חלון מייל להשלמת השליחה.
            </p>
          )}
        </form>
      </div>
    </section>
  );
}

/* ============================================================
   FAQ
   ============================================================ */
const FAQS = [
  { q: "למי השירות מתאים?",
    a: "השירות מתאים לוועדי בתים, בנייני מגורים, בעלי נכסים ומתחמי מגורים שמעוניינים בניהול מקצועי ואחזקה שוטפת." },
  { q: "האם אתם מטפלים גם בתקלות דחופות?",
    a: "כן, אנו מסייעים בתיאום טיפול בתקלות מול בעלי מקצוע רלוונטיים ובהתאם לסוג השירות שסוכם." },
  { q: "האם ניתן לקבל הצעת מחיר לפי גודל הבניין?",
    a: "כן, הצעת המחיר נבנית לפי צרכי הבניין, מספר הדירות, רמת השירות והיקף האחזקה הנדרש." },
  { q: "האם אתם עובדים מול ועד הבית?",
    a: "כן, העבודה מתבצעת בשיתוף פעולה עם ועד הבית או נציגי הבניין, תוך שמירה על שקיפות וסדר." },
  { q: "האם השירות מתאים גם לבניין חדש?",
    a: "כן, ניתן ללוות בניינים חדשים כבר מהשלבים הראשונים של האכלוס והניהול השוטף." },
  { q: "איך מתחילים?",
    a: "משאירים פרטים באתר או יוצרים קשר, ואנו חוזרים לשיחת היכרות ובדיקת צרכים." },
];
function FAQ() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="mk-section mk-section--paper">
      <div className="mk-container">
        <SectionHead
          center
          eyebrow="שאלות נפוצות"
          title="כל מה שרציתם לדעת לפני שמתחילים"
        />
        <div className="mk-faq">
          {FAQS.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={item.q} className={`mk-faq__item ${isOpen ? "is-open" : ""}`}>
                <button className="mk-faq__q"
                        aria-expanded={isOpen ? "true" : "false"}
                        onClick={() => setOpen(isOpen ? -1 : i)}>
                  <span>{item.q}</span>
                  <span className="mk-faq__chev" aria-hidden="true">+</span>
                </button>
                {isOpen && <div className="mk-faq__a">{item.a}</div>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   FOOTER
   ============================================================ */
function Footer({ onOpenA11y }) {
  const year = new Date().getFullYear();
  return (
    <footer className="mk-footer">
      <div className="mk-container mk-footer__grid">
        <div>
          <div className="mk-brand">
            <img src={LOGO_SRC} alt="AR FAMILY GROUP"
                 className="mk-brand__logo mk-brand__logo--sm" />
            <div>
              <div className="mk-brand__name">AR FAMILY GROUP</div>
              <div className="mk-brand__sub">ניהול ואחזקת מבנים</div>
            </div>
          </div>
          <p className="mk-footer__blurb">
            ניהול, אחזקה ותפעול שוטף לבנייני מגורים, ועדי בתים ונכסים,
            עם אחריות, שקיפות וזמינות מלאה.
          </p>
        </div>

        <div>
          <h4 className="mk-footer__h">ניווט</h4>
          <ul className="mk-footer__list">
            {NAV.map((n) => (
              <li key={n.id}><a href={`#${n.id}`}>{n.label}</a></li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="mk-footer__h">צרו קשר</h4>
          <ul className="mk-footer__list">
            <li><a href={`tel:${PHONE_TEL}`}><bdi>{PHONE_DISPLAY}</bdi></a></li>
            <li><a href={`mailto:${EMAIL}`}><bdi>{EMAIL}</bdi></a></li>
            <li>
              <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer">
                וואטסאפ
              </a>
            </li>
            <li><a href="/app">כניסת לקוחות</a></li>
          </ul>
        </div>
      </div>

      <div className="mk-footer__bar">
        <div className="mk-container mk-footer__bar-row">
          <span>© {year} AR FAMILY GROUP · כל הזכויות שמורות</span>
          <span className="mk-footer__bar-actions">
            <button
              type="button"
              className="mk-footer__linkbtn"
              onClick={onOpenA11y}
            >
              הצהרת נגישות
            </button>
            <span className="mk-gold">ניהול ואחזקת מבנים</span>
          </span>
        </div>
      </div>
    </footer>
  );
}

/* ============================================================
   ACCESSIBILITY STATEMENT (הצהרת נגישות)
   Israeli law — התקנות שוויון זכויות לאנשים עם מוגבלות
   (התאמות נגישות לשירות), התשע"ג-2013 — requires a public
   accessibility statement on any commercial site.
   ============================================================ */
function A11yStatement({ open, onClose }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="mk-modal" role="dialog" aria-modal="true"
         aria-labelledby="a11y-title" onClick={onClose}>
      <div className="mk-modal__panel" onClick={(e) => e.stopPropagation()}>
        <button className="mk-modal__close" type="button"
                aria-label="סגירת החלון" onClick={onClose}>×</button>

        <h2 id="a11y-title" className="mk-modal__title">הצהרת נגישות</h2>
        <p className="mk-modal__sub">
          עודכן לאחרונה: {new Date().toLocaleDateString("he-IL")}
        </p>

        <div className="mk-modal__body">
          <p>
            חברת <strong>AR FAMILY GROUP</strong> רואה חשיבות רבה במתן שירות
            שוויוני ונגיש לכלל האוכלוסייה, לרבות אנשים עם מוגבלות. האתר נמצא
            בתהליך מתמשך של התאמה ושיפור נגישות, בהתאם לעקרונות תקנות שוויון
            זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע"ג-2013,
            ולעקרונות הנחיות WCAG 2.1 ותקן ישראלי 5568.
          </p>
          <p>
            <strong>חשוב לדעת:</strong> האתר לא עבר עדיין בדיקת נגישות פורמלית
            על ידי מורשה נגישות מוסמך. אנו פועלים באופן שוטף להתאים את האתר
            לכלל המשתמשים, ומזמינים אתכם לדווח לנו על כל קושי או רכיב שאינו
            נגיש דיו, כדי שנוכל לטפל בו במהירות.
          </p>

          <h3>אמצעי נגישות שכבר יושמו באתר</h3>
          <ul>
            <li>מבנה סמנטי עם כותרות היררכיות ותגיות ARIA לרכיבים אינטראקטיביים.</li>
            <li>ניווט באמצעות מקלדת, כולל קישור לדילוג ישירות לתוכן הראשי.</li>
            <li>ניגודיות צבעים גבוהה בין טקסט לרקע.</li>
            <li>תמיכה בהעדפת "האטת אנימציות" של מערכת ההפעלה.</li>
            <li>תוויות טקסטואליות ותוויות ARIA לפריטים אינטראקטיביים.</li>
            <li>עיצוב מותאם למובייל, לטאבלט ולמסך מגע, עם אזורי מגע נוחים.</li>
            <li>תמיכה מלאה בכיוון קריאה מימין לשמאל (RTL) עבור עברית.</li>
          </ul>

          <h3>סוגיות נגישות שאנו ממשיכים לשפר</h3>
          <p>
            ייתכנו באתר רכיבים שטרם הותאמו במלואם. אנו פועלים לאיתור ולתיקון
            שוטף של אלה, ונשמח לקבל מכם דיווחים לגבי כל רכיב שאינו נגיש דיו
            עבורכם.
          </p>

          <h3>פנייה לרכז הנגישות</h3>
          <p>
            אם נתקלתם בבעיית נגישות באתר, או שברצונכם לפנות אלינו בכל נושא
            הקשור לנגישות השירות, ניתן ליצור קשר דרך פרטי הרכז המפורטים למטה,
            ונחזור אליכם בהקדם האפשרי.
          </p>
          <ul className="mk-modal__contacts">
            <li>
              רכז נגישות: <strong>AR FAMILY GROUP</strong>
            </li>
            <li>
              תפקיד: שירות לקוחות ונגישות
            </li>
            <li>
              טלפון:{" "}
              <a href={`tel:${PHONE_TEL}`}>
                <bdi>{PHONE_DISPLAY}</bdi>
              </a>
            </li>
            <li>
              דוא"ל:{" "}
              <a href={`mailto:${EMAIL}`}>
                <bdi>{EMAIL}</bdi>
              </a>
            </li>
            <li>
              וואטסאפ:{" "}
              <a href={`https://wa.me/${WHATSAPP_NUMBER}`}
                 target="_blank" rel="noreferrer">
                <bdi>{PHONE_DISPLAY}</bdi>
              </a>
            </li>
          </ul>

          <p className="mk-modal__note">
            אנו מתחייבים לבחון כל פנייה בנושא נגישות ולטפל בה תוך פרק זמן סביר.
            הצהרה זו תעודכן מעת לעת בהתאם לשיפורי הנגישות שיוטמעו באתר.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   Helpers
   ============================================================ */
function SectionHead({ eyebrow, title, sub, center, onDark }) {
  return (
    <header className={`mk-head ${center ? "mk-head--center" : ""} ${onDark ? "on-dark" : ""}`}>
      {eyebrow && <div className="mk-head__eyebrow">{eyebrow}</div>}
      <h2 className="mk-head__title">{title}</h2>
      {sub && <p className="mk-head__sub">{sub}</p>}
    </header>
  );
}

function WhatsAppFloat() {
  return (
    <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer"
       className="mk-wa-float" aria-label="שלחו לנו הודעה בוואטסאפ">
      <WhatsAppGlyph solid />
    </a>
  );
}

/* ---------- Elegant line icons ---------- */
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.4,
                 strokeLinecap: "round", strokeLinejoin: "round" };
function BuildingIcon() { return (
  <svg viewBox="0 0 24 24" width="22" height="22" {...stroke}>
    <path d="M4 21V6l8-3 8 3v15" />
    <path d="M9 21v-6h6v6" />
    <path d="M8 9h.01M12 9h.01M16 9h.01M8 13h.01M16 13h.01" />
  </svg>); }
function WrenchIcon() { return (
  <svg viewBox="0 0 24 24" width="22" height="22" {...stroke}>
    <path d="M14.7 6.3a4 4 0 105.66 5.66l-1.42-1.41a2 2 0 11-2.83-2.83l-1.41-1.42z" />
    <path d="M14.7 6.3L4 17a2.5 2.5 0 003.5 3.5L18.2 9.8" />
  </svg>); }
function BroomIcon() { return (
  <svg viewBox="0 0 24 24" width="22" height="22" {...stroke}>
    <path d="M14 4l6 6" />
    <path d="M4 20l6-6 4 4-6 6z" />
    <path d="M17 7l3 3" />
  </svg>); }
function AlertIcon() { return (
  <svg viewBox="0 0 24 24" width="22" height="22" {...stroke}>
    <path d="M12 3l10 18H2L12 3z" />
    <path d="M12 10v5M12 18v.01" />
  </svg>); }
function NetworkIcon() { return (
  <svg viewBox="0 0 24 24" width="22" height="22" {...stroke}>
    <circle cx="12" cy="4" r="2"/><circle cx="4" cy="20" r="2"/><circle cx="20" cy="20" r="2"/>
    <path d="M12 6v6M12 12l-6 6M12 12l6 6"/>
  </svg>); }
function CoinsIcon() { return (
  <svg viewBox="0 0 24 24" width="22" height="22" {...stroke}>
    <ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.66 2.69 3 6 3s6-1.34 6-3V7"/>
    <ellipse cx="15" cy="15" rx="6" ry="3"/><path d="M9 15v5c0 1.66 2.69 3 6 3s6-1.34 6-3v-5"/>
  </svg>); }
function ShieldIcon() { return (
  <svg viewBox="0 0 24 24" width="22" height="22" {...stroke}>
    <path d="M12 3l8 3v6c0 4.5-3.4 8.4-8 9-4.6-.6-8-4.5-8-9V6l8-3z" />
    <path d="M9 12l2 2 4-4" />
  </svg>); }
function HeartIcon() { return (
  <svg viewBox="0 0 24 24" width="22" height="22" {...stroke}>
    <path d="M12 21s-8-5.5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.5-8 11-8 11z"/>
  </svg>); }
function PhoneIcon() { return (
  <svg viewBox="0 0 24 24" width="18" height="18" {...stroke}>
    <path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1.9.3 1.7.6 2.5a2 2 0 01-.5 2.1L8.1 9.5a16 16 0 006 6l1.2-1.2a2 2 0 012.1-.5c.8.3 1.6.5 2.5.6a2 2 0 011.7 2z"/>
  </svg>); }
function MailIcon() { return (
  <svg viewBox="0 0 24 24" width="18" height="18" {...stroke}>
    <path d="M4 5h16v14H4z"/><path d="M4 6l8 7 8-7"/>
  </svg>); }
function WhatsAppGlyph({ solid }) {
  if (solid) return (
    <svg viewBox="0 0 32 32" width="26" height="26" fill="#fff">
      <path d="M19.11 17.24c-.28-.14-1.66-.82-1.92-.92-.26-.09-.45-.14-.63.14-.19.28-.72.92-.88 1.11-.16.19-.32.21-.6.07-.28-.14-1.18-.44-2.24-1.39-.83-.74-1.39-1.66-1.55-1.94-.16-.28-.02-.43.12-.57.13-.13.28-.32.42-.49.14-.16.19-.28.28-.47.09-.19.05-.35-.02-.49-.07-.14-.63-1.52-.86-2.08-.23-.55-.46-.47-.63-.48h-.54c-.19 0-.49.07-.75.35s-1 .98-1 2.38 1.02 2.76 1.16 2.95c.14.19 2.01 3.06 4.87 4.29.68.29 1.21.47 1.63.6.68.22 1.3.19 1.79.11.55-.08 1.66-.68 1.9-1.34.23-.66.23-1.22.16-1.34-.07-.12-.26-.19-.54-.33z"/>
      <path d="M27.19 4.81C24.24 1.86 20.28.24 16 .24 7.34.24.32 7.26.32 15.92c0 2.78.73 5.5 2.11 7.9L.2 31.76l8.1-2.13a15.7 15.7 0 007.7 1.96c8.66 0 15.68-7.02 15.68-15.68 0-4.28-1.62-8.24-4.49-11.1zM16 28.91c-2.33 0-4.62-.63-6.61-1.82l-.47-.28-4.81 1.27 1.29-4.69-.31-.48A12.72 12.72 0 013.42 16C3.42 9.09 9.08 3.43 16 3.43c3.4 0 6.6 1.32 9 3.73 2.4 2.41 3.73 5.6 3.73 9 0 6.91-5.66 12.57-12.57 12.57z"/>
    </svg>);
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" {...stroke}>
      <path d="M20 14.4a8 8 0 01-8 8c-1.5 0-2.9-.4-4.1-1.1L3 22.5l1.2-4.9A8 8 0 1120 14.4z"/>
    </svg>);
}

function CheckMark() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"
         className="mk-check-mark">
      <circle cx="12" cy="12" r="11" fill="rgba(201,164,92,0.18)"
              stroke="rgba(201,164,92,0.55)" strokeWidth="1" />
      <path d="M7.5 12.5l3 3 6-6.5" fill="none"
            stroke="#E6C583" strokeWidth="1.7"
            strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function StarMark() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.7 6.6 19.5l1.2-6L3.3 9.3l6.1-.7L12 3z"
            fill="#C9A45C" opacity="0.9"/>
    </svg>
  );
}
function ShieldMark() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M12 3l8 3v6c0 4.5-3.4 8.4-8 9-4.6-.6-8-4.5-8-9V6l8-3z"
            fill="rgba(201,164,92,0.14)" stroke="#C9A45C" strokeWidth="1.4"/>
      <path d="M9 12l2 2 4-4" fill="none" stroke="#E6C583"
            strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}
function ClockMark() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="rgba(201,164,92,0.14)"
              stroke="#C9A45C" strokeWidth="1.4"/>
      <path d="M12 7v5l3 2" fill="none" stroke="#E6C583"
            strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

/* Refined Israeli residential skyline — apartment blocks, towers,
   rooftop water tanks and solar panels. Low-opacity gold outline
   so it feels like a subtle architectural sketch behind the copy. */
function IsraeliSkyline() {
  return (
    <svg className="mk-hero__skyline" viewBox="0 0 1440 480"
         preserveAspectRatio="xMidYEnd slice" aria-hidden="true">
      <defs>
        <linearGradient id="mk-sky-stroke" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%"  stopColor="rgba(201,164,92,0.55)" />
          <stop offset="100%" stopColor="rgba(201,164,92,0.10)" />
        </linearGradient>
        <linearGradient id="mk-sky-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%"  stopColor="rgba(10,26,47,0.00)" />
          <stop offset="100%" stopColor="rgba(10,26,47,0.55)" />
        </linearGradient>
      </defs>

      {/* Base soft ground shadow */}
      <rect x="0" y="380" width="1440" height="100" fill="url(#mk-sky-fill)" />

      {/* Back layer — distant towers, thinner stroke */}
      <g fill="none" stroke="url(#mk-sky-stroke)" strokeWidth="1" opacity="0.55">
        <path d="M60 480 V240 H130 V480 Z"/>
        <path d="M150 480 V300 H210 V480 Z"/>
        <path d="M240 480 V190 H310 V480 Z"/>
        <path d="M330 480 V270 H390 V480 Z"/>
        <path d="M410 480 V150 H500 V480 Z"/>
        <path d="M980 480 V210 H1050 V480 Z"/>
        <path d="M1070 480 V280 H1130 V480 Z"/>
        <path d="M1150 480 V170 H1230 V480 Z"/>
        <path d="M1250 480 V300 H1310 V480 Z"/>
        <path d="M1330 480 V220 H1400 V480 Z"/>
      </g>

      {/* Featured residential tower — center-left */}
      <g fill="none" stroke="url(#mk-sky-stroke)" strokeWidth="1.2">
        <path d="M540 480 V120 H660 V480 Z"/>
        {/* Rooftop water tank + antenna */}
        <path d="M568 120 V96 H612 V120"/>
        <circle cx="590" cy="90" r="6"/>
        <path d="M636 120 V78"/>
        <path d="M632 84 L640 84"/>
        {/* Balcony grid — 10 floors × 3 bays */}
        {Array.from({ length: 10 }).map((_, r) =>
          Array.from({ length: 3 }).map((__, c) => {
            const x = 550 + c * 38;
            const y = 138 + r * 32;
            return <rect key={`t1-${r}-${c}`} x={x} y={y} width="28" height="20" rx="1" />;
          })
        )}
      </g>

      {/* Apartment block — mid, right of center */}
      <g fill="none" stroke="url(#mk-sky-stroke)" strokeWidth="1.2">
        <path d="M700 480 V220 H860 V480 Z"/>
        {/* Rooftop solar panels (Israeli detail) */}
        <path d="M720 220 V206 H760 V220 Z"/>
        <path d="M780 220 V206 H820 V220 Z"/>
        <path d="M735 213 L745 213 M795 213 L805 213"/>
        {/* Window grid — 7 rows × 5 bays */}
        {Array.from({ length: 7 }).map((_, r) =>
          Array.from({ length: 5 }).map((__, c) => {
            const x = 712 + c * 30;
            const y = 236 + r * 32;
            return <rect key={`b1-${r}-${c}`} x={x} y={y} width="22" height="20" rx="1" />;
          })
        )}
        {/* Entrance */}
        <rect x="770" y="440" width="20" height="40" rx="1" />
      </g>

      {/* Slim residential tower — right side */}
      <g fill="none" stroke="url(#mk-sky-stroke)" strokeWidth="1.2">
        <path d="M900 480 V80 H990 V480 Z"/>
        {/* Rooftop water tank */}
        <rect x="920" y="60" width="30" height="20" rx="1" />
        <path d="M958 80 V50"/>
        {/* Vertical center rule */}
        <path d="M945 90 V478"/>
        {/* Windows — twin columns × 13 floors */}
        {Array.from({ length: 13 }).map((_, r) => {
          const y = 100 + r * 28;
          return (
            <g key={`t2-${r}`}>
              <rect x="912" y={y} width="26" height="18" rx="1" />
              <rect x="952" y={y} width="26" height="18" rx="1" />
            </g>
          );
        })}
      </g>

      {/* Low-rise block — foreground right */}
      <g fill="none" stroke="url(#mk-sky-stroke)" strokeWidth="1.2">
        <path d="M330 480 V330 H520 V480 Z"/>
        {Array.from({ length: 4 }).map((_, r) =>
          Array.from({ length: 6 }).map((__, c) => {
            const x = 342 + c * 30;
            const y = 344 + r * 30;
            return <rect key={`l1-${r}-${c}`} x={x} y={y} width="20" height="18" rx="1" />;
          })
        )}
        <rect x="418" y="440" width="18" height="40" rx="1" />
      </g>

      {/* Palm tree hints — subtle, minimal */}
      <g fill="none" stroke="url(#mk-sky-stroke)" strokeWidth="1" opacity="0.9">
        <path d="M240 480 V420" />
        <path d="M240 420 Q225 405 210 410"/>
        <path d="M240 420 Q255 405 270 410"/>
        <path d="M240 420 Q232 400 224 396"/>
        <path d="M240 420 Q248 400 256 396"/>

        <path d="M1090 480 V430" />
        <path d="M1090 430 Q1075 418 1062 421"/>
        <path d="M1090 430 Q1105 418 1118 421"/>
        <path d="M1090 430 Q1084 410 1076 408"/>
        <path d="M1090 430 Q1096 410 1104 408"/>
      </g>
    </svg>
  );
}
