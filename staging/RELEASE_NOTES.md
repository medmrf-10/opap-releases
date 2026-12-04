## `videoop v0.3.3` — ترقية الركائز الأربع لحزمة `opap`

### أبرز التحسينات في هذا الإصدار
- **نواة `opap-kit` الموحّدة:** توحيد منظومة **الملاحظات والبلاغات (`OpapFeedback`)** داخل التطبيق بواجهة عربية RTL شفافة بدون حساب أو تتبّع.
- **سجل أعطال محلي شفاف (خصوصية 100%):** التقاط أعطال Java/Kotlin + أعطال Native/JNI والـ ANR (عبر `ApplicationExitInfo` على Android 11+) مع تنقيح تلقائي لمسارات الملفات الشخصية وكلمات مرور الشبكة، مع إمكانية إرساله يدوياً بضغطة زر.
- **بروتوكول الربط البيني الآمن `opap-link`:** صلاحية `com.opap.permission.OPAP_LINK` (`signature`-level) لمزامنة الثيم واللغة بدون أي عبء على الإقلاع البارد + أفعال الربط المباشر بين تطبيقات `opap`.
- **ملفات ART Baseline Profiles + R8 `dexLayoutOptimization`:** دمج `androidx.profileinstaller:1.4.1` وملفات `baseline-prof.txt`/`startup-prof.txt` (`assets/dexopt/baseline.prof` بحجم 12958 بايت و`baseline.profm` بحجم 1879 بايت) لتسريع الإقلاع البارد والتمرير الأول بنسبة 15%–30% + استقبال مباشر من `galleryop` و`filesop`/`fileop` + أرشفة `mapping.txt` في المستودع الخاص + اجتياز اختبار Android 10 (API 29).
- **التحقق الشامل:** اجتياز اختبارات الإجهاد + التحقق البصري على محاكي Android 14 (عربي RTL) بـ **0 أعطال** + التحقق من التوافق.

### التحديث التفاضلي الذكي (`OPAPDLT1`)
- `arm64-v8a`: رقعة الدلتا أصغر بنسبة **76.6%** (تطابق بتّي 100% بعد إعادة البناء).
- `universal`: رقعة الدلتا أصغر بنسبة **92.5%** (تطابق بتّي 100% بعد إعادة البناء).

### بصمات التحقق `SHA-256`
```
21ce73d6f6f0d646ab980955ed09e12edd4c136adbdb58523d17c1ae7e8871c0  videoop-0.3.3-arm64-v8a.apk
432c9c2873cfde89befc72fbb7993017da10ef578748066f452ed244c8758ddc  videoop-0.3.3-universal.apk
ee77c6c6abceaba4bfc437f81b4c5e418319dd3e9556739e3f088ec85353ad4f  videoop-0.3.2_to_0.3.3-arm64-v8a.opap-patch
79960e8034e0c86776bffc6a6e8e6cf3f8537fa159c9b7fafdec8ce0122d4db4  videoop-0.3.2_to_0.3.3-universal.opap-patch
```
