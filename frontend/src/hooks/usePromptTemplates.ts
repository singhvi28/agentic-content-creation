import { useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { PromptTemplateOut, PromptTemplateCreate, PromptTemplateUpdate } from '../types/prompts';

export function usePromptTemplates(initialStage?: string, initialActiveOnly: boolean = true) {
  const [templates, setTemplates] = useState<PromptTemplateOut[]>([]);
  const [stageFilter, setStageFilter] = useState<string>(initialStage || 'All Stages');
  const [activeOnly, setActiveOnly] = useState<boolean>(initialActiveOnly);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTemplates = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.listPromptTemplates(stageFilter, activeOnly);
      setTemplates(data || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch templates';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [stageFilter, activeOnly]);

  const createTemplate = useCallback(
    async (data: PromptTemplateCreate) => {
      setIsLoading(true);
      setError(null);
      try {
        const created = await api.createPromptTemplate(data);
        await fetchTemplates();
        return created;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to create template';
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [fetchTemplates]
  );

  const patchTemplate = useCallback(
    async (id: string, data: PromptTemplateUpdate) => {
      setIsLoading(true);
      setError(null);
      try {
        const updated = await api.patchPromptTemplate(id, data);
        await fetchTemplates();
        return updated;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to update template';
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [fetchTemplates]
  );

  const deactivateTemplate = useCallback(
    async (id: string) => {
      setIsLoading(true);
      setError(null);
      try {
        await api.deactivatePromptTemplate(id);
        await fetchTemplates();
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to deactivate template';
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [fetchTemplates]
  );

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  return {
    templates,
    stageFilter,
    setStageFilter,
    activeOnly,
    setActiveOnly,
    isLoading,
    error,
    fetchTemplates,
    createTemplate,
    patchTemplate,
    deactivateTemplate,
  };
}
