(() => {
  const panel = document.getElementById('qbPanel');
  const launcher = document.getElementById('qbLauncher');
  const close = document.getElementById('qbClose');
  const minimize = document.getElementById('qbMinimize');
  const fullscreen = document.getElementById('qbFullscreen');
  const form = document.getElementById('qbForm');
  const input = document.getElementById('qbInput');
  const messages = document.getElementById('qbMessages');

  function setOpen(open) {
    panel.classList.toggle('open', open);
    panel.setAttribute('aria-hidden', String(!open));
    if (!open) setFullscreen(false);
    if (open) window.setTimeout(() => input.focus(), 220);
  }
  function setFullscreen(enabled) {
    panel.classList.toggle('fullscreen', enabled);
    fullscreen.setAttribute('aria-label', enabled ? 'خروج از تمام صفحه' : 'تمام صفحه');
    fullscreen.title = enabled ? 'خروج از تمام صفحه' : 'تمام صفحه';
  }
  launcher.addEventListener('click', () => setOpen(!panel.classList.contains('open')));
  close.addEventListener('click', () => setOpen(false));
  minimize.addEventListener('click', () => setOpen(false));
  fullscreen.addEventListener('click', () => setFullscreen(!panel.classList.contains('fullscreen')));

  function appendUserMessage(text) {
    const node = document.createElement('div');
    node.className = 'user-message';
    node.textContent = text;
    messages.appendChild(node);
    messages.scrollTop = messages.scrollHeight;
  }

  function send(text) {
    const value = (text || '').trim();
    if (!value) return;
    appendUserMessage(value);
    input.value = '';
    // مرحله فعلی فقط رابط کاربری است؛ در مرحله بعد این قسمت به API امن متصل می‌شود.
    const typing = document.createElement('div');
    typing.className = 'typing';
    typing.textContent = 'دستیار داره آماده می‌شه... 🧡';
    messages.appendChild(typing);
    messages.scrollTop = messages.scrollHeight;
    window.setTimeout(() => {
      typing.remove();
      const reply = document.createElement('article');
      reply.className = 'message bot-message';
      const avatar = document.createElement('div');
      avatar.className = 'message-avatar';
      avatar.textContent = '🤖';
      const bubble = document.createElement('div');
      bubble.className = 'bubble';
      bubble.textContent = 'ظاهر گفتگو آماده‌ست! به‌زودی با اتصال API می‌تونم محصولات واقعی قشم بازار رو برات پیدا کنم. 🛍️';
      reply.append(avatar, bubble);
      messages.appendChild(reply);
      messages.scrollTop = messages.scrollHeight;
    }, 650);
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    send(input.value);
  });
  document.querySelectorAll('.quick-actions button').forEach(button => {
    button.addEventListener('click', () => send(button.dataset.prompt || button.textContent));
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (panel.classList.contains('fullscreen')) setFullscreen(false);
      else setOpen(false);
    }
  });
})();