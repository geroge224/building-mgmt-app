import { useT } from "../i18n";

export default function FAB({ onClick }) {
  const t = useT();
  const label = t("fab.openTicket");
  return (
    <button className="fab" onClick={onClick} title={label} aria-label={label}>
      ＋
    </button>
  );
}
