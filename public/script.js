const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

// Store conversation history
let conversationHistory = [];

form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  // Add user message to UI and history
  appendMessage('user', userMessage);
  conversationHistory.push({ role: 'user', text: userMessage });
  input.value = '';

  // Add temporary "Thinking..." message
  const thinkingMsg = appendMessage('bot', 'Thinking...');

  try {
    // Send request to backend
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        conversation: conversationHistory
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    // Check if result exists
    if (data.result) {
      // Replace thinking message with AI response
      updateMessage(thinkingMsg, data.result);
      conversationHistory.push({ role: 'model', text: data.result });
    } else {
      updateMessage(thinkingMsg, 'Sorry, no response received.');
    }
  } catch (error) {
    console.error('Error:', error);
    updateMessage(thinkingMsg, 'Failed to get response from server.');
  }
});

function formatBotMessage(text) {
  // Convert markdown-style formatting to HTML
  let formatted = text
    // Convert ### headers to h3
    .replace(/### (.*?)(\n|$)/g, '<h3>$1</h3>')
    // Convert ** bold ** to <strong>
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    // Convert bullet points (* or -) to <li>
    .split('\n');

  let inList = false;
  let result = [];

  formatted.forEach((line) => {
    const trimmedLine = line.trim();

    // Check for bullet points
    if (trimmedLine.startsWith('* ') || trimmedLine.startsWith('- ')) {
      if (!inList) {
        result.push('<ul>');
        inList = true;
      }
      result.push(`<li>${trimmedLine.substring(2)}</li>`);
    } else if (trimmedLine.match(/^\d+\.\s/)) {
      // Numbered list
      if (!inList) {
        result.push('<ol>');
        inList = true;
      }
      result.push(`<li>${trimmedLine.replace(/^\d+\.\s/, '')}</li>`);
    } else {
      if (inList) {
        result.push(line.includes('<ul>') ? '</ul>' : '</ol>');
        inList = false;
      }
      if (trimmedLine) {
        result.push(line);
      }
    }
  });

  if (inList) {
    result.push('</ul>');
  }

  return result.join('\n');
}

function appendMessage(sender, text) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);

  if (sender === 'bot' && text !== 'Thinking...') {
    msg.innerHTML = formatBotMessage(text);
  } else {
    msg.textContent = text;
  }

  chatBox.appendChild(msg);
  chatBox.scrollTop = chatBox.scrollHeight;
  return msg; // Return the element for later updates
}

function updateMessage(messageElement, newText) {
  if (messageElement.classList.contains('bot')) {
    messageElement.innerHTML = formatBotMessage(newText);
  } else {
    messageElement.textContent = newText;
  }
  chatBox.scrollTop = chatBox.scrollHeight;
}
