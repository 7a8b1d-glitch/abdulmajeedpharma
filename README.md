# Abdulmajeedpharma (APH)

منصة صيدلانية عربية — **دليل أدوية** للسوق اليمني مع الجرعات والتحذيرات والبدائل،
بنيّة حديثة تعمل على الويب والهاتف (PWA) مع واجهة برمجية (API) وقاعدة بيانات ولوحة إدارة.

**المالك:** د. عبدالمجيد عبدالله المخاهدي · **الاختصار:** APH

| | |
|---|---|
| 🌐 **التطبيق** | واجهة عربية RTL كاملة — بحث، تصنيفات، صفحة دواء، مفضلة، مساعد دوائي، إعدادات، وضع ليلي |
| ⚙️ **الباك اند** | FastAPI + SQLAlchemy 2 (SQLite للتطوير، PostgreSQL للإنتاج) |
| 🛠️ **لوحة الإدارة** | تسجيل دخول JWT، مؤشرات، إدارة الأسعار |
| 📱 **PWA** | قابل للتثبيت من المتصفح كتطبيق مستقل |
| 🤖 **APK أندرويد** | `APH-1.0.0.apk` — 1.5 ميغابايت، **يعمل دون إنترنت**، صفر أذونات |
| 🧪 **الاختبارات** | 14 اختبار API ناجح + فحص TypeScript صارم |

---

## التشغيل السريع

```bash
npm run serve        # يهيّئ البيئة ويبني الواجهة (إن لزم) ويشغّل كل شيء على المنفذ 8000
```

أو يدوياً:

```bash
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
.venv/bin/uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000
```

افتح `http://localhost:8000` — الواجهة المبنية مضمّنة في `backend/webapp/`،
ويُهيّأ الكتالوج تلقائياً عند أول تشغيل.

### تطبيق أندرويد (APK)

ملف جاهز للتثبيت: **`android/build/APH-1.0.0.apk`** (موقّع v1+v2+v3).
متاح أيضاً للتنزيل من الموقع: `/download/APH-1.0.0.apk` (ومن شاشة «الإعدادات» داخل التطبيق الويب).

```bash
npm run apk                      # يبني الحزمة كاملة (كتالوج → ويب → aapt2/d8/apksigner)
python3 scripts/publish_apk.py   # ينشر الملف مع الواجهة والخادم
```

| | |
|---|---|
| الحزمة | `ye.aph.app` · الإصدار 1.0.0 |
| التوافق | أندرويد 6.0+ (API 23) حتى 14 (API 34) |
| الحجم | ‎≈ 1.5 ميغابايت |
| الأذونات | لا شيء — لا يطلب إنترنت إطلاقاً |
| البيانات | الكتالوج مضمّن داخل التطبيق (عمل كامل دون اتصال) |

يعمل التطبيق كغلاف أصلي (WebView) حول نفس واجهة APH، مع توجيه HashRouter
وحزمة سكربت كلاسيكي تتوافق مع `file://`. تفاصيل البناء والتوقيع:
[docs/ANDROID_BUILD.md](docs/ANDROID_BUILD.md).

### تطوير الواجهة

```bash
cd web
npm install
npm run dev        # Vite على 5173 مع بروكسي /api إلى 8000
npm run build      # بناء إلى backend/webapp
npm run typecheck
```

### الاختبارات

```bash
cd backend && ../.venv/bin/python -m pytest -q     # 14 اختباراً
cd web && npm run typecheck
```

### Docker

```bash
docker compose -f infrastructure/docker-compose.yml up --build
```

---

## هيكل المشروع

```
abdulmajeedpharma/
├── web/                  # تطبيق الويب (React 18 + Vite + TS، RTL، PWA)
│   ├── src/pages/        # الرئيسية، البحث، التصنيفات، الدواء، المفضلة، المساعد، الإعدادات، الإدارة
│   ├── src/components/   # Layout، BottomNav، DrugCard، SearchField، Toast
│   ├── src/lib/          # API client، الأنواع، الحالة العامة (مفضلة + سمة)
│   └── public/           # الأيقونات، manifest، service worker
├── backend/              # FastAPI
│   ├── app/api/routes/   # catalog + admin
│   ├── app/models/       # SQLAlchemy: drugs, drug_classes, sections, dosage, favorites
│   ├── app/services/     # منطق الكتالوج والبحث والتعبئة
│   ├── tests/            # اختبارات API
│   └── webapp/           # الواجهة المبنية (تُخدم من نفس الخادم)
├── android/              # غلاف أندرويد أصلي + build_apk.py (بدون Gradle)
│   ├── app/src/main/     # AndroidManifest، MainActivity.java، الأيقونات
│   └── build/APH-1.0.0.apk
├── data/drugs_seed.json  # بيانات تجريبية: 15 دواءً، 10 تصنيفات (عربي/إنجليزي)
├── database/             # مخطط PostgreSQL + RLS
├── infrastructure/       # Dockerfile + docker-compose
└── docs/                 # المعمارية، الأمان، المخطط، خارطة الطريق
```

## واجهة الـ API

| Method | المسار | الوصف |
|--------|--------|-------|
| GET | `/api/v1/classes` | تصنيفات الأدوية مع عدد الأدوية |
| GET | `/api/v1/drugs?q=&class=&rx=&sort=&page=&pageSize=` | بحث وتصفية وترتيب |
| GET | `/api/v1/drugs/{slug}` | تفاصيل دواء كاملة |
| GET | `/api/v1/alternatives?slug=` | بدائل بنفس المادة الفعالة |
| GET/POST | `/api/v1/favorites` | مفضلة الجهاز (toggle) |
| GET | `/api/v1/stats` | إحصاءات الكتالوج |
| POST | `/api/v1/admin/login` | دخول المسؤول (JWT) |
| GET | `/api/v1/admin/dashboard` | مؤشرات الإدارة |
| PATCH | `/api/v1/admin/drugs/{slug}` | تعديل السعر/الملاحظات |

توثيق تفاعلي: `http://localhost:8000/docs`

**حساب لوحة الإدارة التجريبي:** `admin` / `aph-admin-demo` (الإعدادات في `backend/app/core/security.py` — غيّرها في الإنتاج).

---

## البيانات

- `data/drugs_seed.json` هو المصدر الوحيد للبيانات التجريبية، ويُحمّل تلقائياً عند التشغيل (idempotent).
- كل المعلومات مأخوذة من النشرات الدوائية الشائعة **لأغراض العرض والتطوير فقط** — راجع `docs/DATA_DISCLAIMER.md`.
- إعادة التعبئة: `.venv/bin/python -m scripts.seed --reset` من داخل `backend/`.

## الأمان

- مفاتيح الخدمات (Supabase service-role، Redis، AI) تبقى في الخادم فقط ولا تُرسل للمتصفح.
- لا كلمات مرور مخزّنة نصياً: المقارنة بـ PBKDF2 + `hmac.compare_digest`.
- JWT قصير العمر + فحص الدور `administrator` لكل مسارات الإدارة.
- `.env` مستثنى من Git؛ `.env.example` يحوي أمثلة فقط.
- التفاصيل: `docs/SECURITY.md` و`database/security/`.

## الترخيص

انظر `LICENSE`.
