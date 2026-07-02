import { useEffect, useState } from "react";
import { subscribeToasts } from "../lib/toast";

export default function ToastContainer() {
  const [list, setList] = useState([]);
  useEffect(() => {
    return subscribeToasts((t) => {
      setList((l) => [...l, t]);
      setTimeout(() => setList((l) => l.filter((x) => x.id !== t.id)), 3500);
    });
  }, []);
  return (
    <div className="toast-wrap" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className={`toast toast--${t.kind}`}>{t.text}</div>
      ))}
    </div>
  );
}
