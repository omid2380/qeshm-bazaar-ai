# Qeshm Bazaar AI — Z

رابط فارسی دستیار خرید قشم بازار به‌همراه API مستقل Cloudflare Worker.

## فروشگاه رسمی
https://bazarqeshm.com/

## بخش‌ها
- public/: رابط کاربری وب و پنجره چت
- worker/index.js: API دستیار Z
- wrangler.toml: تنظیمات Worker و اتصال Workers AI

## API
- GET /health: بررسی سلامت سرویس
- POST /api/chat: چت وب‌سایت؛ ورودی JSON شامل messages و خروجی JSON شامل reply
- POST /v1/chat/completions: endpoint سازگار با قالب OpenAI Chat Completions و محافظت‌شده با Bearer API key

## راه‌اندازی در Cloudflare
1. از داشبورد Cloudflare یک Worker با نام qeshm-bazaar-z-api بساز و فایل worker/index.js را به‌عنوان کد Worker قرار بده؛ یا با Wrangler از ریشه مخزن npx wrangler deploy را اجرا کن.
2. در Worker بخش Settings → Bindings، یک Workers AI binding با نام دقیق AI اضافه کن. فایل wrangler.toml همین binding را تعریف می‌کند.
3. در Settings → Variables and Secrets، یک Secret با نام Z_API_KEY بساز و کلید اختصاصی تولیدشده را در آن قرار بده. این کلید را در GitHub یا کد مرورگر قرار نده.
4. پس از Deploy، آدرس Worker شبیه https://qeshm-bazaar-z-api.YOUR-SUBDOMAIN.workers.dev خواهد بود.
5. مقدار YOUR-SUBDOMAIN را در خط API_URL فایل public/app.js با زیردامنه واقعی Cloudflare جایگزین کن و commit کن؛ سپس سایت را hard refresh کن.

## اتصال کلاینت سازگار با OpenAI
- Base URL: https://qeshm-bazaar-z-api.YOUR-SUBDOMAIN.workers.dev/v1
- Endpoint: /chat/completions
- API Key: مقدار Secret با نام Z_API_KEY
- Model label: qeshm-bazaar-z

این endpoint از قالب پیام‌های OpenAI Chat Completions استفاده می‌کند؛ سازگاری نهایی با پنل اتصال Mixin باید با فیلدهای همان پنل تست شود.

## وضعیت محصولات
مدل زبانی پاسخ گفتگویی تولید می‌کند، اما API محصولات/قیمت/موجودی میکسین هنوز متصل نشده است. دستیار نباید قیمت یا موجودی را جعل کند. برای پاسخ دقیق درباره کالاها باید بعداً API رسمی فروشگاه به Worker متصل شود.

## امنیت و هزینه
- کلید Z_API_KEY فقط باید به‌صورت Cloudflare Secret ذخیره شود.
- کلید Cloudflare Account را در سایت یا مخزن عمومی قرار نده.
- Workers AI بر اساس مصرف حساب Cloudflare هزینه/سهمیه دارد؛ قبل از استفاده عمومی بخش AI billing/usage را بررسی کن.
- محدودیت ساده درخواست در این Worker best-effort و در سطح هر نمونه اجراست؛ برای ترافیک عمومی، Cloudflare Rate Limiting یا Turnstile را هم فعال کن.
