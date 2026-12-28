# رِواق

تطبيق أندرويد بيجمع قنوات يوتيوب في **غرف** (فئات) متشابهة. كل غرفة فيها قنواتها، وكل قناة ليها صفحة بصورة القناة وغلافها وشرح عنها، وزرار يفتحها في يوتيوب.

- **الاسم:** رِواق (تصغير «غرفة»)
- **الجهاز:** أندرويد 7.0 (API 24) وأحدث — كل الأجهزة ما عدا iPhone
- **أوفلاين:** الصور والبيانات والخطوط جوه الـAPK، مفيش أي إنترنت مطلوب غير لما تفتح قناة في يوتيوب

## الشكل

الرئيسية → الغرف → قنوات الغرفة → صفحة القناة (صورة + غلاف + شرح) → فتح القناة في يوتيوب.

## الهيكل

```
app/
  index.html            هيكل التطبيق
  core/                 theme.css (الألوان والخطوط) · app.css (التنسيق) · app.js (الراوتر والأقسام) · store.js (البيانات) · icons.js (أيقونات SVG)
  modules/              home.js · channels.js (الغرف والقنوات) · settings.js   ← كل قسم موديول مستقل
  data/
    app.json            اسم التطبيق، الوصف، رقم الإصدار
    rooms.json          الغرف (الفئات): الاسم، الوصف، اللون، الأيقونة
    channels.json       القنوات: الاسم، اللينك، الصورة، الغلاف، الشرح، الغرف
  assets/img/           صور وأغلفة القنوات (محلية)
  assets/fonts/         الخطوط
android/                مشروع أندرويد بسيط (WebView) — MainActivity + Manifest + الأيقونة
tools/
  build_data.py         يحوّل data/*.json إلى bundle.js (عشان التطبيق يقرأ الداتا أوفلاين)
  fetch_channels.py     يجيب بيانات قناة من يوتيوب (اسم، صورة، غلاف، وصف، عدد المشتركين) وينزّل الصور
build.sh                يبني ghureifa-<version>.apk
.github/workflows/      يبني الـAPK وينشره في Releases مع كل push على main
```

## تعديل الداتا (ده اللي بيخلي التطبيق يتحدث)

الريبو هو مصدر الحقيقة. أي تعديل في `app/data/*.json` (أو إضافة صور في `app/assets/img/`) وpush على `main` → GitHub Actions يبني APK جديد وينشره في **Releases** تلقائيًا.

### إضافة قناة

1. ضيف القناة في `app/data/channels.json`:

```json
{
  "id": "UCxxxxxxxxxxxxxxxxxxxxxx",
  "name": "اسم القناة",
  "handle": "@handle",
  "url": "https://www.youtube.com/@handle",
  "avatar": "assets/img/UCxxxx-avatar.jpg",
  "banner": "assets/img/UCxxxx-banner.jpg",
  "subs": "1.2 مليون",
  "videos": "340",
  "summary": "شرح قصير بالعربي عن القناة بتتكلم عن إيه",
  "description": "وصف القناة الأصلي من يوتيوب",
  "tags": ["علوم", "تجارب"],
  "rooms": ["science"]
}
```

2. أو استخدم السكربت (بينزّل الصورة والغلاف تلقائيًا):

```bash
echo '[{"q":"@handle","rooms":["science"]}]' > /tmp/in.json
python3 tools/fetch_channels.py /tmp/in.json app/data/channels.json
```

### إضافة غرفة

عدّل `app/data/rooms.json`:

```json
{"id":"science","name":"علوم ومعرفة","description":"...","hue":"#3F6B5E","icon":"sparkle","order":10}
```

الأيقونات المتاحة في `app/core/icons.js` (sparkle, layers, book, palette, users, tag, play...).

### تغيير رقم الإصدار

`app/data/app.json` → `version`. الـRelease الجديد بياخد الاسم ده.

## إضافة قسم جديد (ميزة جديدة)

التطبيق مبني موديولات. أي ميزة جديدة = ملف في `app/modules/` بيسجّل نفسه:

```js
App.registerSection({
  id: 'notes', title: 'ملاحظات', tabTitle: 'ملاحظات', icon: 'book', tab: true, tabPath: '/notes',
  routes: [{ path: '/notes', render: () => `<h1 class="title">ملاحظات</h1>` }]
});
```

ضيف الملف في `app/index.html` (سكربت جديد) وخلاص — الراوتر وشريط التنقل بيلتقطوه تلقائيًا.

## البناء محليًا

```bash
./build.sh                       # يستخدم ANDROID_HOME أو /workspace/tc
# الناتج: build/ghureifa-<version>.apk
```

## ملاحظات

- `keystore.jks` مش في الريبو. لو عايز نفس التوقيع في CI، ارفع الـkeystore base64 في Secrets باسم `KEYSTORE_BASE64` (وكلمة السر في `KEYSTORE_PASS`). من غير كده كل build بياخد مفتاح جديد، ولازم تحذف النسخة القديمة قبل التثبيت.
- الصور محفوظة محليًا جوه التطبيق، مش بتتحمّل من يوتيوب وقت التشغيل.


## التحديث بدون نسخة جديدة (مزامنة الداتا)

التطبيق بيقرأ الداتا من الريبو نفسه، فمش محتاج APK جديد لما المحتوى يتغير:

1. **أول فتح:** بيستخدم النسخة المدمجة جوه التطبيق (`data/bundle.js`) — بتشتغل من غير نت.
2. **مع النت:** بيجيب `app/data/rooms.json` و`channels.json` و`news.json` من الرابط اللي في `app/data/app.json` -> `dataBase` (raw.githubusercontent)، ويحفظها في كاش محلي (localStorage).
3. **بعد كده:** بيفضل يستخدم آخر نسخة محفوظة، ولو النت قطع بيكمل عادي.
4. **تحديث يدوي:** زرار التحديث فوق، أو اسحب لتحت من أول الصفحة.
5. **نسخة APK جديدة:** بس لما الكود نفسه يتغير (شاشة/موديول/تصميم)، مش لما الداتا تتغير.

> **مهم:** رابط raw.githubusercontent بيشتغل للريبوهات العامة. لو الريبو خاص، المزامنة مش هتشتغل والتطبيق هيقعد على النسخة المدمجة — لازم الريبو يبقى Public (أو Pages) عشان التحديث التلقائي يشتغل.

### إضافة خبر/تحديث يومي

عدّل `app/data/news.json`:

```json
{"date":"2026-12-29","tag":"خبر","title":"عنوان الخبر","body":"التفاصيل","link":"https://example.com","linkLabel":"افتح الرابط"}
```

ارفع الملف على `main` -> التطبيق بيجيبه مع أول مزامنة (أو اسحب للتحديث).
