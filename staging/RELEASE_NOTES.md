## `galleryop v0.1.3` — ترقية الركائز الأربع لحزمة `opap`

### أبرز التحسينات في هذا الإصدار
- **نواة `opap-kit` الموحّدة:** توحيد منظومة **الملاحظات والبلاغات (`OpapFeedback`)** داخل التطبيق بواجهة عربية RTL شفافة بدون حساب أو تتبّع.
- **سجل أعطال محلي شفاف (خصوصية 100%):** التقاط أعطال Java/Kotlin + أعطال Native/JNI والـ ANR (عبر `ApplicationExitInfo` على Android 11+) مع تنقيح تلقائي لمسارات الملفات الشخصية وكلمات مرور الشبكة، مع إمكانية إرساله يدوياً بضغطة زر.
- **بروتوكول الربط البيني الآمن `opap-link`:** صلاحية `com.opap.permission.OPAP_LINK` (`signature`-level) لمزامنة الثيم واللغة بدون أي عبء على الإقلاع البارد + أفعال الربط المباشر بين تطبيقات `opap`.
- **تحديث ART Baseline Profiles لشاشات `opap`:** دمج مسارات `com.kaii.photos.opap.*` و`com.opap.kit.*` داخل `assets/dexopt/baseline.prof` مع `dexLayoutOptimization = true`.
- **فتح الفيديو مباشرة في `videoop`:** زر «فتح في videoop» ضمن عارض الفيديوهات عبر `opap-link` بدون نافذة اختيار النظام.
- **التحقق الشامل:** اجتياز اختبارات الإجهاد + التحقق البصري على محاكي Android 14 (عربي RTL) بـ **0 أعطال** + التحقق من التوافق.

### التحديث التفاضلي الذكي (`OPAPDLT1`)
- `arm64-v8a`: رقعة الدلتا أصغر بنسبة **74.6%** (تطابق بتّي 100% بعد إعادة البناء).
- `universal`: رقعة الدلتا أصغر بنسبة **87.0%** (تطابق بتّي 100% بعد إعادة البناء).

### بصمات التحقق `SHA-256`
```
053be3a1b8c4e7cd5011cc75959dda4fbd43d81d711654254266a7efa7474bce  galleryop-0.1.3-arm64-v8a.apk
f499663d5b7850b73e4e5bde3662746e33a652b26bfd00cb0acfe5a035bef3cb  galleryop-0.1.3-universal.apk
2c0f86d961eadd02f18b49f646d8007b301b56b171709de5975c5fe9a4e73812  galleryop-0.1.2_to_0.1.3-arm64-v8a.opap-patch
b07171da313f2d61501f73866d01e0996d4f63039f269430c9e90451c8150366  galleryop-0.1.2_to_0.1.3-universal.opap-patch
```
