import React from 'react';
import { BookOpen, Bookmark, Heart, MessageCircle } from 'lucide-react';
import { calculateCompliance } from '../../../utils/compliance';

interface MediumPreviewProps {
  text: string;
}

export const MediumPreview: React.FC<MediumPreviewProps> = ({ text }) => {
  const compliance = calculateCompliance(text, 'medium');
  const readMinutes = Math.max(1, Math.ceil(compliance.words / 220));

  return (
    <div className="max-w-2xl mx-auto py-2">
      <div className="flex items-center justify-between px-2 mb-2">
        <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
          Medium Reader Simulator
        </span>
        <span className="text-xs font-mono text-zinc-400">
          {compliance.words.toLocaleString()} words · {readMinutes} min read
        </span>
      </div>

      <div className="p-8 rounded-2xl bg-zinc-950 border border-zinc-800/80 shadow-2xl space-y-6">
        {/* Publication Header */}
        <div className="flex items-center justify-between border-b border-zinc-900 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center text-white font-serif font-bold text-lg">
              M
            </div>
            <div>
              <h4 className="text-sm font-semibold text-zinc-100">Engineering Insights & AI</h4>
              <p className="text-xs text-zinc-500">Published in Toward Data Intelligence · {readMinutes} min read</p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-zinc-400">
            <Bookmark className="w-4 h-4 cursor-pointer hover:text-zinc-100" />
            <BookOpen className="w-4 h-4" />
          </div>
        </div>

        {/* Medium Markdown Typography */}
        <article className="prose prose-invert max-w-none text-zinc-200 text-base leading-relaxed space-y-4">
          <div className="whitespace-pre-wrap font-serif text-[15px] leading-7 tracking-normal text-zinc-300">
            {text || 'Your Medium article draft will render here...'}
          </div>
        </article>

        {/* Medium Footer Claps */}
        <div className="flex items-center justify-between pt-6 border-t border-zinc-900 text-xs text-zinc-400">
          <div className="flex items-center gap-4">
            <button className="flex items-center gap-1.5 hover:text-emerald-400 transition-colors">
              <Heart className="w-4 h-4" />
              <span>482 claps</span>
            </button>
            <button className="flex items-center gap-1.5 hover:text-zinc-200 transition-colors">
              <MessageCircle className="w-4 h-4" />
              <span>32 responses</span>
            </button>
          </div>
          <span className="font-mono text-[11px] text-zinc-500">Multi-Turn Agentic Revision</span>
        </div>
      </div>
    </div>
  );
};
