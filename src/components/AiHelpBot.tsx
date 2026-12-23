import { useState } from 'react';
import {
  Bot,
  ChevronDown,
  ChevronUp,
  Info,
  Send,
  Sparkles,
  Terminal,
} from 'lucide-react';
import type { ChatMessage, MoveItem, MovesValidationResult } from '../types/game';
import { askAiHelpBot, isClientAiKeyConfigured } from '../utils/aiClient';
import { generateRulesetDescription } from '../utils/gameEngine';

interface AiHelpBotProps {
  moves: MoveItem[];
  validation: MovesValidationResult;
}

let chatMsgSeq = 0;
function makeChatMessage(
  role: ChatMessage['role'],
  content: string,
  isError?: boolean
): ChatMessage {
  chatMsgSeq += 1;
  return {
    id: `${role}-${chatMsgSeq}`,
    role,
    content,
    timestamp: chatMsgSeq,
    isError,
  };
}

export function AiHelpBot({ moves, validation }: AiHelpBotProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [notConfigured, setNotConfigured] = useState(false);
  const [showRulesPreview, setShowRulesPreview] = useState(false);

  const rulesetDescription = generateRulesetDescription(moves);
  const hasClientKey = isClientAiKeyConfigured();

  const osirisMove = moves.find(
    (m) => m.name.trim().toLowerCase() === 'osiris'
  );
  const sampleTarget = osirisMove?.name || moves[moves.length - 1]?.name || 'Scissors';
  const moveA = moves[1]?.name || 'Paper';
  const moveB = moves[0]?.name || 'Rock';

  const quickQuestions = [
    `What beats ${sampleTarget}?`,
    `Does ${moveA} beat ${moveB}?`,
    'Explain the circular win formula for this ruleset.',
  ];

  async function handleSend(questionText?: string) {
    const trimmed = (questionText ?? input).trim();
    if (!trimmed || isLoading) return;

    const userMsg = makeChatMessage('user', trimmed);

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!questionText) setInput('');
    setIsLoading(true);

    const res = await askAiHelpBot(messages, trimmed, moves);
    setIsLoading(false);

    if (!res.configured) {
      setNotConfigured(true);
      setMessages((prev) => [
        ...prev,
        makeChatMessage(
          'assistant',
          'AI provider is not configured. See the setup instructions below to connect an API key via VITE_AI_API_KEY (local dev) or Vercel serverless /api/chat (production).',
          true
        ),
      ]);
      return;
    }

    if (res.error) {
      setMessages((prev) => [
        ...prev,
        makeChatMessage('assistant', `Error: ${res.error}`, true),
      ]);
      return;
    }

    setNotConfigured(false);
    setMessages((prev) => [
      ...prev,
      makeChatMessage('assistant', res.reply ?? ''),
    ]);
  }

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 flex flex-col h-[580px]">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center text-indigo-400">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              AI Rules Assistant
            </h2>
            <p className="text-[11px] text-slate-400">
              Synced with {moves.length} active move
              {moves.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        <span
          className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
            hasClientKey
              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
              : notConfigured
                ? 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                : 'bg-slate-800 text-slate-300 border-slate-700'
          }`}
        >
          {hasClientKey
            ? 'VITE_AI_API_KEY Ready'
            : notConfigured
              ? 'Setup Required'
              : 'Auto (/api/chat)'}
        </span>
      </div>

      {/* Collapsible Dynamic Ruleset Context */}
      <div className="border-b border-slate-800/80 bg-slate-950/50">
        <button
          type="button"
          onClick={() => setShowRulesPreview((prev) => !prev)}
          className="w-full px-4 py-2 flex items-center justify-between text-xs text-slate-300 hover:bg-slate-900/60 transition-colors"
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            Dynamic Ruleset Prompt ({validation.isValid ? 'Valid' : 'Invalid'})
          </span>
          {showRulesPreview ? (
            <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          )}
        </button>
        {showRulesPreview && (
          <pre className="px-4 pb-3 text-[11px] font-mono text-slate-300 whitespace-pre-wrap max-h-40 overflow-y-auto leading-relaxed">
            {rulesetDescription}
          </pre>
        )}
      </div>

      {/* Setup Banner if not configured */}
      {notConfigured && (
        <div className="m-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs space-y-2">
          <div className="flex items-center gap-2 font-semibold text-amber-300">
            <Terminal className="w-4 h-4 shrink-0" />
            <span>AI Provider Not Configured</span>
          </div>
          <p className="text-amber-100/90 leading-relaxed">
            To enable live AI answers without exposing secrets in production:
          </p>
          <ul className="list-disc list-inside text-[11px] text-amber-200/85 space-y-1">
            <li>
              <strong>Local Dev:</strong> Add{' '}
              <code className="bg-slate-950/60 px-1 py-0.5 rounded">
                VITE_AI_API_KEY=...
              </code>{' '}
              to <code className="bg-slate-950/60 px-1 py-0.5 rounded">.env.local</code>{' '}
              and restart Vite.
            </li>
            <li>
              <strong>Vercel Production:</strong> Set{' '}
              <code className="bg-slate-950/60 px-1 py-0.5 rounded">
                AI_API_KEY
              </code>{' '}
              in Vercel Environment Variables; requests automatically route
              through <code className="bg-slate-950/60 px-1 py-0.5 rounded">/api/chat</code>.
            </li>
          </ul>
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-3 space-y-3">
            <Info className="w-6 h-6 text-slate-500" />
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-300">
                Ask about any matchup in the active ruleset
              </p>
              <p className="text-[11px] text-slate-400">
                The assistant automatically receives your latest move order and
                win/loss table.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-1.5 pt-1">
              {quickQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSend(q)}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700/70 transition-colors text-left"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white'
                    : msg.isError
                      ? 'bg-amber-500/10 border border-amber-500/30 text-amber-200'
                      : 'bg-slate-800/90 border border-slate-700/70 text-slate-200'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))
        )}

        {isLoading && (
          <div className="flex justify-start">
            <div className="rounded-xl px-3.5 py-2.5 text-xs bg-slate-800/90 border border-slate-700/70 text-slate-400 animate-pulse">
              Analyzing current ruleset…
            </div>
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="p-3 border-t border-slate-800 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask e.g. "What beats ${sampleTarget}?"`}
          aria-label="Ask AI Rules Assistant"
          className="flex-1 min-w-0 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/40"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="p-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors"
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
