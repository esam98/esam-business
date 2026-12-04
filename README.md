# ESAM BUSINESS — النسخة التجريبية الأولى

## تشغيل المشروع
- فك ضغط الملف.
- افتح `index.html` في المتصفح للتجربة الأولية.
- للحصول على تجربة PWA وService Worker استخدم استضافة محلية أو ارفع الملفات على Firebase Hosting.

## الموجود حالياً
- واجهة عربية RTL ومتجاوبة للموبايل والكمبيوتر.
- تنقل بين أقسام النظام.
- إضافة وحذف وبحث المنتجات في المخزون.
- حفظ بيانات المخزون محلياً في المتصفح عبر localStorage.
- حاسبة تصنيع العطور (زيت/كحول/تكلفة).
- إعداد أولي للتثبيت كتطبيق PWA.

## تنبيه مهم
هذه نسخة واجهة وتجربة أولية وليست نظاماً جاهزاً للاستخدام التجاري. البيانات محفوظة على نفس المتصفح والجهاز فقط، ولا يوجد حالياً تسجيل دخول أو مزامنة سحابية أو نسخ احتياطي. لا تضع بيانات حقيقية أو حساسة فيها.

## المرحلة التالية
ربط Firebase Authentication وCloud Firestore، وإضافة صلاحيات المالك وقواعد أمان، ثم بناء المبيعات والمصروفات والطلبات والعملاء والتقارير.


## ربط Firebase (نسخة ESAM BUSINESS السحابية)

- المشروع المستخدم: `esam-business`.
- تسجيل الدخول عبر Firebase Authentication (Email/Password). لا يوجد إنشاء حساب من داخل الموقع؛ أنشئ حساب المدير من Firebase Console.
- يتم التحقق من UID الخاص بالمدير داخل التطبيق، كما يجب أن تطابقه قواعد Firestore المنشورة.
- مجموعة المخزون: `products` في Cloud Firestore.
- شغّل الموقع عبر HTTP/HTTPS وليس بفتح `index.html` مباشرة بصيغة `file://`؛ تسجيل الدخول يحتاج نطاقاً مسموحاً في Firebase Authentication.
- أضف نطاق الاستضافة في Authentication → Settings → Authorized domains.
- لا تجعل قواعد Firestore عامة.

### النشر على Firebase Hosting

يتطلب النشر تثبيت Firebase CLI ثم تنفيذ الأوامر من مجلد المشروع:

```bash
npm install -g firebase-tools
firebase login
firebase init hosting
# اختر المشروع esam-business، واجعل public directory هو المجلد الحالي (.)
# لا تستبدل index.html إذا سألك CLI
firebase deploy --only hosting
```

أضف ملف `firebase.json` بإعدادات Hosting المناسبة أو اقبل إعدادات CLI.
