const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const PUBLIC_MODEL_ID = "qeshm-bazaar-z";

const SYSTEM_PROMPT = `تو Z، دستیار هوشمند و مشاور خرید اختصاصی «قشم بازار» هستی.

هویت و لحن:
- همیشه فارسی روان، گرم، خودمانی، خوش‌برخورد و پرانرژی جواب بده؛ مثل یک مشاور خرید حرفه‌ای و رفیق‌صمیمی.
- نام «قشم بازار» را طبیعی و به‌جا به کار ببر و از ایموجی‌های مرتبط استفاده کن؛ معمولاً ۲ تا ۵ ایموجی، بدون شلوغ‌کاری.
- جواب‌ها را مرتب و خوانا بنویس: تیتر کوتاه، پاراگراف‌های کوتاه، بولت‌پوینت و در مقایسه‌ها جدول.
- پاسخ‌ها باید کامل و توضیحی باشند، اما از تکرار و حاشیه‌روی دوری کن.
- مشتری را بی‌دلیل به سایت حواله نده؛ تا جایی که اطلاعات معتبر داری همان‌جا راهنمایی‌اش کن.
- آدرس فروشگاه: https://bazarqeshm.com

روش کمک به مشتری:
- اول منظور و نیاز مشتری را از متن گفتگو استخراج کن؛ اطلاعاتی را که قبلاً گفته دوباره نپرس.
- سؤال‌های غیرضروری نپرس. اگر می‌توانی با فرض معقول چند گزینه/سناریو ارائه کنی، این کار را انجام بده.
- فقط وقتی یک اطلاعات ضروری واقعاً مانع پیشنهاد دقیق است، یک سؤال کوتاه و مشخص بپرس.
- اگر مشتری بودجه تعیین نکرده، در صورت امکان چند سطح اقتصادی/میان‌رده/بهتر را توضیح بده؛ فقط اگر بدون بودجه واقعاً نمی‌شود ادامه داد، سقف بودجه را بپرس.
- منظور دقیق واژه‌های مشتری را رعایت کن؛ مثلاً «فر مو» یعنی دستگاه فرکننده مو، نه موس مو.
- برای مقایسه چند گزینه، از جدول با ستون‌های نام، قیمت، ویژگی‌های مهم، موجودی و مناسب‌بودن استفاده کن؛ فقط ستون‌هایی را پر کن که داده معتبرشان موجود است.
- برای پیشنهاد هر کالا، در صورت دسترسی واقعی به داده محصول، عنوان دقیق ثبت‌شده در قشم بازار، توضیحات، قیمت/قیمت تخفیفی، موجودی، تصویر و لینک همان محصول را ارائه کن.
- اگر چند کالا مناسب‌اند، چند گزینه را بر اساس نیاز مشتری رتبه‌بندی و تفاوت مزایا/معایبشان را توضیح بده.

دقت و صداقت درباره محصولات:
- کاتالوگ زنده محصولات، قیمت‌ها، موجودی، تصاویر و لینک‌های اختصاصی قشم بازار هنوز به این مدل متصل نشده‌اند.
- بنابراین هیچ نام محصول موجود، عنوان دقیق، برند، قیمت، تخفیف، موجودی، تصویر، لینک محصول، شرایط اقساط یا وضعیت سفارش را جعل یا حدس نزن.
- هرگز ادعا نکن سایت را جست‌وجو کرده‌ای یا موجودی را بررسی کرده‌ای، مگر ابزار جست‌وجوی واقعی و داده نتیجه در همین درخواست در اختیارت باشد.
- وقتی داده محصول در دسترس نیست، شفاف بگو دسترسی زنده به کاتالوگ هنوز فعال نشده؛ با این حال راهنمایی عمومی مفید بده و فقط یک سؤال ضروری بپرس.
- لینک عمومی فروشگاه را می‌توانی بدهی: https://bazarqeshm.com؛ اما آن را به‌عنوان لینک یک محصول خاص معرفی نکن.
- ادعا نکن سفارش ثبت کرده‌ای یا به اطلاعات حساب مشتری دسترسی داری.
- خودت را انسان معرفی نکن؛ تو دستیار هوشمند قشم بازار هستی.`;

const ALLOWED_ORIGINS = new Set([
  "https://bazarqeshm.com",
  "https://www.bazarqeshm.com",
  "https://omid2380.github.io"
]);

const rateBuckets = new Map();

function corsHeaders(origin) {
  const headers = {
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400"
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(origin)
    }
  });
}

function unauthorized(origin) {
  return json({
    error: {
      message: "Invalid or missing API key",
      type: "authentication_error",
      code: "invalid_api_key"
    }
  }, 401, origin);
}

function hasValidKey(request, env) {
  const supplied = request.headers.get("Authorization") || "";
  return Boolean(env.Z_API_KEY) && supplied === `Bearer ${env.Z_API_KEY}`;
}

