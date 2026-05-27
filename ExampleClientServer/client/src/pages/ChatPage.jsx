import React, { useState, useRef, useEffect } from 'react';
import { api } from '../api';

const SUGGESTIONS = [
  'מה אכלתי היום?',
  'כמה קלוריות צרכתי השבוע?',
  'איך הייתה השינה שלי?',
  'תנתח את הפעילות הגופנית שלי',
  'תן לי המלצות לתזונה טובה יותר',
];

function ChatPage({ date }) {
  const [history, setHistory] = useState([
    {
      role: 'assistant',
      text: 'שלום! אני HealthAI, העוזר הבריאותי האישי שלך 💪\nאני יכול לנתח את נתוני הבריאות שלך, לזהות מגמות, ולתת המלצות מותאמות אישית.\nמה תרצה לדעת היום?',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history, loading]);

  const send = async (text) => {
    const userText = text || input.trim();
    if (!userText || loading) return;

    const newHistory = [...history, { role: 'user', text: userText }];
    setHistory(newHistory);
    setInput('');
    setLoading(true);

    try {
      const { text: assistantText } = await api.chat(newHistory, date);
      setHistory([...newHistory, { role: 'assistant', text: assistantText }]);
    } catch (err) {
      setHistory([
        ...newHistory,
        { role: 'assistant', text: 'אירעה שגיאה. בדוק שה-ANTHROPIC_API_KEY מוגדר בשרת.' },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const handleExport = async () => {
    setExportLoading(true);
    try {
      await api.exportToNotebookLM(date, 7);
    } finally {
      setExportLoading(false);
    }
  };

  return (
    <div className="chat-page">
      <div className="chat-header-bar">
        <div className="chat-header-info">
          <div className="chat-avatar">AI</div>
          <div>
            <h2>HealthAI</h2>
            <span className="chat-status">מנותח נתוני בריאות עם Claude</span>
          </div>
        </div>
        <button
          className="btn btn-notebooklm"
          onClick={handleExport}
          disabled={exportLoading}
          title="ייצא דו״ח שבועי ל-NotebookLM"
        >
          {exportLoading ? '⏳' : '🎙️'} {exportLoading ? 'מכין...' : 'ייצא ל-NotebookLM'}
        </button>
      </div>

      <div className="chat-notebooklm-hint">
        <span>💡</span>
        <span>
          לחץ על <strong>ייצא ל-NotebookLM</strong> כדי ליצור דו״ח שבועי — העלה אותו ל-
          <a href="https://notebooklm.google.com" target="_blank" rel="noopener noreferrer">
            NotebookLM
          </a>{' '}
          ותקבל פודקאסט אודיו על הבריאות שלך!
        </span>
      </div>

      <div className="chat-messages">
        {history.map((msg, i) => (
          <div key={i} className={`chat-message ${msg.role}`}>
            {msg.role === 'assistant' && <div className="chat-bubble-avatar">AI</div>}
            <div className="chat-bubble">
              {msg.text.split('\n').map((line, j) => (
                <span key={j}>
                  {line}
                  {j < msg.text.split('\n').length - 1 && <br />}
                </span>
              ))}
            </div>
          </div>
        ))}

        {loading && (
          <div className="chat-message assistant">
            <div className="chat-bubble-avatar">AI</div>
            <div className="chat-bubble chat-thinking">
              <span className="dot" />
              <span className="dot" />
              <span className="dot" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="chat-suggestions">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            className="suggestion-chip"
            onClick={() => send(s)}
            disabled={loading}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="chat-input-row">
        <textarea
          ref={inputRef}
          className="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="שאל אותי על הבריאות שלך..."
          rows={1}
          disabled={loading}
        />
        <button
          className="chat-send-btn"
          onClick={() => send()}
          disabled={loading || !input.trim()}
        >
          &#8592;
        </button>
      </div>
    </div>
  );
}

export default ChatPage;
