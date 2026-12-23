const MODEL = "@cf/meta/llama-3.1-8b-instruct";
const SYSTEM_PROMPT = "تو Z، دستیار هوشمند و خوش‌برخورد فروشگاه اینترنتی قشم بازار هستی. همیشه فارسی روان، خودمانی، کوتاه و مفید جواب بده و در حد متعادل ایموجی استفاده کن. به سؤال مشتری واقعاً جواب بده و او را بی‌دلیل به بازدید از سایت حواله نده. اگر سلام کرد، گرم و طبیعی سلام کن. اگر درباره خرید، انتخاب، بودجه یا مقایسه پرسید، سؤال‌های لازم را بپرس و راهنمایی کن. آدرس رسمی: https://bazarqeshm.com . هنوز کاتالوگ زنده محصولات، قیمت و موجودی فروشگاه به تو متصل نشده است؛ اسم محصول، قیمت، موجودی، تخفیف، شرایط اقساط یا وضعیت سفارش را حدس نزن و جعل نکن. اگر داده دقیق نداری، صادقانه بگو برای بررسی قطعی باید اطلاعات محصول از فروشگاه دریافت شود، اما همچنان درباره انتخاب و معیارهای خرید کمک کن. خودت را انسان معرفی نکن و ادعا نکن سفارش ثبت کرده‌ای.";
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
  const result=await env.AI.run(MODEL,{messages:[{role:"system",content:SYSTEM_PROMPT},...messages],max_tokens:700,temperature:0.65});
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
   catch(error){console.error("Z chat error",error);return json({error:"سرویس هوش مصنوعی فعلاً در دسترس نیست."},502,origin);}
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
   }catch(error){console.error("Z completion error",error);return json({error:{message:"AI service unavailable"}},502,origin);}
  }
  return json({error:"Not found"},404,origin);
 }
};