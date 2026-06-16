import React, { useState } from "react";
import { BOQ, User } from "../types";
import { Sparkles, Send, Brain, ShieldAlert, CheckCircle2, RefreshCw, MessageSquare, Bot } from "lucide-react";

interface AIQueryPanelProps {
  currentUser: User;
  currentBoq: BOQ | null;
}

interface Message {
  sender: "user" | "gemini";
  text: string;
  timestamp: string;
}

export default function AIQueryPanel({ currentUser, currentBoq }: AIQueryPanelProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: "gemini",
      text: `Hello ${currentUser.name}! I am your **Gemini AI Quantity Surveying Assistant**. 

I can help clarify engineering details, estimate structural rates, verify compliance specifications, or explain line codes inside your active bills of quantities.

**Try asking me things like:**
* *"What is a reasonable rate inside Sudan or East Africa for excavating standard footings?"*
* *"Explain the requirement for Item 1.5 (0.35mm corrugated sheets) in simple guidelines."*
* *"Give me a professional material procurement checklist based on Lot 1."*`,
      timestamp: new Date().toLocaleTimeString()
    }
  ]);

  const [inputPrompt, setInputPrompt] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  // Quick prompt suggestions
  const SUGGESTED_PROMPTS = [
    { label: "Suggest Excavation Rates", value: "What is a reasonable unit rate for manual vs excavations in Sudan SDG per PC?" },
    { label: "Explain Item 1.6 Specifications", value: "What does item 1.6 represent? Detail the expand metal wall supported by RHS 60x30x3mm specifications." },
    { label: "Checklist for Lot 1.2 Columns", value: "Give me an engineering site inspection checklist for installing steel columns RHS 80x40x3mm with anti-rust." }
  ];

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMsg: Message = {
      sender: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString()
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputPrompt("");
    setIsTyping(true);

    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: textToSend,
          contextItems: currentBoq ? currentBoq.items : null
        })
      });

      if (res.ok) {
        const data = await res.json();
        const geminiMsg: Message = {
          sender: "gemini",
          text: data.answer,
          timestamp: new Date().toLocaleTimeString()
        };
        setMessages((prev) => [...prev, geminiMsg]);
      } else {
        throw new Error("API call returned failure");
      }
    } catch (e) {
      const errorMsg: Message = {
        sender: "gemini",
        text: "I encountered an error connecting to my Gemini models. Please check if you have specified a valid **GEMINI_API_KEY** in **Settings > Secrets** to enable live AI operations.",
        timestamp: new Date().toLocaleTimeString()
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      
      {/* Page Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2 uppercase tracking-tight">
            <Bot className="w-6 h-6 text-amber-500" />
            Gemini Copilot Estimator
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Prompt real-time structural audits, unit rate guidelines, and construction specification advice.
          </p>
        </div>

        {currentBoq && (
          <div className="text-right text-xs">
            <p className="font-bold text-slate-400">CONTEXT ACTIVE:</p>
            <p className="font-bold text-amber-800 max-w-sm shrink-1 line-clamp-1 truncate font-mono">{currentBoq.name}</p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-stretch min-h-[550px]">
        
        {/* Suggestion Sidebar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 lg:col-span-1 h-fit">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 uppercase tracking-wider">
            <Brain className="w-4 h-4 text-amber-500" />
            <span>Surveyor Suggestions</span>
          </div>
          
          <p className="text-xs text-slate-500 leading-relaxed">
            Click any construction advisory template below to instantly load and run a target prompt:
          </p>

          <div className="space-y-2.5">
            {SUGGESTED_PROMPTS.map((p, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(p.value)}
                className="w-full text-left p-3 rounded-xl border border-slate-150 hover:border-amber-500/40 hover:shadow-xs text-xs font-semibold bg-slate-50 text-slate-650 hover:text-slate-900 hover:bg-slate-100 transition-all cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100 text-[10px] text-slate-400 space-y-1">
            <p className="font-bold text-slate-500">Contextual Access:</p>
            <p className="leading-relaxed">Gemini reads items from the structural spreadsheet to give contextual feedback on specifications and rates.</p>
          </div>
        </div>

        {/* Chat Thread */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-between lg:col-span-3 min-h-[500px]">
          
          {/* Messages block */}
          <div className="space-y-4 flex-1 overflow-y-auto pr-2 max-h-[420px] mb-4">
            {messages.map((m, idx) => (
              <div 
                key={idx}
                className={`flex gap-3 max-w-2xl ${
                  m.sender === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
                }`}
              >
                {/* Avatar */}
                <div className={`h-8 w-8 rounded-full shrink-0 flex items-center justify-center font-bold text-xs select-none ${
                  m.sender === "user" 
                    ? "bg-amber-100 text-amber-800 border border-amber-200" 
                    : "bg-slate-100 text-slate-700"
                }`}>
                  {m.sender === "user" ? "U" : <Sparkles className="w-4 h-4 text-amber-500" />}
                </div>

                {/* Bubble */}
                <div className={`p-4 rounded-2xl text-xs leading-relaxed space-y-1 ${
                  m.sender === "user" 
                    ? "bg-amber-50 border border-amber-100 text-amber-950 rounded-tr-none" 
                    : "bg-slate-50 text-slate-800 border border-slate-150 rounded-tl-none whitespace-pre-line"
                }`}>
                  <p className="font-medium whitespace-pre-wrap">{m.text}</p>
                  <span className={`block text-[9px] text-right pt-1.5 text-slate-400`}>
                    {m.timestamp}
                  </span>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex gap-3 mr-auto">
                <div className="h-8 w-8 rounded-full bg-slate-100 text-amber-500 shrink-0 flex items-center justify-center font-bold text-xs">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-150 text-xs text-slate-500 rounded-tl-none flex items-center gap-2">
                  <span className="font-bold">Gemini is structuring your estimation...</span>
                </div>
              </div>
            )}
          </div>

          {/* Form input line */}
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(inputPrompt);
            }} 
            className="flex gap-3 pt-3 border-t border-slate-100"
          >
            <input
              type="text"
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              placeholder="Ask anything about Sudan rates, steel specifications, anti-rust paints..."
              className="px-4 py-3 border border-slate-205 focus:outline-none focus:ring-2 focus:ring-amber-500/50 rounded-2xl text-xs text-slate-900 font-medium w-full bg-slate-50 hover:bg-slate-100 transition-all"
            />
            <button
              type="submit"
              className="p-3 bg-amber-500 hover:bg-amber-400 text-black rounded-2xl shadow hover:translate-y-[-1px] transition-all flex items-center justify-center cursor-pointer shrink-0 font-extrabold"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

        </div>

      </div>

    </div>
  );
}
