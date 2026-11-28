# بناء تطبيق أندرويد (APK)

التطبيق الأصلي هو **غلاف WebView** رقيق حول واجهة APH الكاملة، مع بيانات
الكتالوج مضمّنة داخل الحزمة — لذلك يعمل **دون إنترنت بالكامل**.

| | |
|---|---|
| Package | `ye.aph.app` |
| الإصدار | 1.0.0 (versionCode 1) |
| minSdk / targetSdk | 23 (أندرويد 6) / 34 (أندرويد 14) |
| الحجم | ‎≈ 1.5 ميغابايت |
| الأذونات | **لا شيء** (لا إنترنت، لا موقع، لا كاميرا) |
| التوقيع | v1 + v2 + v3 بشهادة `CN=Abdulmajeedpharma` |

## البناء بأمر واحد

```bash
npm run apk          # 1) تصدير الكتالوج  2) بناء حزمة أندرويد  3) aapt2→javac→d8→zipalign→apksigner
python3 scripts/publish_apk.py   # نسخ الملف إلى web/public/download و backend/webapp/download
```

المخرجات: `android/build/APH-1.0.0.apk`.

## كيف يعمل البناء بدون Gradle

`android/build_apk.py` ينفّذ الخطوات يدوياً:

1. `aapt2 compile` لكل الموارد → `res.zip`
2. `aapt2 link` مع `AndroidManifest.xml` + `assets/www` → APK غير موقّع + `R.java`
3. `javac` لـ `MainActivity.java` + `R.java` مقابل `android.jar` (API 34)
4. `d8` → `classes.dex`
5. إضافة `classes.dex` ثم `zipalign -p 4`
6. `apksigner sign` (v1+v2+v3) ثم `verify`

## الأدوات

تُقرأ من متغيّرات البيئة، وإلا من `android/tools/` المحلي:

| المتغيّر | الافتراضي |
|---|---|
| `BUILD_TOOLS_DIR` | `android/tools/build-tools` (aapt2, zipalign, apksigner, lib/d8.jar) |
| `ANDROID_JAR` | `android/tools/platforms/*/android.jar` |
| `JAVA_HOME` | `android/tools/jdk` (JDK 17 مع javac) |
| `APH_KEYSTORE` | `android/keystore/aph-release.jks` |
| `APH_KS_PASS` / `APH_KEY_ALIAS` | `aph-demo-pass` / `aph` |

> على جهاز فيه Android SDK استخدم:
> `BUILD_TOOLS_DIR=$ANDROID_HOME/build-tools/34.0.0 ANDROID_JAR=$ANDROID_HOME/platforms/android-34/android.jar JAVA_HOME=/path/to/jdk17 npm run apk`

## لماذا حزمة ويب منفصلة؟

`web/dist-android` تُبنى بـ `vite build --mode android` وتختلف عن نسخة الويب:

| | الويب | أندرويد |
|---|---|---|
| المسارات | `/assets/...` مطلقة | `./assets/...` نسبية |
| التوجيه | History API | HashRouter (`#/drug/...`) |
| الحزمة | ES module | سكربت كلاسيكي IIFE (WebView يرفض modules على `file://`) |
| البيانات | API من الخادم | `catalog.json` مضمّن |
| Service worker | نعم (PWA) | لا (التطبيق أصلاً مثبّت) |

## التثبيت على الهاتف

1. انقل `APH-1.0.0.apk` إلى الهاتف (أو نزّله من صفحة الإعدادات في الموقع).
2. افتح الملف واسمح بـ «تثبيت من هذا المصدر» عند الطلب.
3. يظهر التطبيق باسم **APH — دليل الأدوية**.

## تحديث الإصدار

عدّل `VERSION_NAME` و`VERSION_CODE` في `android/build_apk.py`، وأعد البناء.
**احتفظ بنفس ملف الـ keystore** وإلا رفض أندرويد التثبيت فوق النسخة القديمة.

⚠️ شهادة التوقيع الحالية مخصصة للتجربة. قبل النشر على Google Play أنشئ
keystore خاصاً واحفظه في مكان آمن خارج المستودع.

## الاختبارات المنفّذة

- `apksigner verify` → v1/v2/v3 = true
- `zipalign -c -p 4` → Verification succesful
- `aapt dump badging` → package/label/sdk صحيحة، صفر أذونات
- تشغيل محتوى `assets/www` من داخل الـ APK فعلياً في DOM headless:
  الرئيسية، تفاصيل دواء، بحث، تصنيفات، مفضلة، مساعد، إعدادات، إدارة —
  كلها تعمل مع **صفر استدعاءات شبكة وصفر أخطاء JS**
