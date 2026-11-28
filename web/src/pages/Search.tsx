import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, SearchX, SlidersHorizontal } from "lucide-react";
import { api } from "../lib/api";
import type { DrugClass, SearchResult } from "../lib/types";
import { DrugCard, DrugCardSkeleton } from "../components/DrugCard";
import { SearchField } from "../components/SearchField";

const PAGE_SIZE = 8;

export function Search() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const cls = params.get("class") ?? "";
  const rx = params.get("rx") ?? "";
  const sort = (params.get("sort") ?? "name") as "name" | "price_asc" | "price_desc";
  const page = Math.max(1, Number(params.get("page") ?? 1) || 1);

  const [text, setText] = useState(q);
  const [classes, setClasses] = useState<DrugClass[]>([]);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const debounce = useRef<number | undefined>(undefined);

  useEffect(() => setText(q), [q]);

  useEffect(() => {
    api.classes().then(setClasses).catch(() => undefined);
  }, []);

  const update = useCallback(
    (patch: Record<string, string>) => {
      const next = new URLSearchParams(params);
      for (const [key, value] of Object.entries(patch)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      if (!("page" in patch)) next.delete("page");
      setParams(next, { replace: true });
    },
    [params, setParams]
  );

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(false);
    api
      .drugs({ q: q || undefined, class: cls || undefined, rx: rx || undefined, sort, page, pageSize: PAGE_SIZE })
      .then((data) => alive && setResult(data))
      .catch(() => alive && setError(true))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [q, cls, rx, sort, page]);

  function onTypeChange(value: string) {
    setText(value);
    window.clearTimeout(debounce.current);
    debounce.current = window.setTimeout(() => update({ q: value.trim() }), 350);
  }

  const activeClass = useMemo(() => classes.find((c) => c.code === cls), [classes, cls]);
  const totalPages = result ? Math.max(1, Math.ceil(result.total / PAGE_SIZE)) : 1;

  return (
    <>
      <SearchField value={text} onChange={onTypeChange} placeholder="ابحث عن دواء…" autoFocus={!q} />

      <div className="chip-row mt-4" aria-label="تصفية حسب التصنيف">
        <button type="button" className={`chip${!cls ? " active" : ""}`} onClick={() => update({ class: "" })}>
          الكل
        </button>
        {classes.map((c) => (
          <button
            key={c.code}
            type="button"
            className={`chip${cls === c.code ? " active" : ""}`}
            onClick={() => update({ class: cls === c.code ? "" : c.code })}
          >
            {c.name_ar}
          </button>
        ))}
      </div>

      <div className="row wrap between mt-2" style={{ gap: 8 }}>
        <div className="row wrap" style={{ gap: 6 }}>
          <button
            type="button"
            className={`chip${rx === "false" ? " active" : ""}`}
            onClick={() => update({ rx: rx === "false" ? "" : "false" })}
          >
            بدون وصفة
          </button>
          <button
            type="button"
            className={`chip${rx === "true" ? " active" : ""}`}
            onClick={() => update({ rx: rx === "true" ? "" : "true" })}
          >
            بوصفة طبية
          </button>
        </div>

        <label className="row" style={{ gap: 6, fontSize: 12.5, color: "var(--text-muted)" }}>
          <SlidersHorizontal size={15} />
          <select
            className="input"
            style={{ width: "auto", padding: "7px 10px", fontSize: 12.5, borderRadius: 999 }}
            value={sort}
            onChange={(e) => update({ sort: e.target.value })}
            aria-label="ترتيب النتائج"
          >
            <option value="name">الاسم</option>
            <option value="price_asc">السعر: الأقل أولاً</option>
            <option value="price_desc">السعر: الأعلى أولاً</option>
          </select>
        </label>
      </div>

      <div className="count-note mt-4">
        {loading && "جارٍ البحث…"}
        {!loading && !error && result && (
          <>
            {result.total} نتيجة
            {activeClass ? ` في «${activeClass.name_ar}»` : ""}
            {q ? ` لـ «${q}»` : ""}
          </>
        )}
      </div>

      {error && <div className="alert error">تعذر تحميل النتائج — تحقق من الاتصال بالخادم.</div>}

      {loading ? (
        <div className="drug-list">
          {Array.from({ length: 4 }).map((_, i) => (
            <DrugCardSkeleton key={i} />
          ))}
        </div>
      ) : result && result.items.length > 0 ? (
        <>
          <div className="drug-list">
            {result.items.map((drug) => (
              <DrugCard key={drug.slug} drug={drug} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="pager">
              <button
                type="button"
                className="icon-btn"
                disabled={page <= 1}
                aria-label="الصفحة السابقة"
                style={{ opacity: page <= 1 ? 0.4 : 1 }}
                onClick={() => update({ page: String(page - 1) })}
              >
                <ChevronRight size={18} />
              </button>
              <b>
                {page} / {totalPages}
              </b>
              <button
                type="button"
                className="icon-btn"
                disabled={page >= totalPages}
                aria-label="الصفحة التالية"
                style={{ opacity: page >= totalPages ? 0.4 : 1 }}
                onClick={() => update({ page: String(page + 1) })}
              >
                <ChevronLeft size={18} />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="empty">
          <span className="empty-icon">
            <SearchX size={26} />
          </span>
          <b>لا توجد نتائج مطابقة</b>
          <p>جرّب كتابة جزء من اسم الدواء أو المادة الفعالة، أو غيّر التصفية.</p>
        </div>
      )}
    </>
  );
}
