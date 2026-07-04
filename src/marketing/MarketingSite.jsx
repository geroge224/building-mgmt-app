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

const WHATSAPP_NUMBER = "972500000000";
const PHONE_DISPLAY   = "050-000-0000";
const EMAIL           = "info@arfamilygroup.co.il";
const LOGO_SRC        = "/logo.jpg";

const NAV = [
  { id: "hero",     label: "ראשי" },
  { id: "about",    label: "מי אנחנו" },
  { id: "services", label: "השירותים שלנו" },
  { id: "why",      label: "למה לבחור בנו" },
  { id: "how",      label: "איך זה עובד" },
  { id: "contact",  label: "צור קשר" },
];

export default function MarketingSite() {
  useEffect(() => {
    const html = document.documentElement;
    const prevDir = html.dir, prevLang = html.lang;
    html.dir = "rtl"; html.lang = "he";
    document.title = "AR FAMILY GROUP · ניהול ואחזקת מבנים";
    return () => { html.dir = prevDir; html.lang = prevLang; };
  }, []);

  return (
    <div className="mk-site" dir="rtl" lang="he">
      <Header />
      <main>
        <Hero />
        <About />
        <Services />
        <WhatWeSolve />
        <WhyChooseUs />
        <HowItWorks />
        <PropertyTypes />
        <TrustSection />
        <ContactCTA />
        <FAQ />
      </main>
      <Footer />
      <WhatsAppFloat />
      <MobileBar />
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
   HERO — split editorial layout
   ============================================================ */
function Hero() {
  return (
    <section id="hero" className="mk-hero">
      <BuildingsSilhouette />
      <div className="mk-container mk-hero__inner">
        <div className="mk-hero__copy" style={{ order: 1 }}>
          <div className="mk-hero__eyebrow">AR FAMILY GROUP</div>
          <h1 className="mk-hero__title">
            ניהול ואחזקת מבנים
            <span className="mk-hero__title-2">בסטנדרט גבוה יותר</span>
          </h1>
          <p className="mk-hero__sub">
            אנחנו מעניקים שירותי ניהול, אחזקה ותפעול שוטף לבנייני מגורים,
            ועדי בתים ובעלי נכסים, עם אחריות, שקיפות וזמינות מלאה.
          </p>
          <div className="mk-hero__cta">
            <a href="#contact" className="mk-btn mk-btn--primary mk-btn--lg"
               onClick={(e) => { e.preventDefault();
                 document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" }); }}>
              קבלו הצעת מחיר
            </a>
            <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer"
               className="mk-btn mk-btn--ghost mk-btn--lg">
              <WhatsAppGlyph /> דברו איתנו בוואטסאפ
            </a>
          </div>
        </div>

        <div className="mk-hero__brand" aria-hidden="true">
          <div className="mk-hero__brand-frame" />
          <div className="mk-hero__brand-inner">
            <img src={LOGO_SRC} alt="" className="mk-hero__brand-logo" />
            <div className="mk-hero__brand-name">AR FAMILY GROUP</div>
            <div className="mk-hero__brand-sub">ניהול ואחזקת מבנים</div>
            <div className="mk-hero__brand-rule" />
            <div className="mk-hero__brand-motto">
              סטנדרט של שירות, סדר ושקט נפשי לכל בניין.
            </div>
          </div>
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
            <a href={`tel:${PHONE_DISPLAY.replace(/[^\d+]/g, "")}`} className="mk-cta__contact">
              <span className="mk-cta__contact-icon"><PhoneIcon /></span>
              {PHONE_DISPLAY}
            </a>
            <a href={`mailto:${EMAIL}`} className="mk-cta__contact">
              <span className="mk-cta__contact-icon"><MailIcon /></span>
              {EMAIL}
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
function Footer() {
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
            <li><a href={`tel:${PHONE_DISPLAY.replace(/[^\d+]/g, "")}`}>{PHONE_DISPLAY}</a></li>
            <li><a href={`mailto:${EMAIL}`}>{EMAIL}</a></li>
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
          <span className="mk-gold">ניהול ואחזקת מבנים</span>
        </div>
      </div>
    </footer>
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

/* Silhouette — refined skyline behind the hero */
function BuildingsSilhouette() {
  return (
    <svg className="mk-hero__silhouette" viewBox="0 0 1200 300"
         preserveAspectRatio="xMidYEnd slice" aria-hidden="true">
      <defs>
        <linearGradient id="mk-sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%"  stopColor="rgba(208,168,98,0.24)" />
          <stop offset="100%" stopColor="rgba(208,168,98,0.06)" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="url(#mk-sky)" strokeWidth="1">
        <path d="M40 300 V190 H110 V300 Z"/>
        <path d="M130 300 V150 H220 V300 Z"/>
        <path d="M240 300 V100 H340 V300 Z"/>
        <path d="M360 300 V180 H420 V300 Z"/>
        <path d="M450 300 V60  H560 V300 Z"/>
        <path d="M580 300 V130 H650 V300 Z"/>
        <path d="M680 300 V210 H750 V300 Z"/>
        <path d="M770 300 V115 H850 V300 Z"/>
        <path d="M880 300 V150 H950 V300 Z"/>
        <path d="M970 300 V85  H1080 V300 Z"/>
        <path d="M1100 300 V180 H1160 V300 Z"/>
      </g>
      {/* Windows removed to keep the silhouette calm and editorial. */}
    </svg>
  );
}
