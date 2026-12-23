(() => {
  'use strict';
  const init=()=>{
    const $=id=>document.getElementById(id);
    const panel=$('qbPanel'),launcher=$('qbLauncher'),close=$('qbClose');
    const minimize=$('qbMinimize'),fullscreen=$('qbFullscreen');
    const form=$('qbForm'),input=$('qbInput'),messages=$('qbMessages');
    const newChat=$('qbNewChat'),chatList=$('qbChatList');
    const historyPanel=$('qbHistoryPanel'),historyItems=$('qbHistoryItems');
    const settingsButton=$('qbSettings'),settingsPanel=$('qbSettingsPanel');
    const customColor=$('qbCustomColor'),resetTheme=$('qbResetTheme');
    if(!panel||!launcher||!close||!minimize||!fullscreen||!form||!input||!messages||!newChat||!chatList||!historyPanel||!historyItems||!settingsButton||!settingsPanel||!customColor||!resetTheme){
      console.error('Z assistant: required interface element missing');
      return;
    }

    const STORE_URL='https://bazarqeshm.com/';
    const KEYS={ui:'qb-z-ui-v2',theme:'qb-z-theme-v1'};
    const welcomeHTML=messages.innerHTML;
    let currentMessages=[];
    let savedChats=[];
    const themeOptions=[...document.querySelectorAll('.qb-theme-option')];

    const read=(key,fallback)=>{try{const value=localStorage.getItem(key);return value?JSON.parse(value):fallback;}catch(e){return fallback;}};
    const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch(e){}};
    function persist(){
      write(KEYS.ui,{isOpen:panel.classList.contains('open'),currentMessages,savedChats});
    }
    function markTheme(theme){themeOptions.forEach(option=>option.classList.toggle('active',option.dataset.theme===theme));}
    function applyTheme(theme,custom){
      panel.dataset.theme=theme;
      ['--qb-orange','--qb-orange-dark','--qb-cream','--qb-line','--qb-ink','--qb-muted','--qb-paper'].forEach(name=>panel.style.removeProperty(name));
      if(theme==='custom'&&custom){
        panel.style.setProperty('--qb-orange',custom);
        panel.style.setProperty('--qb-orange-dark',custom);
        panel.style.setProperty('--qb-cream',`color-mix(in srgb, ${custom} 11%, white)`);
        panel.style.setProperty('--qb-line',`color-mix(in srgb, ${custom} 20%, white)`);
        panel.style.setProperty('--qb-ink','#382719');
        panel.style.setProperty('--qb-muted','#927c68');
        panel.style.setProperty('--qb-paper','#fffdf9');
      }
      markTheme(theme);
      if(custom)customColor.value=custom;
      write(KEYS.theme,{theme,custom:custom||null});
    }
    const savedTheme=read(KEYS.theme,{theme:'default'});
    applyTheme(savedTheme.theme||'default',savedTheme.custom||null);
    themeOptions.forEach(option=>option.addEventListener('click',()=>applyTheme(option.dataset.theme)));
    customColor.addEventListener('input',()=>applyTheme('custom',customColor.value));
    resetTheme.addEventListener('click',()=>applyTheme('default'));

    function setFullscreen(enabled){
      panel.classList.toggle('fullscreen',!!enabled);
      fullscreen.setAttribute('aria-label',enabled?'خروج از تمام صفحه':'تمام صفحه');
      fullscreen.title=enabled?'خروج از تمام صفحه':'تمام صفحه';
    }
    function setOpen(enabled,save=true){
      panel.classList.toggle('open',!!enabled);
      panel.setAttribute('aria-hidden',String(!enabled));
      launcher.setAttribute('aria-expanded',String(!!enabled));
      if(!enabled){setFullscreen(false);historyPanel.hidden=true;settingsPanel.hidden=true;}
      if(save)persist();
      if(enabled)window.setTimeout(()=>input.focus(),180);
    }
    launcher.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();setOpen(!panel.classList.contains('open'));});
    close.addEventListener('click',()=>setOpen(false));
    minimize.addEventListener('click',()=>setOpen(false));
    fullscreen.addEventListener('click',()=>setFullscreen(!panel.classList.contains('fullscreen')));

    function renderMessages(items){
      messages.innerHTML='';
      items.forEach(item=>{
        const node=document.createElement('div');
        node.className=item.kind;
        node.textContent=item.text;
        messages.appendChild(node);
      });
      messages.scrollTop=messages.scrollHeight;
    }
    function appendMessage(text,kind){
      const node=document.createElement('div');node.className=kind;node.textContent=text;messages.appendChild(node);
      currentMessages.push({text,kind});messages.scrollTop=messages.scrollHeight;persist();
    }
    const API_URL=window.QB_Z_API_URL||'https://qeshm-bazaar-z-api.omiddaryado2380.workers.dev/api/chat';
    async function send(text){
      const value=String(text||'').trim();if(!value)return;
      appendMessage(value,'user-message');input.value='';
      const thinking=document.createElement('div');
      thinking.className='typing';thinking.textContent='یه لحظه رفیق، دارم فکر می‌کنم... 🧡';
      messages.appendChild(thinking);messages.scrollTop=messages.scrollHeight;
      try{
        const history=currentMessages.filter(item=>item.kind==='user-message'||item.kind==='bot-reply').slice(-12)
          .map(item=>({role:item.kind==='user-message'?'user':'assistant',content:item.text}));
        const response=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:history})});
        const data=await response.json().catch(()=>({}));
        if(!response.ok)throw new Error(data.error||'ارتباط با دستیار برقرار نشد.');
        const reply=String(data.reply||'').trim();
        if(!reply)throw new Error('پاسخ خالی از سرور دریافت شد.');
        appendMessage(reply,'bot-reply');
      }catch(error){
        appendMessage('ای وای رفیق! 😅🧡 الان سرویس هوشمند قشم بازار یه لحظه قاطی کرده. لطفاً چند ثانیه دیگه دوباره پیام بده.','bot-reply');
        console.error('Z API error:',error);
      }finally{thinking.remove();}
    }
    form.addEventListener('submit',event=>{event.preventDefault();send(input.value);});
    messages.addEventListener('click',event=>{const button=event.target.closest('.quick-actions button');if(button)send(button.dataset.prompt||button.textContent);});

    function renderHistory(){
      historyItems.innerHTML='';
      if(!savedChats.length){
        const empty=document.createElement('div');empty.className='qb-history-empty';
        empty.textContent='هنوز گفتگوی قبلی‌ای ذخیره نشده؛ بعد از شروع یک چت جدید، اینجا می‌تونی برگردی به گفتگوی قبلیت. 😊';
        historyItems.appendChild(empty);return;
      }
      [...savedChats].reverse().forEach((chat,index)=>{
        const button=document.createElement('button');button.type='button';button.className='qb-history-item';button.textContent='💬 '+chat.title;
        button.addEventListener('click',()=>{
          currentMessages=chat.messages.map(item=>({...item}));
          renderMessages(currentMessages);historyPanel.hidden=true;persist();
        });
        historyItems.appendChild(button);
      });
    }
    newChat.addEventListener('click',()=>{
      if(currentMessages.some(item=>item.kind==='user-message')){
        const first=currentMessages.find(item=>item.kind==='user-message');
        savedChats.push({title:first.text.slice(0,42),messages:currentMessages.map(item=>({...item}))});
      }
      currentMessages=[];messages.innerHTML=welcomeHTML;historyPanel.hidden=true;settingsPanel.hidden=true;
      messages.scrollTop=0;input.value='';persist();input.focus();
    });
    chatList.addEventListener('click',()=>{
      settingsPanel.hidden=true;renderHistory();historyPanel.hidden=!historyPanel.hidden;
    });
    settingsButton.addEventListener('click',()=>{
      historyPanel.hidden=true;settingsPanel.hidden=!settingsPanel.hidden;
    });
    document.addEventListener('click',event=>{
      if(!settingsPanel.hidden&&!settingsPanel.contains(event.target)&&!settingsButton.contains(event.target))settingsPanel.hidden=true;
      if(!historyPanel.hidden&&!historyPanel.contains(event.target)&&!chatList.contains(event.target))historyPanel.hidden=true;
    });
    document.addEventListener('keydown',event=>{
      if(event.key==='Escape'){
        if(!settingsPanel.hidden)settingsPanel.hidden=true;
        else if(!historyPanel.hidden)historyPanel.hidden=true;
        else if(panel.classList.contains('fullscreen'))setFullscreen(false);
        else setOpen(false);
      }
    });

    const saved=read(KEYS.ui,{});
    if(Array.isArray(saved.savedChats))savedChats=saved.savedChats;
    if(Array.isArray(saved.currentMessages)&&saved.currentMessages.length){
      currentMessages=saved.currentMessages;
      renderMessages(currentMessages);
    }
    setOpen(saved.isOpen===true,false);
    launcher.style.pointerEvents='auto';
  };

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();