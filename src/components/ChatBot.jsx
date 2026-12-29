import React, { useEffect, useRef, useState } from 'react';
import { Bot, MessageCircle, Send, X } from 'lucide-react';

export default function ChatBot({ lands, globalHidePrices, onOpenLand, onShareLand }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: 'Hi! I am Nilam Assistant.\nAsk me to find a land, check your private prices, count available plots, or help you share site details.',
    },
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const buildReply = (query) => {
    const q = query.toLowerCase().trim();

    if (q.includes('how many') || q.includes('count') || q.includes('total')) {
      const avail = lands.filter((l) => (l.status || 'Available') === 'Available').length;
      const starred = lands.filter((l) => l.starred).length;
      return `You have ${lands.length} total land(s) stored:\n• ${avail} Available\n• ${starred} Starred\nAll sorted alphabetically A–Z!`;
    }

    if (q.includes('price') || q.includes('rate') || q.includes('cost')) {
      if (globalHidePrices) {
        return 'Prices are currently masked ("Hide Prices" is ON in the top bar). Turn it off or tap the eye icon on a land card to view private prices.';
      }
      if (lands.length === 0) return 'You have no lands saved yet. Tap "+ Add Land" to add one!';
      const lines = lands.map(
        (l) => `• ${l.name}: ${l.price ? l.price : 'Price not set'}`
      );
      return `Your Private Prices (only visible to you):\n${lines.join('\n')}`;
    }

    if (q.includes('share') || q.includes('whatsapp')) {
      return 'To share any site:\n1. Tap "Share Site Details" on any land card.\n2. Your private price is automatically removed.\n3. Tap "Share (With Photos)" or "WhatsApp Text" to send address, landmark photo, and site photos!';
    }

    if (q.includes('install') || q.includes('apk') || q.includes('phone') || q.includes('app')) {
      return 'To use Nilam like an app on your phone:\n• Open this page in Chrome/Safari on your phone and tap "Add to Home Screen".\n• Or build the APK from the included android/ folder (Android Studio or GitHub Actions).';
    }

    if (q.includes('star') || q.includes('favorite') || q.includes('fav')) {
      const favs = lands.filter((l) => l.starred);
      if (favs.length === 0) return 'No starred lands yet. Tap the star icon on any land card to favorite it!';
      return `Your Starred Lands:\n${favs.map((l) => `★ ${l.name} (${l.area || 'Site'})`).join('\n')}`;
    }

    // Search matching land by name, address, or landmark
    const matches = lands.filter(
      (l) =>
        (l.name || '').toLowerCase().includes(q) ||
        (l.address || '').toLowerCase().includes(q) ||
        (l.landmarkName || '').toLowerCase().includes(q) ||
        (l.area || '').toLowerCase().includes(q)
    );

    if (matches.length > 0) {
      const first = matches[0];
      return {
        text: `Found ${matches.length} matching site(s):\n• ${first.name}\n📍 ${first.address}${first.landmarkName ? `\n🚩 Landmark: ${first.landmarkName}` : ''}`,
        land: first,
      };
    }

    return 'Try asking:\n• "How many lands do I have?"\n• "Show my prices"\n• "Starred lands"\n• Or type a place/landmark name (e.g. "Aluva" or "Infopark")!';
  };

  const sendMessage = (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed) return;

    const userMsg = { id: Date.now(), sender: 'user', text: trimmed };
    const reply = buildReply(trimmed);
    const botMsg =
      typeof reply === 'string'
        ? { id: Date.now() + 1, sender: 'bot', text: reply }
        : { id: Date.now() + 1, sender: 'bot', text: reply.text, land: reply.land };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    if (textToSend === undefined) setInput('');
  };

  return (
    <>
      {open && (
        <div className="chatbot-panel" role="dialog" aria-label="Nilam Assistant">
          <div className="chatbot-header">
            <div className="chatbot-header-title">
              <Bot size={20} />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', lineHeight: 1.1 }}>
                  Nilam Assistant
                </div>
                <div style={{ fontSize: '0.72rem', opacity: 0.85, display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                  <span className="chatbot-dot" /> Live Site Helper
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{ color: '#FFFFFF', padding: 4 }}
              aria-label="Close chat"
            >
              <X size={18} />
            </button>
          </div>

          <div className="chatbot-messages">
            {messages.map((m) => (
              <div key={m.id} className={`chat-msg ${m.sender}`}>
                <div>{m.text}</div>
                {m.land && (
                  <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      style={{ padding: '4px 9px', fontSize: '0.75rem' }}
                      onClick={() => onOpenLand(m.land)}
                    >
                      View Site
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ padding: '4px 9px', fontSize: '0.75rem' }}
                      onClick={() => onShareLand(m.land)}
                    >
                      Share
                    </button>
                  </div>
                )}
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <div className="chatbot-chips">
            <button type="button" className="chat-chip" onClick={() => sendMessage('How many lands?')}>
              Count Lands
            </button>
            <button type="button" className="chat-chip" onClick={() => sendMessage('Show my prices')}>
              My Prices
            </button>
            <button type="button" className="chat-chip" onClick={() => sendMessage('Starred lands')}>
              ★ Starred
            </button>
            <button type="button" className="chat-chip" onClick={() => sendMessage('How to share?')}>
              How to Share
            </button>
          </div>

          <form
            className="chatbot-input-row"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <input
              type="text"
              placeholder="Ask about a land or price..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              style={{ padding: '9px 11px' }}
              aria-label="Send message"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        className="chatbot-launcher"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open Nilam live chat assistant"
        title="Nilam Live Assistant"
      >
        {open ? <X size={24} /> : <MessageCircle size={25} />}
      </button>
    </>
  );
}
