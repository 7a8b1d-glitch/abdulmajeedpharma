export interface DrugClass {
  code: string;
  name_ar: string;
  name_en: string;
  icon: string;
  drug_count: number;
}

export interface DrugSummary {
  slug: string;
  brand_name_ar: string;
  brand_name_en: string;
  generic_name_ar: string;
  generic_name_en: string;
  class_code: string;
  class_name_ar: string;
  manufacturer: string;
  country: string;
  form: string;
  strength: string;
  pack_size: string;
  price_yer: number | null;
  rx: boolean;
  short_ar: string;
  tags: string[];
}

export interface DrugDetail extends DrugSummary {
  indications_ar: string[];
  contraindications_ar: string[];
  side_effects_ar: string[];
  dosage_ar: { group: string; text: string }[];
  warnings_ar: string;
  pregnancy_ar: string;
  storage_ar: string;
}

export interface SearchResult {
  total: number;
  page: number;
  page_size: number;
  items: DrugSummary[];
}

export interface Stats {
  drugs: number;
  classes: number;
  rx_drugs: number;
  manufacturers: number;
  disclaimer: string;
}

export interface AdminDashboard extends Stats {
  favorites: number;
  price_min: number | null;
  price_max: number | null;
  price_avg: number | null;
  per_class: { name: string; count: number }[];
}

export interface SearchQuery {
  q?: string;
  class?: string;
  rx?: string;
  page?: number;
  pageSize?: number;
  sort?: "name" | "price_asc" | "price_desc";
}
