import { Link } from "react-router-dom";
import { HeartOff, Search } from "lucide-react";
import { useApp } from "../lib/app-context";
import { DrugCard } from "../components/DrugCard";

export function Favorites() {
  const { favorites, favoritesLoading } = useApp();

  return (
    <>
      <div className="section-title" style={{ marginTop: 2 }}>
        <h2>المفضلة</h2>
        <span className="small muted">{favorites.length > 0 ? `${favorites.length} دواء` : ""}</span>
      </div>

      {favoritesLoading ? (
        <div className="drug-list">
          <div className="skeleton" style={{ height: 90 }} />
          <div className="skeleton" style={{ height: 90 }} />
        </div>
      ) : favorites.length === 0 ? (
        <div className="empty">
          <span className="empty-icon">
            <HeartOff size={26} />
          </span>
          <b>لا توجد أدوية في المفضلة</b>
          <p>اضغط على أيقونة القلب في أي دواء لتحفظه هنا، ويمكنك العودة إليه بسرعة لاحقاً.</p>
          <Link to="/search" className="btn btn-primary mt-4" style={{ display: "inline-flex" }}>
            <Search size={16} />
            ابحث عن دواء
          </Link>
        </div>
      ) : (
        <div className="drug-list">
          {favorites.map((drug) => (
            <DrugCard key={drug.slug} drug={drug} />
          ))}
        </div>
      )}
    </>
  );
}
