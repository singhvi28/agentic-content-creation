import React, { useState } from 'react';
import { ThumbsUp, MessageSquare, Repeat, Send, Globe } from 'lucide-react';
import { calculateCompliance } from '../../../utils/compliance';

interface LinkedInPreviewProps {
  text: string;
}

export const LinkedInPreview: React.FC<LinkedInPreviewProps> = ({ text }) => {
  const [expanded, setExpanded] = useState(false);
  const compliance = calculateCompliance(text, 'linkedin');

  // Split hook / first few lines for LinkedIn "see more" preview
  const lines = (text || '').split('\n');
  const hookLines = lines.slice(0, 3).join('\n');
  const hasMore = lines.length > 3 || (text && text.length > 200);

  return (
    <div className="max-w-xl mx-auto py-2">
      <div className="flex items-center justify-between px-2 mb-2">
        <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
          LinkedIn Feed Simulator
        </span>
        <span className={`text-xs font-mono font-medium ${compliance.isOverLimit ? 'text-rose-400' : 'text-zinc-400'}`}>
          {compliance.chars.toLocaleString()} / 1,300 chars
        </span>
      </div>

      <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800/80 shadow-xl space-y-4">
        {/* Author Header */}
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-base shadow-md">
            AC
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
              Agentic Creator
              <span className="text-xs font-normal text-zinc-500">· 1st</span>
            </h4>
            <p className="text-xs text-zinc-400 truncate">
              Head of AI Engineering & Content Optimization | LLMs & Bandits
            </p>
            <div className="flex items-center gap-1 text-[11px] text-zinc-500 mt-0.5">
              <span>Just now</span>
              <span>•</span>
              <Globe className="w-3 h-3" />
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="text-sm text-zinc-200 whitespace-pre-wrap leading-relaxed">
          {expanded || !hasMore ? text : hookLines}
          {!expanded && hasMore && (
            <button
              onClick={() => setExpanded(true)}
              className="text-zinc-400 hover:text-blue-400 font-medium ml-1 cursor-pointer transition-colors"
            >
              ...see more
            </button>
          )}
        </div>

        {/* Social Counter */}
        <div className="flex items-center justify-between text-xs text-zinc-500 pt-3 border-t border-zinc-900">
          <div className="flex items-center gap-1.5">
            <span className="flex -space-x-1">
              <span className="w-4 h-4 rounded-full bg-blue-500 flex items-center justify-center text-[9px] text-white">👍</span>
              <span className="w-4 h-4 rounded-full bg-red-500 flex items-center justify-center text-[9px] text-white">❤️</span>
              <span className="w-4 h-4 rounded-full bg-amber-500 flex items-center justify-center text-[9px] text-white">💡</span>
            </span>
            <span>89 reactions</span>
          </div>
          <div className="flex items-center gap-3">
            <span>14 comments</span>
            <span>·</span>
            <span>6 reposts</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-2 border-t border-zinc-900 text-xs text-zinc-400 font-medium">
          <button className="flex items-center gap-1.5 py-1.5 px-2 hover:bg-zinc-900 rounded-lg hover:text-zinc-200 transition-colors">
            <ThumbsUp className="w-4 h-4" />
            <span>Like</span>
          </button>
          <button className="flex items-center gap-1.5 py-1.5 px-2 hover:bg-zinc-900 rounded-lg hover:text-zinc-200 transition-colors">
            <MessageSquare className="w-4 h-4" />
            <span>Comment</span>
          </button>
          <button className="flex items-center gap-1.5 py-1.5 px-2 hover:bg-zinc-900 rounded-lg hover:text-zinc-200 transition-colors">
            <Repeat className="w-4 h-4" />
            <span>Repost</span>
          </button>
          <button className="flex items-center gap-1.5 py-1.5 px-2 hover:bg-zinc-900 rounded-lg hover:text-zinc-200 transition-colors">
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </div>
      </div>
    </div>
  );
};
