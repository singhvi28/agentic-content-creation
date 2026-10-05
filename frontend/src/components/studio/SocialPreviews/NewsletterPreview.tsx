import React from 'react';
import { Mail, Send, Eye } from 'lucide-react';
import { calculateCompliance } from '../../../utils/compliance';

interface NewsletterPreviewProps {
  text: string;
}

export const NewsletterPreview: React.FC<NewsletterPreviewProps> = ({ text }) => {
  const compliance = calculateCompliance(text, 'newsletter');

  // Extract first non-empty line as subject line candidate
  const lines = (text || '').split('\n').filter(l => l.trim().length > 0);
  const subjectLine = lines[0]?.replace(/^[#*\s]+/, '') || 'Issue Preview';
  const bodyText = lines.slice(1).join('\n\n') || text;

  return (
    <div className="max-w-2xl mx-auto py-2">
      <div className="flex items-center justify-between px-2 mb-2">
        <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
          Email Newsletter Client Simulator
        </span>
        <span className="text-xs font-mono text-zinc-400">
          {compliance.words.toLocaleString()} / 900 words
        </span>
      </div>

      <div className="rounded-2xl bg-zinc-950 border border-zinc-800/80 shadow-2xl overflow-hidden">
        {/* Email Header Bar */}
        <div className="bg-zinc-900 px-6 py-4 border-b border-zinc-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-amber-400" />
              <span>From: <strong>The Engineering Chronicle</strong> &lt;editor@newsletter.ai&gt;</span>
            </div>
            <div className="flex items-center gap-1.5 text-emerald-400 font-mono text-[11px]">
              <Eye className="w-3.5 h-3.5" />
              <span>100% Inbox Deliverability</span>
            </div>
          </div>
          <div className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
            <span className="text-zinc-500 font-normal text-xs">Subject:</span>
            <span>{subjectLine}</span>
          </div>
        </div>

        {/* Email Body */}
        <div className="p-8 space-y-4 max-w-xl mx-auto">
          <div className="border-b border-zinc-800/80 pb-4 text-center">
            <h2 className="text-xl font-bold tracking-tight text-zinc-100">THE ENGINEERING CHRONICLE</h2>
            <p className="text-xs text-zinc-500 mt-0.5">Autonomous Agent Edition · Curated for Tech Leaders</p>
          </div>

          <div className="text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed space-y-3 font-sans">
            {bodyText || text || 'Newsletter teaser and body content will render here...'}
          </div>

          <div className="pt-6 border-t border-zinc-900 text-center space-y-2">
            <button className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold text-xs rounded-xl shadow-lg shadow-amber-500/20 flex items-center gap-2 mx-auto cursor-pointer">
              <Send className="w-3.5 h-3.5" />
              <span>Read Full Deep Dive</span>
            </button>
            <p className="text-[11px] text-zinc-600">You are receiving this because you subscribed to AI Engineering Digests.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
