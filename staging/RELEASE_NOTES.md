## `musicop v0.6.5` — ترقية الركائز الأربع لحزمة `opap`

### أبرز التحسينات في هذا الإصدار
- **نواة `opap-kit` الموحّدة:** توحيد منظومة **الملاحظات والبلاغات (`OpapFeedback`)** داخل التطبيق بواجهة عربية RTL شفافة بدون حساب أو تتبّع.
- **سجل أعطال محلي شفاف (خصوصية 100%):** التقاط أعطال Java/Kotlin + أعطال Native/JNI والـ ANR (عبر `ApplicationExitInfo` على Android 11+) مع تنقيح تلقائي لمسارات الملفات الشخصية وكلمات مرور الشبكة، مع إمكانية إرساله يدوياً بضغطة زر.
- **بروتوكول الربط البيني الآمن `opap-link`:** صلاحية `com.opap.permission.OPAP_LINK` (`signature`-level) لمزامنة الثيم واللغة بدون أي عبء على الإقلاع البارد + أفعال الربط المباشر بين تطبيقات `opap`.
- **ملفات ART Baseline Profiles + `dexLayoutOptimization`:** مُدمجة فعلياً (`assets/dexopt/baseline.prof` + `androidx.profileinstaller`) لتسريع الإقلاع البارد وتمرير المجلدات + اجتياز اختبار Android 10 (API 29).
- **التحقق الشامل:** اجتياز اختبارات الإجهاد + التحقق البصري على محاكي Android 14 (عربي RTL) بـ **0 أعطال** + التحقق من التوافق.

### التحديث التفاضلي الذكي (`OPAPDLT1`)
- `arm64-v8a`: رقعة الدلتا أصغر بنسبة **63.2%** (تطابق بتّي 100% بعد إعادة البناء).
- `universal`: رقعة الدلتا أصغر بنسبة **75.6%** (تطابق بتّي 100% بعد إعادة البناء).

### بصمات التحقق `SHA-256`
```
ba1620d1efeda31fb731cfb3593bbcf5b09b076eb605c8fd8aae84079fc9d17f  musicop-0.6.5-fdroid-arm64-v8a.apk
5fe4d5d94e71580e8e54176e61531de5f3ddcbfab1e1c85ac882f546a9ac17c4  musicop-0.6.5-fdroid-universal.apk
567aaa4cfd13116337b7021924261a992de451ffdf6531bd0dbfbeedaf309d4b  musicop-0.6.4_to_0.6.5-arm64-v8a.opap-patch
29172039d7e336efeadcb9ffdd652b27b112444b7414549799e71a6f1305ee01  musicop-0.6.4_to_0.6.5-universal.opap-patch
```
