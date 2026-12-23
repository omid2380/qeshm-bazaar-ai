(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const panel=byId('qbPanel'), launcher=byId('qbLauncher'), close=byId('qbClose');
  const minimize=byId('qbMinimize'), fullscreen=byId('qbFullscreen');
  const form=byId('qbForm'), input=byId('qbInput'), messages=byId('qbMessages');
  if(!panel||!launcher||!close||!minimize||!fullscreen||!form||!input||!messages) return;

  function setFullscreen(enabled){
    panel.classList.toggle('fullscreen',!!enabled);
    fullscreen.setAttribute('aria-label',enabled?'خروج از تمام صفحه':'تمام صفحه');
    fullscreen.title=enabled?'خروج از تمام صفحه':'تمام صفحه';
  }
  function setOpen(enabled){
    panel.classList.toggle('open',!!enabled);
    panel.setAttribute('aria-hidden',String(!enabled));
    launcher.setAttribute('aria-expanded',String(!!enabled));
    if(!enabled) setFullscreen(false);
    if(enabled) window.setTimeout(()=>input.focus(),180);
  }
  launcher.addEventListener('click',()=>setOpen(!panel.classList.contains('open')));
  close.addEventListener('click',()=>setOpen(false));
  minimize.addEventListener('click',()=>setOpen(false));
  fullscreen.addEventListener('click',()=>setFullscreen(!panel.classList.contains('fullscreen')));

  function addMessage(text,kind){
    const node=document.createElement('div');
    node.className=kind;
    node.textContent=text;
    messages.appendChild(node);
    messages.scrollTop=messages.scrollHeight;
    return node;
  }
  function send(text){
    const value=String(text||'').trim();
    if(!value) return;
    addMessage(value,'user-message');
    input.value='';
    const typing=addMessage('این نسخه هنوز به API هوش مصنوعی وصل نشده؛ فعلاً فقط پیش‌نمایش ظاهریه. 🧡','typing');
    messages.scrollTop=messages.scrollHeight;
  }
  form.addEventListener('submit',event=>{event.preventDefault();send(input.value);});
  document.querySelectorAll('.quick-actions button').forEach(button=>{
    button.addEventListener('click',()=>send(button.dataset.prompt||button.textContent));
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'){
      if(panel.classList.contains('fullscreen')) setFullscreen(false);
      else setOpen(false);
    }
  });
})();