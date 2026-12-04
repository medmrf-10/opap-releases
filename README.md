# opap-releases

المستودع العام لإصدارات منظومة **`opap`** السيادية لأندرويد (بوابة ويب 23 KB بلا CDN + فهرس مضغوط `docs/v2/catalog.json` + نشر مباشر عبر GitHub Releases بدون إيداع أي ملفات ثنائية في Git).

## التطبيقات الـ 14 + المتجر الهجين
1. **`storeop`** (`com.opap.storeop`) — المتجر الأصلي الخفيف (~1 MB Views، صفر `.so`) بتحديث الكل ومرساة `OpapLinkHub`.
2. **`musicop`** (`com.opap.musicop`) — مشغّل الصوتيات والدروس ومِحراب الحفظ.
3. **`videoop`** (`com.opap.videoop`) — مشغّل الفيديو ووضع المحاضرة OLED.
4. **`galleryop`** (`com.opap.gallery`) — معرض الصور Ultra HDR والخزنة السيادية.
5. **`pdfop`** (`com.opap.pdfop`) — قارئ PDF للكتب العربية والمخطوطات.
6. **`markop`** (`com.opap.markop`) — تدوين Markdown والالتقاط السريع وبطاقات SM-2.
7. **`fileop`** (`com.opap.fileop`) — مدير الملفات وبحث FTS5 وبوابة Wi-Fi Drop.
8. **`agentop`** (`com.opap.agentop`) — الوكيل المحلي السيادي مع Alpine PRoot.
9. **`cutop`** (`com.opap.cutop`) — مونتاج الفيديو 4K60 HDR والقص صفري الفقد.
10. **`dailyop`** (`com.opap.dailyop`) — خزنة اليوميات المشفّرة بـ AES-256-GCM.
11. **`translatop`** (`com.opap.translatop`) — المترجم الأوفلاين وورقة الترجمة الشفافة.
12. **`alarmop`** (`com.opap.alarmop`) — الساعة والمنبّه بدرع الفجر ووضع السرير 1Hz.
13. **`systemop`** (`com.opap.systemop`) — أدوات النظام وترويض Athena وعتاد Find X8 Pro.
14. **`cleanop`** (`com.opap.cleanop`) — منظّف حزم النظام بدرع ColorOS المضاد للـ Bootloop.
15. **`calendarop`** (`com.opap.calendarop`) — التقويم الميلادي وأم القرى الهجري الأصيل.

## سياسة النشر الخالية من Git (Git-Free Releases)
- تُرفع جميع حزم `*.apk` ورقع `*.opap-patch` مباشرة عبر `gh release create` بدون مجلد `staging/` داخل Git.
- يقتصر هذا المستودع على ملفات البوابة (`docs/`) وفهارس `docs/v2/catalog.json` و`docs/latest.json` المحمية بفحص SHA-256 الإلزامي (Fail-Closed).
