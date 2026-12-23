(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const panel=byId('qbPanel'), launcher=byId('qbLauncher'), close=byId('qbClose');
  const minimize=byId('qbMinimize'), fullscreen=byId('qbFullscreen');
  const form=byId('qbForm'), input=byId('qbInput'), messages=byId('qbMessages');
  const newChat=byId('qbNewChat'), chatList=byId('qbChatList');
  const historyPanel=byId('qbHistoryPanel'), historyItems=byId('qbHistoryItems');
  if(!panel||!launcher||!close||!minimize||!fullscreen||!form||!input||!messages||!newChat||!chatList||!historyPanel||!historyItems) return;

  const welcomeHTML=messages.innerHTML;
  let currentMessages=[];
  let savedChats=[];

  function setFullscreen(enabled){
    panel.classList.toggle('fullscreen',!!enabled);
    fullscreen.setAttribute('aria-label',enabled?'خروج از تمام صفحه':'تمام صفحه');
    fullscreen.title=enabled?'خروج از تمام صفحه':'تمام صفحه';
  }
  function setOpen(enabled){
    panel.classList.toggle('open',!!enabled);
    panel.setAttribute('aria-hidden',String(!enabled));
    launcher.setAttribute('aria-expanded',String(!!enabled));
    if(!enabled){setFullscreen(false);historyPanel.hidden=true;}
    if(enabled) window.setTimeout(()=>input.focus(),180);
  }
  launcher.addEventListener('click',()=>setOpen(!panel.classList.contains('open')));
  close.addEventListener('click',()=>setOpen(false));
  minimize.addEventListener('click',()=>setOpen(false));
  fullscreen.addEventListener('click',()=>setFullscreen(!panel.classList.contains('fullscreen')));

  function appendMessage(text,kind,track=true){
    const node=document.createElement('div');
    node.className=kind;
    node.textContent=text;
    messages.appendChild(node);
    if(track) currentMessages.push({text,kind});
    messages.scrollTop=messages.scrollHeight;
    return node;
  }
  function send(text){
    const value=String(text||'').trim();
    if(!value) return;
    appendMessage(value,'user-message');
    input.value='';
    appendMessage('این نسخه هنوز به API هوش مصنوعی وصل نشده؛ فعلاً فقط پیش‌نمایش ظاهریه. 🧡','typing');
  }
  form.addEventListener('submit',event=>{event.preventDefault();send(input.value);});
  messages.addEventListener('click',event=>{
    const button=event.target.closest('.quick-actions button');
    if(button) send(button.dataset.prompt||button.textContent);
  });

  function renderHistory(){
    historyItems.innerHTML='';
    if(!savedChats.length){
      const empty=document.createElement('div');
      empty.className='qb-history-empty';
      empty.textContent='هنوز گفتگوی قبلی‌ای ذخیره نشده؛ بعد از شروع یک چت جدید، اینجا می‌تونی برگردی به گفتگوی قبلیت. 😊';
      historyItems.appendChild(empty);
      return;
    }
    [...savedChats].reverse().forEach((chat,index)=>{
      const button=document.createElement('button');
      button.type='button';
      button.className='qb-history-item';
      button.textContent='💬 '+chat.title;
      button.addEventListener('click',()=>{
        currentMessages=chat.messages.map(item=>({...item}));
        messages.innerHTML='';
        currentMessages.forEach(item=>appendMessage(item.text,item.kind,false));
        historyPanel.hidden=true;
        messages.scrollTop=messages.scrollHeight;
      });
      historyItems.appendChild(button);
    });
  }
  newChat.addEventListener('click',()=>{
    if(currentMessages.some(item=>item.kind==='user-message')){
      const first=currentMessages.find(item=>item.kind==='user-message');
      savedChats.push({title:first.text.slice(0,42),messages:currentMessages.map(item=>({...item}))});
    }
    currentMessages=[];
    messages.innerHTML=welcomeHTML;
    historyPanel.hidden=true;
    messages.scrollTop=0;
    input.value='';
    input.focus();
  });
  chatList.addEventListener('click',()=>{
    renderHistory();
    historyPanel.hidden=!historyPanel.hidden;
  });
  document.addEventListener('click',event=>{
    if(!historyPanel.hidden&&!historyPanel.contains(event.target)&&!chatList.contains(event.target)) historyPanel.hidden=true;
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'){
      if(!historyPanel.hidden) historyPanel.hidden=true;
      else if(panel.classList.contains('fullscreen')) setFullscreen(false);
      else setOpen(false);
    }
  });
})();