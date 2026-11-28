import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bot, X, Send, Sparkles, Leaf, Sprout, ArrowUpRight, LoaderCircle } from "lucide-react";
import { agrilinkImages } from "../../constants/images";
import { api } from "../../services/api";

const suggestions = [
  "Why are my tomato leaves yellow?",
  "How should I irrigate my crops?",
  "What diseases affect olive trees?",
  "How can I improve my crop yield?"
];

export default function AIChatWidget() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([{ role: "assistant", text: "Hello Ahmed! 👋\nHow can I help you today?" }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const [conversationId, setConversationId] = useState(null);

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

  useEffect(() => {
    if (!open) return undefined;
    const role = window.location.pathname.startsWith("/expert") ? "expert" : "farmer";
    setConversationId(null);
    setMessages([{ role: "assistant", text: role === "expert"
      ? "Hello! Ask me about agricultural analysis and diagnostics."
      : "Hello! 👋\nHow can I help you today?" }]);
    api.get(`/${role}/agent/conversations`)
      .then(({ data }) => {
        const latest = data.data?.[0];
        if (!latest) return undefined;
        setConversationId(latest._id);
        return api.get(`/${role}/agent/conversations/${latest._id}`);
      })
      .then((response) => {
        if (!response?.data?.data?.messages) return;
        const history = response.data.data.messages.map((message) => ({
          role: message.senderRole === "ai" ? "assistant" : "user",
          text: message.content,
          sources: message.sources || []
        }));
        if (history.length) setMessages(history);
      })
      .catch(() => {});
    return undefined;
  }, [open]);

  const sendMessage = async (text = input) => {
    const question = text.trim();
    if (!question || loading) return;
    setMessages((current) => [...current, { role: "user", text: question }]);
    setInput("");
    setLoading(true);
    const role = window.location.pathname.startsWith("/expert") ? "expert" : "farmer";
    try {
      const { data } = await api.post(`/${role}/agent/chat`, {
        question,
        ...(conversationId ? { conversationId } : {})
      }, { timeout: 120000 });
      setConversationId(data.data.conversationId);
      setMessages((current) => [...current, {
        role: "assistant",
        text: data.data.answer,
        sources: data.data.sources || []
      }]);
    } catch (requestError) {
      const message = requestError.response?.data?.error?.message
        || "Unable to contact AgriLink AI. Please try again.";
      setMessages((current) => [...current, { role: "assistant", text: message, isError: true }]);
    } finally {
      setLoading(false);
    }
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
            <div className={`message-bubble${message.isError ? " message-error" : ""}`}>
              {message.text.split("\n").map((line, i) => <span key={i}>{line}</span>)}
              {message.sources?.length > 0 && <div className="chat-sources">
                <b>Sources</b>
                {message.sources.map((source, sourceIndex) => <span key={`${source.title}-${sourceIndex}`}>
                  {source.title}
                  {source.page_start ? ` — p. ${source.page_start}${source.page_end && source.page_end !== source.page_start ? `-${source.page_end}` : ""}` : ""}
                </span>)}
              </div>}
              <small>{index === 0 ? "Just now" : "Now"}</small>
            </div>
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
