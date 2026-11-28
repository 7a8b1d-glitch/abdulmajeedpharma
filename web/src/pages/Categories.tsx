import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { api } from "../lib/api";
import type { DrugClass } from "../lib/types";
import { classIcon } from "../lib/icons";

export function Categories() {
  const [classes, setClasses] = useState<DrugClass[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    api
      .classes()
      .then(setClasses)
      .catch(() => setError(true));
  }, []);

  return (
    <>
      <div className="section-title" style={{ marginTop: 2 }}>
        <h2>التصنيفات الدوائية</h2>
        <span className="small muted">{classes ? `${classes.length} تصنيفاً` : ""}</span>
      </div>

      {error && <div className="alert error">تعذر تحميل التصنيفات.</div>}

      <div className="list-card">
        {classes === null && !error
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="list-row" aria-hidden="true">
                <div className="ic skeleton" />
                <div className="tx stack" style={{ gap: 6 }}>
                  <div className="skeleton" style={{ height: 13, width: 140, borderRadius: 6 }} />
                  <div className="skeleton" style={{ height: 10, width: 70, borderRadius: 6 }} />
                </div>
              </div>
            ))
          : classes?.map((cls) => {
              const Icon = classIcon(cls.icon);
              return (
                <Link key={cls.code} to={`/search?class=${cls.code}`} className="list-row">
                  <span className="ic" style={{ background: "var(--blue-soft)", color: "var(--blue)" }}>
                    <Icon size={19} />
                  </span>
                  <span className="tx">
                    <b>{cls.name_ar}</b>
                    <span>{cls.name_en}</span>
                  </span>
                  <span className="tag">{cls.drug_count} دواء</span>
                  <ChevronLeft size={18} className="muted" />
                </Link>
              );
            })}
      </div>
    </>
  );
}
