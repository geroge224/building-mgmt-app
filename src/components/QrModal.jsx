export default function QrModal({ building, onClose }) {
  if (!building) return null;
  const link = `${window.location.origin}/?building=${encodeURIComponent(building.id)}`;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <div>
            <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>QR לבניין</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
              {building.name}
            </div>
          </div>
          <button className="btn btn--light" onClick={onClose}>סגירה</button>
        </div>
        <div className="modal__body" style={{ textAlign: "center" }}>
          <p style={{ color: "#64748b", marginBottom: 12 }}>
            הדפיסו את ה-QR בכניסה לבניין. דיירים שיסרקו ייפתח להם מסך פתיחת קריאה
            עם הבניין הזה מסומן אוטומטית.
          </p>
          <div className="qr-box" aria-label="QR placeholder" />
          <div style={{
            marginTop: 14, padding: 10, background: "#f8fafc",
            border: "1px solid #e2e8f0", borderRadius: 12,
            fontSize: 13, color: "#0f172a", wordBreak: "break-all",
          }}>
            🔗 {link}
          </div>
          <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 10 }}>
            ⚠ זוהי תצוגה מקדימה. ייצור QR אמיתי יתבצע בחיבור לשירות יצירת QR בענן.
          </p>
        </div>
        <div className="modal__foot">
          <button className="btn btn--light"
                  onClick={() => { navigator.clipboard?.writeText(link); }}>
            העתקת קישור
          </button>
          <button className="btn btn--primary" onClick={onClose}>סיום</button>
        </div>
      </div>
    </div>
  );
}
