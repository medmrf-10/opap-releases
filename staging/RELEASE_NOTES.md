## `markop v0.1.2` — ترقية الركائز الأربع لحزمة `opap`

### أبرز التحسينات في هذا الإصدار
- **نواة `opap-kit` الموحّدة:** توحيد منظومة **الملاحظات والبلاغات (`OpapFeedback`)** داخل التطبيق بواجهة عربية RTL شفافة بدون حساب أو تتبّع.
- **سجل أعطال محلي شفاف (خصوصية 100%):** التقاط أعطال Java/Kotlin + أعطال Native/JNI والـ ANR (عبر `ApplicationExitInfo` على Android 11+) مع تنقيح تلقائي لمسارات الملفات الشخصية وكلمات مرور الشبكة، مع إمكانية إرساله يدوياً بضغطة زر.
- **بروتوكول الربط البيني الآمن `opap-link`:** صلاحية `com.opap.permission.OPAP_LINK` (`signature`-level) لمزامنة الثيم واللغة بدون أي عبء على الإقلاع البارد + أفعال الربط المباشر بين تطبيقات `opap`.
- **ملفات ART Baseline Profiles + `dexLayoutOptimization`:** مُدمجة فعلياً (`assets/dexopt/baseline.prof` + `androidx.profileinstaller`) لتسريع إقلاع Compose وتمرير المجلدات.
- **تكامل `opap-link` الثنائي:** استقبال الاقتباسات المنسّقة مباشرة من `pdfop` + فتح ملفات PDF مباشرة في `pdfop` + اجتياز اختبار Android 10 (API 29).
- **التحقق الشامل:** اجتياز اختبارات الإجهاد + التحقق البصري على محاكي Android 14 (عربي RTL) بـ **0 أعطال** + التحقق من التوافق.

### التحديث التفاضلي الذكي (`OPAPDLT1`)
- `arm64-v8a`: رقعة الدلتا أصغر بنسبة **66.3%** (تطابق بتّي 100% بعد إعادة البناء).
- `universal`: رقعة الدلتا أصغر بنسبة **66.8%** (تطابق بتّي 100% بعد إعادة البناء).

### بصمات التحقق `SHA-256`
```
887c575b271e3f38b25c3ce4d1c9a38fe0ad10122b65f814e0eb9a32adcdae10  markop-0.1.2-arm64-v8a.apk
240d0e4c2079ef469a61ab69dd72e34e4ad42b4cd5d08afeabf5d7af596eac08  markop-0.1.2-universal.apk
46d80d9dd6ec65db2fdcddb9a59d7744635394a385b6d755652b9225228babb4  markop-0.1.1_to_0.1.2-arm64-v8a.opap-patch
e4628cc75cf398829f6d9f5f18aa0162ec34c34400b2a37b520b84a7791a6c65  markop-0.1.1_to_0.1.2-universal.opap-patch
```
