import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  Beaker,
  Building2,
  ClipboardList,
  AlertTriangle,
  Heart,
  MapPin,
  Package,
  Pill,
  ShieldAlert,
  Stethoscope,
  Tablet,
  Thermometer,
  TriangleAlert,
} from "lucide-react";
import { api, formatPrice } from "../lib/api";
import type { DrugDetail as DrugDetailType, DrugSummary } from "../lib/types";
import { useApp } from "../lib/app-context";
import { DrugCard } from "../components/DrugCard";

export function DrugDetail() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const { favoriteSlugs, toggleFavorite } = useApp();
  const [drug, setDrug] = useState<DrugDetailType | null>(null);
  const [alternatives, setAlternatives] = useState<DrugSummary[]>([]);
  const [error, setError] = useState<"notfound" | "network" | null>(null);

  useEffect(() => {
    let alive = true;
    setDrug(null);
    setError(null);
    api
      .drug(slug)
      .then((data) => {
        if (!alive) return;
        setDrug(data);
        document.title = `${data.brand_name_ar} — APH`;
        api
          .drugs({ q: data.generic_name_en, pageSize: 6 })
          .then((res) => alive && setAlternatives(res.items.filter((d) => d.slug !== data.slug)))
          .catch(() => undefined);
      })
      .catch((err: { status?: number }) => {
        if (!alive) return;
        setError(err?.status === 404 ? "notfound" : "network");
      });
    return () => {
      alive = false;
      document.title = "APH — دليل الأدوية | عبدالمجيد للصيدلة";
    };
  }, [slug]);

  if (error) {
    return (
      <div className="empty">
        <span className="empty-icon">
          <AlertTriangle size={26} />
        </span>
        <b>{error === "notfound" ? "الدواء غير موجود" : "تعذر تحميل بيانات الدواء"}</b>
        <p>{error === "notfound" ? "قد يكون الرابط غير صحيح أو أُزيل الدواء من الدليل." : "تحقق من اتصالك ثم أعد المحاولة."}</p>
        <button className="btn btn-ghost mt-4" onClick={() => navigate(-1)}>
          رجوع
        </button>
      </div>
    );
  }

  if (!drug) {
    return (
      <div className="stack">
        <div className="skeleton" style={{ height: 210 }} />
        <div className="skeleton" style={{ height: 130 }} />
        <div className="skeleton" style={{ height: 170 }} />
      </div>
    );
  }

  const isFav = favoriteSlugs.has(drug.slug);

  return (
    <>
      <div className="detail-top">
        <button className="back-btn" onClick={() => navigate(-1)}>
          <ArrowRight size={16} />
          رجوع
        </button>
        <div className="row" style={{ gap: 8 }}>
          <Link to={`/search?class=${drug.class_code}`} className="chip">
            {drug.class_name_ar}
          </Link>
          <button
            className={`icon-btn${isFav ? " active" : ""}`}
            aria-label={isFav ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}
            aria-pressed={isFav}
            onClick={() => void toggleFavorite(drug)}
            style={isFav ? { color: "var(--red)", background: "var(--red-soft)" } : undefined}
          >
            <Heart size={18} fill={isFav ? "currentColor" : "none"} />
          </button>
        </div>
      </div>

      <section className="detail-hero">
        <div className="detail-head">
          <span className="detail-icon">
            <Pill size={32} strokeWidth={1.7} />
          </span>
          <div>
            <h1>{drug.brand_name_ar}</h1>
            <div className="en">{drug.brand_name_en}</div>
            <div className="row wrap mt-2" style={{ gap: 6 }}>
              <span className={drug.rx ? "tag rx" : "tag otc"}>{drug.rx ? "بوصفة طبية" : "بدون وصفة"}</span>
              <span className="tag price">{formatPrice(drug.price_yer)}</span>
            </div>
          </div>
        </div>

        <p className="muted mt-4" style={{ fontSize: 13.5 }}>
          {drug.short_ar}
        </p>

        <div className="detail-specs">
          <div className="spec">
            <span>المادة الفعالة</span>
            <b>{drug.generic_name_ar}</b>
          </div>
          <div className="spec">
            <span>التركيز</span>
            <b>{drug.strength}</b>
          </div>
          <div className="spec">
            <span>الشكل الدوائي</span>
            <b>{drug.form}</b>
          </div>
          <div className="spec">
            <span>العبوة</span>
            <b>{drug.pack_size}</b>
          </div>
        </div>
      </section>

      {drug.dosage_ar.length > 0 && (
        <section className="card">
          <div className="card-head">
            <span className="ic">
              <ClipboardList size={17} />
            </span>
            <h3>الجرعات</h3>
          </div>
          {drug.dosage_ar.map((dose) => (
            <div className="dose-row" key={dose.group}>
              <div className="g">{dose.group}</div>
              <div className="t">{dose.text}</div>
            </div>
          ))}
        </section>
      )}

      {drug.indications_ar.length > 0 && (
        <section className="card">
          <div className="card-head">
            <span className="ic">
              <Stethoscope size={17} />
            </span>
            <h3>دواعي الاستخدام</h3>
          </div>
          <ul>
            {drug.indications_ar.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      )}

      {drug.contraindications_ar.length > 0 && (
        <section className="card danger">
          <div className="card-head">
            <span className="ic">
              <ShieldAlert size={17} />
            </span>
            <h3>موانع الاستخدام</h3>
          </div>
          <ul>
            {drug.contraindications_ar.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      )}

      {drug.side_effects_ar.length > 0 && (
        <section className="card">
          <div className="card-head">
            <span className="ic" style={{ background: "var(--amber-soft)", color: "var(--amber)" }}>
              <TriangleAlert size={17} />
            </span>
            <h3>الآثار الجانبية المحتملة</h3>
          </div>
          <ul>
            {drug.side_effects_ar.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      )}

      {drug.warnings_ar && (
        <section className="card warn">
          <div className="card-head">
            <span className="ic">
              <AlertTriangle size={17} />
            </span>
            <h3>تحذيرات مهمة</h3>
          </div>
          <p>{drug.warnings_ar}</p>
        </section>
      )}

      <section className="card">
        <div className="card-head">
          <span className="ic">
            <Beaker size={17} />
          </span>
          <h3>معلومات إضافية</h3>
        </div>
        <div className="stack" style={{ gap: 12 }}>
          <div className="row" style={{ alignItems: "flex-start" }}>
            <Thermometer size={17} className="muted" style={{ marginTop: 4 }} />
            <div>
              <b style={{ fontSize: 13 }}>الحمل والرضاعة</b>
              <p>{drug.pregnancy_ar}</p>
            </div>
          </div>
          <div className="row" style={{ alignItems: "flex-start" }}>
            <Package size={17} className="muted" style={{ marginTop: 4 }} />
            <div>
              <b style={{ fontSize: 13 }}>التخزين</b>
              <p>{drug.storage_ar}</p>
            </div>
          </div>
          <div className="row" style={{ alignItems: "flex-start" }}>
            <Building2 size={17} className="muted" style={{ marginTop: 4 }} />
            <div>
              <b style={{ fontSize: 13 }}>الشركة المصنعة</b>
              <p>{drug.manufacturer}</p>
            </div>
          </div>
          <div className="row" style={{ alignItems: "flex-start" }}>
            <MapPin size={17} className="muted" style={{ marginTop: 4 }} />
            <div>
              <b style={{ fontSize: 13 }}>بلد المنشأ</b>
              <p>{drug.country}</p>
            </div>
          </div>
          <div className="row" style={{ alignItems: "flex-start" }}>
            <Tablet size={17} className="muted" style={{ marginTop: 4 }} />
            <div>
              <b style={{ fontSize: 13 }}>الاسم العلمي</b>
              <p style={{ direction: "ltr", textAlign: "start" }}>{drug.generic_name_en}</p>
            </div>
          </div>
        </div>
      </section>

      {alternatives.length > 0 && (
        <>
          <div className="section-title">
            <h2>بدائل بنفس المادة الفعالة</h2>
          </div>
          <div className="drug-list">
            {alternatives.map((alt) => (
              <DrugCard key={alt.slug} drug={alt} />
            ))}
          </div>
        </>
      )}

      <div className="disclaimer">
        <Stethoscope size={18} />
        <span>
          هذه المعلومات لأغراض التثقيف الصحي فقط ولا تُغني عن استشارة الطبيب أو الصيدلي. لا تبدأ أو توقف أي دواء
          دون استشارة مختص.
        </span>
      </div>
    </>
  );
}
