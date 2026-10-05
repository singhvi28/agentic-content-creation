import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { PromptTemplateOut, PromptTemplateUpdate } from '../../types/prompts';
import { GitBranch, Save, Check } from 'lucide-react';

interface NewVersionModalProps {
  isOpen: boolean;
  onClose: () => void;
  baseTemplate: PromptTemplateOut | null;
  onSaveVersion: (id: string, data: PromptTemplateUpdate) => Promise<unknown>;
}

export const NewVersionModal: React.FC<NewVersionModalProps> = ({
  isOpen,
  onClose,
  baseTemplate,
  onSaveVersion,
}) => {
  const [templateText, setTemplateText] = useState(baseTemplate?.template || '');
  const [versionTag, setVersionTag] = useState('');
  const [description, setDescription] = useState(baseTemplate?.description || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  React.useEffect(() => {
    if (baseTemplate) {
      setTemplateText(baseTemplate.template);
      setDescription(baseTemplate.description || '');
      setVersionTag('');
    }
  }, [baseTemplate]);

  if (!baseTemplate) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateText.trim()) return;

    setIsSubmitting(true);
    try {
      await onSaveVersion(baseTemplate.id, {
        template: templateText.trim(),
        version_tag: versionTag.trim() || undefined,
        description: description.trim() || undefined,
      });

      setSavedSuccess(true);
      setTimeout(() => {
        setSavedSuccess(false);
        onClose();
      }, 500);
    } catch {
      // Error handled in hook
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Create Next Immutable Version for "${baseTemplate.name}"`}
      subtitle={`Base Version: ${baseTemplate.version_tag} · Stage: ${baseTemplate.stage}`}
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
              New Version Tag
            </label>
            <input
              type="text"
              value={versionTag}
              onChange={(e) => setVersionTag(e.target.value)}
              placeholder="e.g. v2 (leave blank to auto-increment)"
              className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 font-mono focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
              Version Description / Changelog
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Added stronger CTA constraints"
              className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5">
            Updated Template Content
          </label>
          <textarea
            value={templateText}
            onChange={(e) => setTemplateText(e.target.value)}
            rows={10}
            className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-200 font-mono focus:outline-none focus:border-purple-500 leading-relaxed"
            required
          />
        </div>

        <div className="pt-4 border-t border-zinc-800 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-zinc-400 hover:text-zinc-200 rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !templateText.trim()}
            className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-purple-500/20 transition-all cursor-pointer disabled:opacity-50"
          >
            {savedSuccess ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                <span>Saved Version!</span>
              </>
            ) : (
              <>
                <GitBranch className="w-4 h-4" />
                <span>Save New Version</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};
