import { WHATSAPP_NUMBER } from "../lib/constants";
import { useT } from "../i18n";

/* Inline SVG that matches the real WhatsApp brand mark
   (white phone-in-chat-bubble glyph on a green circle). */
function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
      <path
        fill="#fff"
        d="M16.04 4.5C9.7 4.5 4.55 9.64 4.55 15.98c0 2.04.54 4.04 1.57 5.79L4.5 27.5l5.86-1.54a11.4 11.4 0 0 0 5.68 1.45h.01c6.34 0 11.49-5.14 11.49-11.48 0-3.07-1.2-5.95-3.36-8.12A11.45 11.45 0 0 0 16.04 4.5zm0 20.99h-.01a9.55 9.55 0 0 1-4.87-1.33l-.35-.21-3.48.91.93-3.39-.23-.36a9.52 9.52 0 0 1-1.45-5.06c0-5.26 4.28-9.54 9.55-9.54 2.55 0 4.95.99 6.76 2.79a9.5 9.5 0 0 1 2.8 6.76c0 5.27-4.28 9.55-9.55 9.55zm5.24-7.16c-.29-.14-1.7-.84-1.96-.94-.26-.1-.46-.14-.65.14-.19.29-.74.94-.91 1.13-.17.19-.34.21-.62.07-.29-.14-1.21-.45-2.31-1.43-.85-.76-1.43-1.7-1.6-1.99-.17-.29-.02-.45.13-.59.13-.13.29-.34.43-.51.14-.17.19-.29.29-.48.1-.19.05-.36-.02-.51-.07-.14-.65-1.57-.89-2.15-.23-.56-.47-.49-.65-.5l-.55-.01c-.19 0-.5.07-.76.36-.26.29-1 .97-1 2.37 0 1.4 1.02 2.75 1.17 2.94.14.19 2.02 3.09 4.89 4.33.68.29 1.21.47 1.62.6.68.22 1.3.19 1.79.12.55-.08 1.7-.7 1.94-1.37.24-.67.24-1.25.17-1.37-.07-.12-.26-.19-.55-.33z"
      />
    </svg>
  );
}

export default function WhatsAppFAB() {
  const t = useT();
  const url = `https://wa.me/${WHATSAPP_NUMBER}`;
  const label = t("wa.label");
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="fab-btn fab-btn--whatsapp"
      title={label}
      aria-label={label}
    >
      <WhatsAppIcon />
    </a>
  );
}
