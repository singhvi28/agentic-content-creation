import React from 'react';
import { Heart, Repeat2, MessageCircle, Share, CheckCircle } from 'lucide-react';
import { calculateCompliance } from '../../../utils/compliance';

interface TwitterPreviewProps {
  text: string;
}

export const TwitterPreview: React.FC<TwitterPreviewProps> = ({ text }) => {
  const compliance = calculateCompliance(text, 'twitter');
  const tweets = compliance.tweets && compliance.tweets.length > 0
    ? compliance.tweets
    : [{ index: 1, text: text || 'Your tweet thread preview will appear here...', charCount: text?.length || 0, isOverLimit: false, excess: 0 }];

  return (
    <div className="space-y-4 max-w-xl mx-auto py-2">
      <div className="flex items-center justify-between px-2 mb-2">
        <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
          X / Twitter Feed Simulator
        </span>
        <span className="text-xs font-mono text-zinc-500">
          {tweets.length} Tweet{tweets.length > 1 ? 's' : ''} in Thread
        </span>
      </div>

      <div className="space-y-3">
        {tweets.map((tw, idx) => (
          <div
            key={tw.index}
            className={`p-4 rounded-2xl bg-black border transition-all ${
              tw.isOverLimit
                ? 'border-rose-500/60 shadow-lg shadow-rose-500/10'
                : 'border-zinc-800/80 hover:border-zinc-700'
            }`}
          >
            {/* Author Row */}
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-sky-400 to-blue-600 flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-md">
                AI
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-bold text-zinc-100">Content Engine</span>
                    <CheckCircle className="w-4 h-4 text-sky-400 fill-sky-400/20" />
                    <span className="text-xs text-zinc-500">@agentic_ai</span>
                    <span className="text-xs text-zinc-600">·</span>
                    <span className="text-xs text-zinc-500">Now</span>
                  </div>
                  <span
                    className={`text-[11px] font-mono font-medium px-2 py-0.5 rounded-full ${
                      tw.isOverLimit
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {tw.charCount}/280
                  </span>
                </div>

                {/* Tweet Body */}
                <p className="mt-2 text-sm text-zinc-200 whitespace-pre-wrap leading-relaxed">
                  {tw.text}
                </p>

                {/* Simulated Metrics & Actions */}
                <div className="flex items-center justify-between mt-3 pt-2 text-zinc-500 text-xs border-t border-zinc-900">
                  <button className="flex items-center gap-1.5 hover:text-sky-400 transition-colors">
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>24</span>
                  </button>
                  <button className="flex items-center gap-1.5 hover:text-emerald-400 transition-colors">
                    <Repeat2 className="w-3.5 h-3.5" />
                    <span>18</span>
                  </button>
                  <button className="flex items-center gap-1.5 hover:text-pink-400 transition-colors">
                    <Heart className="w-3.5 h-3.5" />
                    <span>142</span>
                  </button>
                  <button className="flex items-center gap-1.5 hover:text-zinc-300 transition-colors">
                    <Share className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Thread Connector Line */}
            {idx < tweets.length - 1 && (
              <div className="ml-5 mt-3 h-4 w-0.5 bg-zinc-800" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
