import React, { useState, useRef, useEffect } from 'react';
import { Send, User, Sparkles, Loader2, Bot } from 'lucide-react';
import { chatWithDermAI } from '../services/geminiService';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface Message {
  role: 'user' | 'bot';
  content: string;
}

export default function ChatbotDrawer() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'bot', content: 'Hello! I am DermAI, your skincare assistant. How can I help you with your routine today?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const response = await chatWithDermAI(userMessage);
      setMessages(prev => [...prev, { role: 'bot', content: response || 'I am sorry, I am having trouble connecting.' }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'bot', content: 'Sorry, I encountered an error. Please try again.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
      <div className="bg-teal-600 p-6 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30">
            <Bot size={24} />
          </div>
          <div>
            <h3 className="font-bold">DermAI Assistant</h3>
            <p className="text-[10px] uppercase tracking-widest opacity-80 font-semibold">Always Online</p>
          </div>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/30">
        {messages.map((m, idx) => (
          <motion.div 
            key={idx}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "flex gap-3 max-w-[85%]",
              m.role === 'user' ? "ml-auto flex-row-reverse" : ""
            )}
          >
            <div className={cn(
              "h-8 w-8 rounded-full shrink-0 flex items-center justify-center text-white",
              m.role === 'bot' ? "bg-teal-600" : "bg-slate-800"
            )}>
              {m.role === 'bot' ? <Sparkles size={14} /> : <User size={14} />}
            </div>
            <div className={cn(
              "rounded-2xl px-4 py-2.5 text-sm shadow-sm",
              m.role === 'bot' 
                ? "bg-white text-slate-800 rounded-tl-none border border-slate-100" 
                : "bg-teal-600 text-white rounded-tr-none"
            )}>
              {m.content}
            </div>
          </motion.div>
        ))}
        {isLoading && (
          <div className="flex gap-3 max-w-[85%]">
            <div className="h-8 w-8 rounded-full bg-teal-600 shrink-0 flex items-center justify-center text-white">
              <Sparkles size={14} />
            </div>
            <div className="bg-white border border-slate-100 rounded-2xl rounded-tl-none px-4 py-2.5 shadow-sm">
               <Loader2 className="animate-spin text-teal-600" size={16} />
            </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-slate-100 bg-white">
        <div className="flex items-center gap-2 bg-slate-50 rounded-2xl p-2 pl-4 border border-slate-200">
           <input 
             type="text" 
             value={input}
             onChange={(e) => setInput(e.target.value)}
             onKeyDown={(e) => e.key === 'Enter' && handleSend()}
             placeholder="Ask about acne, dry skin, products..."
             className="flex-1 bg-transparent border-none text-sm focus:outline-none placeholder:text-slate-400"
           />
           <button 
             onClick={handleSend}
             disabled={!input.trim() || isLoading}
             className="h-10 w-10 flex items-center justify-center rounded-xl bg-teal-600 text-white shadow-md active:scale-95 transition-all disabled:opacity-50 disabled:grayscale"
           >
             <Send size={18} />
           </button>
        </div>
        <p className="text-[10px] text-center text-slate-400 mt-3">
          Our AI advisor provides suggestions, not medical diagnoses.
        </p>
      </div>
    </div>
  );
}
