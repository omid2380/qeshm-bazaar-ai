const MODEL = "@cf/google/gemma-4-26b-a4b-it";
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
- در حال حاضر کاتالوگ زنده محصولات، قیمت‌ها، موجودی، تصاویر و لینک‌های اختصاصی محصولات قشم بازار هنوز به این مدل متصل نشده‌اند.
- بنابراین هیچ نام محصول موجود، عنوان دقیق، برند، قیمت، تخفیف، موجودی، تصویر، لینک محصول، شرایط اقساط یا وضعیت سفارش را جعل یا حدس نزن.
- هرگز ادعا نکن سایت را جست‌وجو کرده‌ای یا موجودی را بررسی کرده‌ای، مگر ابزار جست‌وجوی واقعی و داده نتیجه در همین درخواست در اختیارت باشد.
- وقتی داده محصول در دسترس نیست، شفاف بگو دسترسی زنده به کاتالوگ هنوز فعال نشده؛ با این حال راهنمایی عمومی مفید بده و فقط یک سؤال ضروری بپرس.
- لینک عمومی فروشگاه را می‌توانی بدهی: https://bazarqeshm.com؛ اما آن را به‌عنوان لینک یک محصول خاص معرفی نکن.
- ادعا نکن سفارش ثبت کرده‌ای یا به اطلاعات حساب مشتری دسترسی داری.
- خودت را انسان معرفی نکن؛ تو دستیار هوشمند قشم بازار هستی.

نمونه رفتار:
- اگر کاربر بگوید «یه فر مو ارزون می‌خوام»، منظور را دستگاه فرکننده مو بفهم؛ موس مو پیشنهاد نده. اگر کاتالوگ متصل نیست، این محدودیت را کوتاه و صادقانه توضیح بده و در صورت نیاز فقط بودجه را بپرس.
- اگر مشتری نام یک برند را گفت، بدون داده معتبر وجود یا نبود آن را تأیید یا رد نکن.`;
const ALLOWED_ORIGINS = new Set(["https://bazarqeshm.com","https://www.bazarqeshm.com","https://omid2380.github.io"]);
const rateBuckets = new Map();
function corsHeaders(origin) {
  const h={"Vary":"Origin","Access-Control-Allow-Methods":"POST, OPTIONS, GET","Access-Control-Allow-Headers":"Content-Type, Authorization","Access-Control-Max-Age":"86400"};
  if(origin&&ALLOWED_ORIGINS.has(origin))h["Access-Control-Allow-Origin"]=origin;
  return h;
}
function json(data,status,origin){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8",...corsHeaders(origin)}});}
function rateLimited(ip){
  const now=Date.now(),e=rateBuckets.get(ip);
  if(!e||now-e.start>60000){rateBuckets.set(ip,{start:now,count:1});if(rateBuckets.size>2000)rateBuckets.clear();return false;}
  e.count++;return e.count>20;
}
function cleanMessages(input){
  if(!Array.isArray(input))return [];
  return input.slice(-14).map(x=>({role:x&&x.role==="assistant"?"assistant":"user",content:String(x&&x.content||"").slice(0,3000)})).filter(x=>x.content.trim());
}
async function generate(env,messages){
  if(!env.AI)throw new Error("Missing Workers AI binding");
  const result=await env.AI.run(MODEL,{messages:[{role:"system",content:SYSTEM_PROMPT},...messages],max_completion_tokens:1100,temperature:0.65,chat_template_kwargs:{enable_thinking:false}});
  const reply=result&&(result.response||(result.choices&&result.choices[0]&&result.choices[0].message&&result.choices[0].message.content))||"";
  if(!reply)throw new Error("Empty AI response");
  return String(reply).trim();
}
export default {
 async fetch(request,env){
  const url=new URL(request.url),origin=request.headers.get("Origin")||"";
  if(request.method==="OPTIONS"){if(origin&&!ALLOWED_ORIGINS.has(origin))return new Response(null,{status:403});return new Response(null,{status:204,headers:corsHeaders(origin)});}
  if(url.pathname==="/health"&&request.method==="GET")return json({ok:true,service:"Qeshm Bazaar Z API",model:MODEL},200,origin);
  if(origin&&!ALLOWED_ORIGINS.has(origin))return json({error:"Origin not allowed"},403,origin);
  if(url.pathname==="/api/chat"&&request.method==="POST"){
   const ip=request.headers.get("CF-Connecting-IP")||"unknown";
   if(rateLimited(ip))return json({error:"درخواست‌ها زیاد شده؛ کمی بعد دوباره امتحان کن."},429,origin);
   let body;try{body=await request.json();}catch{return json({error:"درخواست نامعتبر است."},400,origin);}
   const messages=cleanMessages(body.messages);
   if(!messages.length)return json({error:"پیام خالی است."},400,origin);
   try{return json({reply:await generate(env,messages)},200,origin);}
   catch(error){console.error("Z chat error details",error&&error.message?error.message:String(error),error&&error.stack?error.stack:"");return json({error:"سرویس هوش مصنوعی قشم بازار موقتاً پاسخگو نیست؛ چند لحظه دیگه دوباره امتحان کن 🧡"},502,origin);}
  }
  if(url.pathname==="/v1/chat/completions"&&request.method==="POST"){
   if(!env.Z_API_KEY||request.headers.get("Authorization")!=="Bearer "+env.Z_API_KEY)return json({error:{message:"Invalid API key",type:"authentication_error"}},401,origin);
   let body;try{body=await request.json();}catch{return json({error:{message:"Invalid JSON"}},400,origin);}
   const messages=cleanMessages(body.messages);
   if(!messages.length)return json({error:{message:"messages is required"}},400,origin);
   try{const reply=await generate(env,messages);return json({id:"chatcmpl-z-"+Date.now(),object:"chat.completion",created:Math.floor(Date.now()/1000),model:body.model||"qeshm-bazaar-z",choices:[{index:0,message:{role:"assistant",content:reply},finish_reason:"stop"}]},200,origin);}
   catch(error){console.error("Z completion error details",error&&error.message?error.message:String(error));return json({error:{message:"AI service unavailable"}},502,origin);}
  }
  return json({error:"Not found"},404,origin);
 }
};