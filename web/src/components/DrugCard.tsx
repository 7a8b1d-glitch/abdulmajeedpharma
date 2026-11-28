import { Link } from "react-router-dom";
import { Heart, Pill } from "lucide-react";
import type { DrugSummary } from "../lib/types";
import { formatPrice } from "../lib/api";
import { useApp } from "../lib/app-context";

export function DrugCard({ drug }: { drug: DrugSummary }) {
  const { favoriteSlugs, toggleFavorite } = useApp();
  const isFav = favoriteSlugs.has(drug.slug);

  return (
    <article className="drug-card">
      <Link to={`/drug/${drug.slug}`} className="drug-thumb" aria-hidden="true" tabIndex={-1}>
        <Pill size={26} strokeWidth={1.8} />
      </Link>

      <div className="drug-body">
        <Link to={`/drug/${drug.slug}`}>
          <div className="drug-title">
            <b>{drug.brand_name_ar}</b>
            <small>{drug.brand_name_en}</small>
          </div>
          <div className="drug-generic">{drug.generic_name_ar}</div>
        </Link>

        <div className="drug-meta">
          <span className={drug.rx ? "tag rx" : "tag otc"}>{drug.rx ? "بوصفة طبية" : "بدون وصفة"}</span>
          <span className="tag">{drug.strength}</span>
          {drug.price_yer !== null && <span className="tag price">{formatPrice(drug.price_yer)}</span>}
        </div>
      </div>

      <button
        type="button"
        className={`fav-btn${isFav ? " on" : ""}`}
        aria-label={isFav ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}
        aria-pressed={isFav}
        onClick={() => void toggleFavorite(drug)}
      >
        <Heart size={17} fill={isFav ? "currentColor" : "none"} />
      </button>
    </article>
  );
}

export function DrugCardSkeleton() {
  return (
    <div className="drug-card" aria-hidden="true">
      <div className="drug-thumb skeleton" />
      <div className="drug-body stack" style={{ gap: 8 }}>
        <div className="skeleton" style={{ height: 14, width: "55%", borderRadius: 6 }} />
        <div className="skeleton" style={{ height: 11, width: "40%", borderRadius: 6 }} />
        <div className="skeleton" style={{ height: 20, width: "70%", borderRadius: 999 }} />
      </div>
    </div>
  );
}
