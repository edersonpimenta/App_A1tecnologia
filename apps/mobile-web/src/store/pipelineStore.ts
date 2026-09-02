import { create } from "zustand";

interface PipelineStoreState {
  selectedPipelineId: string | null;
  setSelectedPipelineId: (id: string) => void;
}

/**
 * Estado de UI simples (não precisa de persistência/servidor): qual funil
 * está selecionado no Kanban. Fica em Zustand para não misturar com o cache
 * de dados do React Query.
 */
export const usePipelineStore = create<PipelineStoreState>((set) => ({
  selectedPipelineId: null,
  setSelectedPipelineId: (id) => set({ selectedPipelineId: id }),
}));
