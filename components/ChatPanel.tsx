import React, { useState, useEffect, useRef } from 'react';
import { getExplanation } from '../services/geminiService';
import ReactMarkdown from 'react-markdown';

const ChatPanel: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{role: 'user' | 'ai', text: string}[]>([
    { role: 'ai', text: '**Welcome to LIFESWARM** - An experimental tool for visualizing collective behavior and audience dynamics.\n\nThis simulation uses **Boids algorithm** to show how individual agents form emergent patterns - similar to how audiences respond collectively to cinema.\n\nEach color represents a different audience segment. Watch how they naturally cluster and separate!\n\n**Try:**\n- Enable camera to interact with hand gestures\n- Press R to rescatter\n- Adjust parameters to explore different behaviors\n\nAsk me anything about the simulation!' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsLoading(true);

    const response = await getExplanation(userMsg);
    
    setMessages(prev => [...prev, { role: 'ai', text: response }]);
    setIsLoading(false);
  };

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="absolute bottom-4 right-4 z-20 bg-teal-600 hover:bg-teal-500 text-black font-bold py-2 px-4 rounded shadow-lg transition-colors border border-teal-400 font-mono text-sm"
      >
        EXPLAIN SIMULATION
      </button>
    );
  }

  return (
    <div className="absolute bottom-4 right-4 z-20 w-96 h-[500px] bg-black/90 backdrop-blur-md border border-white/20 rounded flex flex-col font-mono text-sm shadow-2xl">
      <div className="flex justify-between items-center p-3 border-b border-white/10 bg-white/5">
        <span className="text-teal-400 font-bold">AI GUIDE</span>
        <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-white">✕</button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
             <div className={`max-w-[95%] p-3 rounded-lg ${msg.role === 'user' ? 'bg-teal-900/50 text-teal-100 border border-teal-700' : 'bg-gray-800/60 text-gray-200 border border-gray-700'}`}>
               {msg.role === 'ai' ? (
                 <ReactMarkdown 
                    components={{
                        strong: ({node, ...props}) => <span className="font-bold text-teal-300" {...props} />,
                        ul: ({node, ...props}) => <ul className="list-disc ml-4 space-y-1 my-2" {...props} />,
                        li: ({node, ...props}) => <li className="text-gray-300" {...props} />,
                        p: ({node, ...props}) => <p className="mb-2 last:mb-0 leading-relaxed" {...props} />
                    }}
                 >
                   {msg.text}
                 </ReactMarkdown>
               ) : (
                 msg.text
               )}
             </div>
          </div>
        ))}
        {isLoading && (
            <div className="flex items-center space-x-2 text-xs text-teal-500/80 p-2 animate-pulse">
                <div className="w-2 h-2 bg-teal-500 rounded-full"></div>
                <span>Computing explanation...</span>
            </div>
        )}
      </div>

      <div className="p-3 border-t border-white/10 flex gap-2 bg-black/40">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Ask a question..."
          className="flex-1 bg-gray-900/50 border border-gray-600 rounded px-3 py-2 text-white focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 transition-all placeholder-gray-500"
        />
        <button 
          onClick={handleSend}
          disabled={isLoading}
          className="bg-teal-700 hover:bg-teal-600 text-white px-4 py-2 rounded font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          →
        </button>
      </div>
    </div>
  );
};

export default ChatPanel;