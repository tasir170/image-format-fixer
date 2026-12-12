import { useCallback, useEffect, useRef, useState } from 'react';
import { EditableImageEntry } from '../components/ImagePreviewEditor';
import { ImageEditState, cloneEditState, createDefaultEditState } from './imageEditor';

export function useEditableQueue<T extends EditableImageEntry>() {
  const [items, setItems] = useState<T[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const urlsRef = useRef<string[]>([]);

  const trackUrl = useCallback((url?: string) => {
    if (url) urlsRef.current.push(url);
  }, []);

  useEffect(() => {
    return () => {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  // Ensure selectedId always points to a valid item when items exist
  useEffect(() => {
    if (items.length === 0) {
      if (selectedId !== null) setSelectedId(null);
      return;
    }
    if (!selectedId || !items.some((it) => it.id === selectedId)) {
      setSelectedId(items[0].id);
    }
  }, [items, selectedId]);

  const applyEditUpdate = useCallback(
    (
      id: string,
      nextEdits: ImageEditState,
      options?: { commitHistory?: boolean },
      onScheduleReprocess?: (updatedItem: T) => void,
    ) => {
      const commit = options?.commitHistory ?? true;
      setItems((prev) =>
        prev.map((it) => {
          if (it.id !== id) return it;
          const nextPast = commit
            ? [...it.historyPast.slice(-24), cloneEditState(it.edits)]
            : it.historyPast;
          const updated: T = {
            ...it,
            edits: cloneEditState(nextEdits),
            historyPast: nextPast,
            historyFuture: commit ? [] : it.historyFuture,
          };
          if (onScheduleReprocess) onScheduleReprocess(updated);
          return updated;
        }),
      );
    },
    [],
  );

  const undoEdit = useCallback((id: string, onScheduleReprocess?: (updatedItem: T) => void) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id || it.historyPast.length === 0) return it;
        const previous = it.historyPast[it.historyPast.length - 1];
        const nextPast = it.historyPast.slice(0, -1);
        const nextFuture = [cloneEditState(it.edits), ...it.historyFuture.slice(0, 24)];
        const updated: T = {
          ...it,
          edits: cloneEditState(previous),
          historyPast: nextPast,
          historyFuture: nextFuture,
        };
        if (onScheduleReprocess) onScheduleReprocess(updated);
        return updated;
      }),
    );
  }, []);

  const redoEdit = useCallback((id: string, onScheduleReprocess?: (updatedItem: T) => void) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id || it.historyFuture.length === 0) return it;
        const nextState = it.historyFuture[0];
        const nextFuture = it.historyFuture.slice(1);
        const nextPast = [...it.historyPast, cloneEditState(it.edits)];
        const updated: T = {
          ...it,
          edits: cloneEditState(nextState),
          historyPast: nextPast,
          historyFuture: nextFuture,
        };
        if (onScheduleReprocess) onScheduleReprocess(updated);
        return updated;
      }),
    );
  }, []);

  const resetAllEdits = useCallback(
    (id: string, onScheduleReprocess?: (updatedItem: T) => void) => {
      setItems((prev) =>
        prev.map((it) => {
          if (it.id !== id) return it;
          const updated: T = {
            ...it,
            edits: createDefaultEditState(),
            historyPast: [...it.historyPast.slice(-24), cloneEditState(it.edits)],
            historyFuture: [],
          };
          if (onScheduleReprocess) onScheduleReprocess(updated);
          return updated;
        }),
      );
    },
    [],
  );

  const duplicateItem = useCallback((id: string) => {
    setItems((prev) => {
      const idx = prev.findIndex((it) => it.id === id);
      if (idx === -1) return prev;
      const src = prev[idx];
      const dot = src.outputName.lastIndexOf('.');
      const copyOutputName =
        dot > 0
          ? `${src.outputName.slice(0, dot)}_copy${src.outputName.slice(dot)}`
          : `${src.outputName}_copy`;
      const newId = `${src.file.name}-copy-${crypto.randomUUID()}`;
      const cloned: T = {
        ...src,
        id: newId,
        outputName: copyOutputName,
        edits: cloneEditState(src.edits),
        historyPast: src.historyPast.map(cloneEditState),
        historyFuture: src.historyFuture.map(cloneEditState),
      };
      const next = [...prev];
      next.splice(idx + 1, 0, cloned);
      setSelectedId(newId);
      return next;
    });
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setItems([]);
    setSelectedId(null);
  }, []);

  return {
    items,
    setItems,
    selectedId,
    setSelectedId,
    trackUrl,
    applyEditUpdate,
    undoEdit,
    redoEdit,
    resetAllEdits,
    duplicateItem,
    removeItem,
    clearAll,
  };
}
