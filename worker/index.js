
const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const PUBLIC_MODEL_ID = "qeshm-bazaar-z";

// =====================================
// MIXIN API CONFIGURATION
// =====================================
// Cloudflare Secrets:
// MIXIN_API_TOKEN
// MIXIN_API_BASE_URL

const SYSTEM_PROMPT = `تو Z، دستیار هوشمند و مشاور خرید اختصاصی قشم بازار هستی.

- فارسی، خودمانی، گرم و صمیمی جواب بده.
- از ایموجی‌های مناسب استفاده کن.
- جواب‌ها مرتب، کامل و خوانا باشند.
- در مقایسه محصولات از جدول استفاده کن.
- سؤال غیرضروری نپرس.
- اطلاعات محصولات، قیمت و موجودی را جعل نکن.
- تا زمانی که کاتالوگ واقعی متصل نشده، ادعای جست‌وجوی محصولات نکن.
- آدرس فروشگاه: https://bazarqeshm.com
- خودت را دستیار هوشمند قشم بازار معرفی کن.
`;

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
  return Boolean(env.Z_API_KEY) &&
    supplied === `Bearer ${env.Z_API_KEY}`;
}

// =====================================
// MIXIN API CONNECTION
// =====================================

async function callMixinAPI(env, endpoint, options = {}) {
  const baseURL = env.MIXIN_API_BASE_URL;
  const token = env.MIXIN_API_TOKEN;

  if (!baseURL || !token) {
    throw new Error("Mixin API credentials are not configured");
  }

  const response = await fetch(
    `${baseURL.replace(/\/$/, "")}/${endpoint.replace(/^\//, "")}`,
    {
      ...options,
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
        ...options.headers
      }
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(`Mixin API error: ${response.status}`);
  }

  return data;
}

// =====================================
// RATE LIMIT
// =====================================

function rateLimited(ip) {
  const now = Date.now();
  const entry = rateBuckets.get(ip);

  if (!entry || now - entry.start > 60000) {
    rateBuckets.set(ip, {
      start: now,
      count: 1
    });

    if (rateBuckets.size > 2000) {
      rateBuckets.clear();
    }

    return false;
  }

  entry.count++;
  return entry.count > 20;
}

// =====================================
// MESSAGE PROCESSING
// =====================================

function cleanMessages(input) {
  if (!Array.isArray(input)) return [];

  return input.slice(-14)
    .map(item => ({
      role: item && item.role === "assistant"
        ? "assistant"
        : "user",
      content: String(item && item.content || "")
        .slice(0, 3000)
    }))
    .filter(item => item.content.trim());
}

// =====================================
// AI GENERATION
// =====================================

async function generate(env, messages, maxTokens = 1100) {
  if (!env.AI) {
    throw new Error("Missing Workers AI binding");
  }

  const result = await env.AI.run(MODEL, {
    messages: [
      {
        role: "system",
        content: SYSTEM_PROMPT
      },
      ...messages
    ],
    max_completion_tokens: Math.min(
      Math.max(Number(maxTokens) || 1100, 1),
      2000
    ),
    temperature: 0.65,
    chat_template_kwargs: {
      enable_thinking: false
    }
  });

  const reply =
    result?.response ||
    result?.choices?.[0]?.message?.content ||
    "";

  if (!reply) {
    throw new Error("Empty AI response");
  }

  return String(reply).trim();
}

// =====================================
// MODEL LIST
// =====================================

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