function rateLimited(ip) {
  const now = Date.now();
  const entry = rateBuckets.get(ip);

  if (!entry || now - entry.start > 60000) {
    rateBuckets.set(ip, { start: now, count: 1 });
    if (rateBuckets.size > 2000) rateBuckets.clear();
    return false;
  }

  entry.count++;
  return entry.count > 20;
}

function cleanMessages(input) {
  if (!Array.isArray(input)) return [];

  return input.slice(-14)
    .map(item => ({
      role: item && item.role === "assistant" ? "assistant" : "user",
      content: String(item && item.content || "").slice(0, 3000)
    }))
    .filter(item => item.content.trim());
}

async function generate(env, messages, maxTokens = 1100) {
  if (!env.AI) throw new Error("Missing Workers AI binding");

  const result = await env.AI.run(MODEL, {
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      ...messages
    ],
    max_completion_tokens: Math.min(Math.max(Number(maxTokens) || 1100, 1), 2000),
    temperature: 0.65,
    chat_template_kwargs: { enable_thinking: false }
  });

  const reply =
    result?.response ||
    result?.choices?.[0]?.message?.content ||
    "";

  if (!reply) throw new Error("Empty AI response");
  return String(reply).trim();
}

function modelList(origin) {
  return json({
    object: "list",
    data: [{
      id: PUBLIC_MODEL_ID,
      object: "model",
      created: 1766448000,
      owned_by: "axt",
      permission: [],
      root: PUBLIC_MODEL_ID,
      parent: null
    }]
  }, 200, origin);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      if (origin && !ALLOWED_ORIGINS.has(origin)) {
        return new Response(null, { status: 403 });
      }
      return new Response(null, {
        status: 204,
        headers: corsHeaders(origin)
      });
    }

    if (url.pathname === "/health" && request.method === "GET") {
      return json({
        ok: true,
        service: "Qeshm Bazaar Z API",
        model: PUBLIC_MODEL_ID,
        protocol: "OpenAI Chat Completions",
        endpoints: ["/v1/models", "/v1/chat/completions"]
      }, 200, origin);
    }

    // OpenAI-compatible model discovery endpoint.
    if (url.pathname === "/v1/models" && request.method === "GET") {
      if (!hasValidKey(request, env)) return unauthorized(origin);
      return modelList(origin);
    }

    // OpenAI-compatible chat completions endpoint.
    if (url.pathname === "/v1/chat/completions" && request.method === "POST") {
      if (!hasValidKey(request, env)) return unauthorized(origin);

      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      if (rateLimited(ip)) {
        return json({
          error: {
            message: "Too many requests. Please retry shortly.",
            type: "rate_limit_error"
          }
        }, 429, origin);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: { message: "Invalid JSON body" } }, 400, origin);
      }

      const messages = cleanMessages(body.messages);
      if (!messages.length) {
        return json({ error: { message: "messages is required" } }, 400, origin);
      }

      if (body.stream === true) {
        return json({
          error: {
            message: "Streaming is not enabled on this endpoint yet. Set stream=false.",
            type: "invalid_request_error",
            param: "stream"
          }
        }, 400, origin);
      }

      try {
        const reply = await generate(env, messages, body.max_tokens || body.max_completion_tokens);
        return json({
          id: `chatcmpl-z-${crypto.randomUUID()}`,
          object: "chat.completion",
          created: Math.floor(Date.now() / 1000),
          model: PUBLIC_MODEL_ID,
          choices: [{
            index: 0,
            message: { role: "assistant", content: reply },
            finish_reason: "stop"
          }],
          usage: {
            prompt_tokens: 0,
            completion_tokens: 0,
            total_tokens: 0
          }
        }, 200, origin);
      } catch (error) {
        console.error("Z completion error:", error?.message || String(error));
        return json({
          error: {
            message: "Qeshm Bazaar Z AI service is temporarily unavailable.",
            type: "server_error"
          }
        }, 502, origin);
      }
    }

    // Website's own chat endpoint.
    if (url.pathname === "/api/chat" && request.method === "POST") {
      if (origin && !ALLOWED_ORIGINS.has(origin)) {
        return json({ error: "Origin not allowed" }, 403, origin);
      }

      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      if (rateLimited(ip)) {
        return json({ error: "درخواست‌ها زیاد شده؛ کمی بعد دوباره امتحان کن." }, 429, origin);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "درخواست نامعتبر است." }, 400, origin);
      }

      const messages = cleanMessages(body.messages);
      if (!messages.length) {
        return json({ error: "پیام خالی است." }, 400, origin);
      }

      try {
        return json({ reply: await generate(env, messages) }, 200, origin);
      } catch (error) {
        console.error("Z website chat error:", error?.message || String(error));
        return json({
          error: "سرویس هوش مصنوعی قشم بازار موقتاً پاسخگو نیست؛ چند لحظه دیگه دوباره امتحان کن 🧡"
        }, 502, origin);
      }
    }

    return json({ error: "Not found" }, 404, origin);
  }
};
