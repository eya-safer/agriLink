import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bot, X, Send, Sparkles, Leaf, Sprout, ArrowUpRight, LoaderCircle } from "lucide-react";
import { agrilinkImages } from "../../constants/images";

const suggestions = [
  "Why are my tomato leaves yellow?",
  "How should I irrigate my crops?",
  "What diseases affect olive trees?",
  "How can I improve my crop yield?"
];

function answerFor(question) {
  const text = question.toLowerCase();
  if (text.includes("tomato") || text.includes("yellow")) return "Yellow tomato leaves can be caused by overwatering, nutrient imbalance, or early disease. Check that the soil drains well, then inspect whether the yellowing starts on older or newer leaves. A photo and your watering schedule can help narrow it down.";
  if (text.includes("irrigat") || text.includes("water")) return "Water deeply near the root zone when the top few centimeters of soil feel dry. Early morning is usually best, and drip irrigation helps reduce evaporation. Adjust the schedule after checking soil moisture and the week’s forecast.";
  if (text.includes("olive") || text.includes("disease")) return "Olive trees can be affected by peacock spot, verticillium wilt, and olive fruit fly. Look for leaf spots, wilting, or damaged fruit, and check several areas of the orchard. Share a clear photo and location for more tailored guidance.";
  return "Start with a quick field check: note the crop stage, recent weather, soil moisture, and any visible changes. Small, regular observations help catch problems early. Tell me which crop and growing conditions you’re working with and I can suggest focused next steps.";
}

export default function AIChatWidget() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([{ role: "assistant", text: "Hello Ahmed! 👋\nHow can I help you today?" }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const openChat = () => setOpen(true);
    window.addEventListener("agrilink:open-chat", openChat);
    return () => window.removeEventListener("agrilink:open-chat", openChat);
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (open) window.setTimeout(() => inputRef.current?.focus(), 200);
  }, [open]);

  const sendMessage = (text = input) => {
    const question = text.trim();
    if (!question || loading) return;
    setMessages((current) => [...current, { role: "user", text: question }]);
    setInput("");
    setLoading(true);
    window.setTimeout(() => {
      setMessages((current) => [...current, { role: "assistant", text: answerFor(question) }]);
      setLoading(false);
    }, 850);
  };

  return (
    <>
      {!open && <button className="chat-launcher" onClick={() => setOpen(true)} aria-label="Open AgriLink AI assistant"><span className="launcher-spark"><Sparkles size={14} /></span><span className="launcher-icon"><Bot size={23} /></span><span className="launcher-label">Ask AgriLink AI</span><span className="launcher-online" /></button>}
      {open && <section className="chat-panel" aria-label="AgriLink AI chat">
        <header className="chat-header">
          <div className="chat-brand-icon"><img src={agrilinkImages.robot} alt="" /><span /></div>
          <div className="chat-header-copy"><strong>AgriLink AI</strong><small><span className="online-dot" /> Your farming assistant</small></div>
          <div className="chat-header-actions"><button title="Open AI assistant page" onClick={() => navigate(window.location.pathname.startsWith("/expert") ? "/expert/ai" : "/farmer/ai")}><ArrowUpRight size={17} /></button><button aria-label="Close chat" onClick={() => setOpen(false)}><X size={18} /></button></div>
        </header>
        <div className="chat-body" ref={listRef}>
          <div className="chat-date"><span /> TODAY <span /></div>
          <div className="chat-context"><Leaf size={13} /> Practical advice for your farm</div>
          {messages.map((message, index) => <div key={`${index}-${message.role}`} className={`chat-message ${message.role}`}>
            {message.role === "assistant" && <span className="message-avatar"><Sprout size={14} /></span>}
            <div className="message-bubble">{message.text.split("\n").map((line, i) => <span key={i}>{line}</span>)}<small>{index === 0 ? "Just now" : "Now"}</small></div>
          </div>)}
          {messages.length === 1 && <div className="suggestion-list">{suggestions.map((question) => <button key={question} onClick={() => sendMessage(question)}><span><Leaf size={13} /></span>{question}<ArrowUpRight size={13} /></button>)}</div>}
          {loading && <div className="chat-message assistant"><span className="message-avatar"><Sprout size={14} /></span><div className="typing-indicator"><i /><i /><i /></div></div>}
        </div>
        <form className="chat-composer" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
          <input ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask anything about agriculture..." aria-label="Your message" />
          <button type="submit" disabled={!input.trim() || loading} aria-label="Send message">{loading ? <LoaderCircle size={17} className="spin" /> : <Send size={17} />}</button>
        </form>
        <div className="chat-footnote"><span><span className="shield-check">✓</span> Powered by RAG</span><i /> Trusted sources</div>
      </section>}
    </>
  );
}
