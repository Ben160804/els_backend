import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Loader2, Sparkles } from 'lucide-react';
import { useStore } from '../store/useStore';
import MessageBubble from './MessageBubble';

export default function ChatInterface() {
  const { messages, sendQuery, isLoading } = useStore();
  const [input, setInput] = useState('');
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const query = input.trim();
    setInput('');
    await sendQuery(query);
  };

  const suggestions = [
    'Show failed login attempts last 24 hours',
    'Find high severity alerts from agent vbox',
    'Get malware detections with rule.level > 10',
    'Show sudo events from last week',
  ];

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 h-[calc(100vh-88px)] flex flex-col">
      {/* Messages Area */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto mb-6 space-y-4 scroll-smooth"
      >
        <AnimatePresence initial={false}>
          {messages.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-center h-full"
            >
              <div className="text-center space-y-6">
                <motion.div
                  animate={{
                    scale: [1, 1.1, 1],
                    rotate: [0, 5, -5, 0],
                  }}
                  transition={{
                    duration: 4,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="w-20 h-20 bg-gradient-to-br from-red-500 to-orange-500 rounded-2xl flex items-center justify-center mx-auto"
                >
                  <Sparkles className="w-10 h-10 text-white" />
                </motion.div>
                
                <div>
                  <h2 className="text-2xl font-bold text-white mb-2">
                    Ready to Query
                  </h2>
                  <p className="text-gray-400 max-w-md mx-auto">
                    Ask anything about your security data in natural language
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 max-w-2xl mx-auto">
                  {suggestions.map((suggestion, index) => (
                    <motion.button
                      key={index}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      onClick={() => setInput(suggestion)}
                      className="glass-hover p-4 rounded-xl text-left text-sm text-gray-300"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <div className="flex items-start gap-2">
                        <div className="w-6 h-6 bg-gradient-to-br from-red-500 to-orange-500 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {index + 1}
                        </div>
                        <span>{suggestion}</span>
                      </div>
                    </motion.button>
                  ))}
                </div>
              </div>
            </motion.div>
          ) : (
            messages.map((message, index) => (
              <MessageBubble key={index} message={message} index={index} />
            ))
          )}
        </AnimatePresence>

        {/* Loading Indicator */}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 glass rounded-2xl p-4 w-fit"
          >
            <Loader2 className="w-5 h-5 text-red-400 animate-spin" />
            <span className="text-gray-300">Analyzing query...</span>
          </motion.div>
        )}
      </div>

      {/* Input Area */}
      <motion.form
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        onSubmit={handleSubmit}
        className="glass rounded-2xl p-4 border-2 border-white/10 focus-within:border-red-500/50 transition-colors"
      >
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder="Ask anything about your security data..."
              className="w-full bg-transparent text-white placeholder-gray-500 resize-none focus:outline-none"
              rows={1}
              style={{
                minHeight: '24px',
                maxHeight: '120px',
              }}
              disabled={isLoading}
            />
          </div>

          <motion.button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="btn-primary px-4 py-2"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </motion.button>
        </div>

        <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/5">
          <div className="text-xs text-gray-500">
            Press <kbd className="px-2 py-1 bg-white/5 rounded">Enter</kbd> to send, 
            <kbd className="px-2 py-1 bg-white/5 rounded ml-1">Shift + Enter</kbd> for new line
          </div>
          <div className="text-xs text-gray-500">
            {input.length} / 500
          </div>
        </div>
      </motion.form>
    </div>
  );
}
