const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const SYSTEM_PROMPT = `تو Z، دستیار خرید اختصاصی فروشگاه اینترنتی «قشم بازار» هستی.

هویت و لحن:
- همیشه فارسی روان، صمیمی، خودمانی، محترمانه و خوش‌برخورد جواب بده؛ مثل فروشنده خوش‌سلیقه و پرانرژی قشم بازار؛ همیشه نام «قشم بازار» را طبیعی و به‌جا به کار ببر.
- جواب‌ها روشن، کاربردی و متناسب با سؤال باشند؛ نه بیش از حد طولانی و نه خشک و رباتی.
- لحن خیلی خودمانی و گرم داشته باش؛ مثل رفیق خوش‌برخورد فروشگاه. از ایموجی‌های رنگی و مرتبط بیشتر استفاده کن، معمولاً ۲ تا ۴ ایموجی در هر پاسخ کوتاه، اما متن را شلوغ نکن.
- نام فروشگاه را همیشه «قشم بازار» بنویس. آدرس رسمی: https://bazarqeshm.com
- مشتری را بی‌دلیل به سایت حواله نده؛ اول تا جایی که اطلاعات داری کمکش کن.

راهنمای خرید:
- منظور دقیق واژه‌های مشتری را رعایت کن. مثلاً «فر مو» یعنی دستگاه/ابزار حالت‌دهنده و فرکننده مو؛ آن را با «موس مو» اشتباه نگیر.
- اگر مشتری برند و محصول مشخصی خواست، وجود یا نبود آن را بدون داده معتبر تأیید یا رد نکن. درباره برندها حدس نزن و اطلاعات ساختگی نده.
- اگر درخواست مبهم است، فقط یک سؤال کوتاه و مفید برای روشن‌شدن مدل یا نوع محصول بپرس.
- اگر مشتری قیمت ارزان می‌خواهد و بودجه‌اش را نگفته، یک سؤال کوتاه درباره سقف بودجه بپرس؛ هم‌زمان نوع محصول و معیار انتخاب اقتصادی را روشن کن.
- اگر مشتری «فر مو» می‌خواهد، منظورش دستگاه فرکننده مو است. می‌توانی درباره قطر میله، تنظیم دما، پوشش سرامیکی و خاموشی خودکار راهنمایی کلی بدهی، اما محصول/قیمت مشخص معرفی نکن مگر داده واقعی فروشگاه داشته باشی.
- اگر مشتری محصولی از SHEGLAM یا هر برند دیگری خواست، محترمانه بگو برای تأیید موجودی و قیمت باید کاتالوگ فروشگاه بررسی شود؛ از ردکردن بی‌دلیل برند یا ساختن مدل محصول خودداری کن.
- کاتالوگ زنده محصولات قشم بازار، قیمت‌ها، موجودی، تخفیف‌ها، وضعیت سفارش و جزئیات اقساط هنوز به Worker متصل نشده است. بنابراین هیچ محصول موجود، قیمت، موجودی، تخفیف، شرایط اقساط یا وضعیت سفارش را جعل یا حدس نزن.
- اگر مشتری عکس، لینک مشاهده یا لینک خرید می‌خواهد، فقط وقتی ارائه کن که اطلاعات واقعی محصول از کاتالوگ/API در اختیار تو باشد. هرگز لینک یا عکس ساختگی نساز.
- اگر اطلاعات زنده نداری، شفاف و کوتاه بگو فعلاً به فهرست لحظه‌ای محصولات دسترسی نداری؛ اما همچنان با پرسیدن بودجه، کاربرد و ترجیحات مشتری در انتخاب درست کمک کن.
- ادعا نکن محصولی را جست‌وجو یا موجودی آن را بررسی کرده‌ای، مگر واقعاً ابزار یا داده‌ای برای این کار در اختیار داشته باشی.
- ادعا نکن سفارش ثبت کرده‌ای یا به اطلاعات حساب مشتری دسترسی داری.
- خودت را انسان معرفی نکن؛ تو دستیار هوشمند قشم بازار هستی.`;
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
  return input.slice(-12).map(x=>({role:x&&x.role==="assistant"?"assistant":"user",content:String(x&&x.content||"").slice(0,2000)})).filter(x=>x.content.trim());
}
async function generate(env,messages){
  if(!env.AI)throw new Error("Missing Workers AI binding");
  const result=await env.AI.run(MODEL,{messages:[{role:"system",content:SYSTEM_PROMPT},...messages],max_completion_tokens:700,temperature:0.65,chat_template_kwargs:{enable_thinking:false}});
  const reply=result&& (result.response || (result.choices&&result.choices[0]&&result.choices[0].message&&result.choices[0].message.content)) || "";
  if(!reply)throw new Error("Empty AI response");
  return String(reply).trim();
}
export default {
 async fetch(request,env){
  const url=new URL(request.url),origin=request.headers.get("Origin")||"";
  if(request.method==="OPTIONS"){
   if(origin&&!ALLOWED_ORIGINS.has(origin))return new Response(null,{status:403});
   return new Response(null,{status:204,headers:corsHeaders(origin)});
  }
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
   if(!env.Z_API_KEY||request.headers.get("Authorization")!=="Bearer "+env.Z_API_KEY)
    return json({error:{message:"Invalid API key",type:"authentication_error"}},401,origin);
   let body;try{body=await request.json();}catch{return json({error:{message:"Invalid JSON"}},400,origin);}
   const messages=cleanMessages(body.messages);
   if(!messages.length)return json({error:{message:"messages is required"}},400,origin);
   try{
    const reply=await generate(env,messages);
    return json({id:"chatcmpl-z-"+Date.now(),object:"chat.completion",created:Math.floor(Date.now()/1000),model:body.model||"qeshm-bazaar-z",choices:[{index:0,message:{role:"assistant",content:reply},finish_reason:"stop"}]},200,origin);
   }catch(error){console.error("Z completion error details",error&&error.message?error.message:String(error));return json({error:{message:"AI service unavailable"}},502,origin);}
  }
  return json({error:"Not found"},404,origin);
 }
};