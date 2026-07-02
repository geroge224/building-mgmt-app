import { WHATSAPP_NUMBER, COMPANY_PHONE, COMPANY_EMAIL } from "../lib/constants";
import { useT } from "../i18n";

export default function Contact() {
  const t = useT();
  const wa = `https://wa.me/${WHATSAPP_NUMBER}`;
  const tel = COMPANY_PHONE.replace(/[^\d]/g, "");
  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">{t("contact.title")}</h1>
          <p className="page__lede">{t("contact.lede")}</p>
        </div>
      </div>

      <div className="list-grid">
        <ContactCard
          icon="💬" tone="green"
          title={t("contact.whatsapp")}
          line={`+${WHATSAPP_NUMBER}`}
          cta={t("contact.openWa")}
          href={wa}
        />
        <ContactCard
          icon="📞" tone="navy"
          title={t("contact.phone")}
          line={COMPANY_PHONE}
          cta={t("contact.call")}
          href={`tel:${tel}`}
        />
        <ContactCard
          icon="✉️" tone="gold"
          title={t("contact.email")}
          line={COMPANY_EMAIL}
          cta={t("contact.sendMail")}
          href={`mailto:${COMPANY_EMAIL}`}
        />
        <div className="list-card">
          <div className="list-card__title">🕘 {t("contact.hours")}</div>
          <div className="list-card__meta" style={{ marginTop: 6 }}>
            {t("contact.hoursValue")}
          </div>
        </div>
      </div>
    </div>
  );
}

function ContactCard({ icon, tone, title, line, cta, href }) {
  const tones = {
    green: "linear-gradient(135deg, #25d366, #128c7e)",
    navy:  "linear-gradient(135deg, var(--navy-2), var(--navy-3))",
    gold:  "linear-gradient(135deg, var(--gold), var(--gold-3))",
  };
  return (
    <div className="list-card" style={{ display: "flex", gap: 14, alignItems: "center" }}>
      <div style={{
        width: 56, height: 56, borderRadius: 16,
        background: tones[tone], color: "white",
        display: "grid", placeItems: "center",
        fontSize: 24, flexShrink: 0,
      }}>{icon}</div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="list-card__title">{title}</div>
        <div className="list-card__meta" style={{ marginTop: 2, wordBreak: "break-all" }}>
          {line}
        </div>
        <a href={href} target="_blank" rel="noopener noreferrer"
           className="btn btn--primary" style={{ marginTop: 10 }}>
          {cta}
        </a>
      </div>
    </div>
  );
}
