import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

export function NotFound() {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Compass size={26} />
      </span>
      <b>الصفحة غير موجودة</b>
      <p>الرابط الذي فتحته غير صحيح أو تم نقله.</p>
      <Link to="/" className="btn btn-primary mt-4" style={{ display: "inline-flex" }}>
        العودة للرئيسية
      </Link>
    </div>
  );
}
