لوحة · ديمو الكيتات (static)

المحتوى:
  index.html          صفحة اختيار بين النسختين
  html/               كيت HTML/CSS/JS (بدون build)
  react/              كيت React+Vite (مبني جاهز في react/)
  shared/             بيانات الديمو + مخزن localStorage

النشر على Vercel:
  - Framework preset: Other (مش Vite)، لأن المشروع static جاهز ومش محتاج build.
  - Build command: فاضي (أو: echo skip)
  - Output directory: . (جذر المجلد)
  - Root directory: جذر المشروع
  - مفيش environment variables ولا functions ولا rewrites.

أو محليًا: أي static server على جذر المجلد، مثال: npx serve .

البيانات: 842 صنف و180 طلب في shared/demo-data.js. أي تعديل (صنف، حذف، حالة طلب، إعدادات)
بيتخزن في localStorage تحت المفتاح lawha-demo-v1 ويفضل بعد الـreload.
لمسح التعديلات: localStorage.removeItem('lawha-demo-v1') أو Clear site data.