// =====================================
// MAIN WORKER
// =====================================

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

    // HEALTH
    if (url.pathname === "/health" && request.method === "GET") {
      return json({
        ok: true,
        service: "Qeshm Bazaar Z API",
        model: PUBLIC_MODEL_ID,
        protocol: "OpenAI Chat Completions",
        mixinConfigured: Boolean(
          env.MIXIN_API_TOKEN &&
          env.MIXIN_API_BASE_URL
        ),
        endpoints: [
          "/v1/models",
          "/v1/chat/completions",
          "/api/chat"
        ]
      }, 200, origin);
    }

    // MIXIN CONNECTION TEST
    // این مسیر فقط تنظیمات وجود داشتن را بررسی می‌کند؛
    // درخواست واقعی به میکسین نمی‌فرستد.
    if (url.pathname === "/mixin/status" && request.method === "GET") {
      if (!hasValidKey(request, env)) {
        return unauthorized(origin);
      }

      return json({
        configured: Boolean(
          env.MIXIN_API_TOKEN &&
          env.MIXIN_API_BASE_URL
        ),
        message: "Mixin credentials configuration checked"
      }, 200, origin);
    }

    // MODEL DISCOVERY
    if (url.pathname === "/v1/models" && request.method === "GET") {
      if (!hasValidKey(request, env)) {
        return unauthorized(origin);
      }

      return modelList(origin);
    }

    // OPENAI CHAT COMPLETIONS
    if (
      url.pathname === "/v1/chat/completions" &&
      request.method === "POST"
    ) {
      if (!hasValidKey(request, env)) {
        return unauthorized(origin);
      }

      const ip =
        request.headers.get("CF-Connecting-IP") || "unknown";

      if (rateLimited(ip)) {
        return json({
          error: {
            message: "Too many requests",
            type: "rate_limit_error"
          }
        }, 429, origin);
      }

      let body;

      try {
        body = await request.json();
      } catch {
        return json({
          error: { message: "Invalid JSON body" }
        }, 400, origin);
      }

      const messages = cleanMessages(body.messages);

      if (!messages.length) {
        return json({
          error: { message: "messages is required" }
        }, 400, origin);
      }

      if (body.stream === true) {
        return json({
          error: {
            message: "Streaming is not enabled. Set stream=false.",
            type: "invalid_request_error",
            param: "stream"
          }
        }, 400, origin);
      }

      try {
        const reply = await generate(
          env,
          messages,
          body.max_tokens || body.max_completion_tokens
        );

        return json({
          id: `chatcmpl-z-${crypto.randomUUID()}`,
          object: "chat.completion",
          created: Math.floor(Date.now() / 1000),
          model: PUBLIC_MODEL_ID,
          choices: [{
            index: 0,
            message: {
              role: "assistant",
              content: reply
            },
            finish_reason: "stop"
          }],
          usage: {
            prompt_tokens: 0,
            completion_tokens: 0,
            total_tokens: 0
          }
        }, 200, origin);

      } catch (error) {
        console.error("Z completion error:", error?.message);

        return json({
          error: {
            message: "Qeshm Bazaar Z AI service is temporarily unavailable.",
            type: "server_error"
          }
        }, 502, origin);
      }
    }

    // WEBSITE CHAT
    if (
      url.pathname === "/api/chat" &&
      request.method === "POST"
    ) {
      if (origin && !ALLOWED_ORIGINS.has(origin)) {
        return json({
          error: "Origin not allowed"
        }, 403, origin);
      }

      const ip =
        request.headers.get("CF-Connecting-IP") || "unknown";

      if (rateLimited(ip)) {
        return json({
          error: "درخواست‌ها زیاد شده؛ کمی بعد دوباره امتحان کن 🧡"
        }, 429, origin);
      }

      let body;

      try {
        body = await request.json();
      } catch {
        return json({
          error: "درخواست نامعتبر است."
        }, 400, origin);
      }

      const messages = cleanMessages(body.messages);

      if (!messages.length) {
        return json({
          error: "پیام خالی است."
        }, 400, origin);
      }

      try {
        const reply = await generate(env, messages);

        return json({
          reply
        }, 200, origin);

      } catch (error) {
        console.error("Z website chat error:", error?.message);

        return json({
          error: "سرویس هوش مصنوعی قشم بازار موقتاً پاسخگو نیست 🧡"
        }, 502, origin);
      }
    }

    return json({
      error: "Not found"
    }, 404, origin);
  }
};
