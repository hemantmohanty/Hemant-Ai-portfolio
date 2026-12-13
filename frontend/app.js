let chatHistory = [];

const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const feed = document.getElementById('messages-feed');
const welcome = document.getElementById('welcome-screen');
const container = document.getElementById('chat-container');
const newChatBtn = document.getElementById('new-chat-btn');

function createAssistantBubble() {
  const wrapper = document.createElement('div');
  wrapper.className = 'flex items-start gap-3';
  wrapper.innerHTML = `
    <img 
      src="./hemant.jpg" 
      alt="Hemant" 
      class="w-7 h-7 rounded-full object-cover border border-[#3c4043] shrink-0 mt-0.5"
    />
    <div class="prose text-sm text-[#e3e3e3] leading-relaxed flex-1"><span class="animate-pulse text-[#9aa0a6]">✦ Thinking...</span></div>
  `;
  feed.appendChild(wrapper);
  container.scrollTop = container.scrollHeight;
  return wrapper.querySelector('.prose');
}

function appendUserMessage(text) {
  welcome.classList.add('hidden');
  feed.classList.remove('hidden');

  const wrapper = document.createElement('div');
  wrapper.className = 'flex justify-end';
  wrapper.innerHTML = `<div class="bg-[#282a2c] text-[#e3e3e3] px-4 py-2.5 rounded-2xl rounded-tr-sm max-w-[80%] text-sm leading-relaxed"></div>`;
  wrapper.firstElementChild.textContent = text;
  feed.appendChild(wrapper);
  container.scrollTop = container.scrollHeight;
}

async function handleSend(messageText) {
  const trimmed = messageText.trim();
  if (!trimmed) return;

  appendUserMessage(trimmed);
  input.value = '';
  input.disabled = true;
  sendBtn.disabled = true;

  const bubble = createAssistantBubble();
  let fullReply = '';

  try {
    const res = await fetch('/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: trimmed, history: chatHistory }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.detail || `HTTP ${res.status}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      fullReply += decoder.decode(value, { stream: true });
      bubble.innerHTML = marked.parse(fullReply);
      container.scrollTop = container.scrollHeight;
    }

    chatHistory.push({ role: 'user', content: trimmed });
    chatHistory.push({ role: 'assistant', content: fullReply });
  } catch (err) {
    bubble.textContent = `Error: ${err.message || 'Could not reach backend server.'}`;
  } finally {
    input.disabled = false;
    sendBtn.disabled = false;
    input.focus();
  }
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  handleSend(input.value);
});

document.querySelectorAll('.suggestion-chip').forEach((chip) => {
  chip.addEventListener('click', () => handleSend(chip.dataset.prompt));
});

newChatBtn.addEventListener('click', () => {
  chatHistory = [];
  feed.innerHTML = '';
  feed.classList.add('hidden');
  welcome.classList.remove('hidden');
});