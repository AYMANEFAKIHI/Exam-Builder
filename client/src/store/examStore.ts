import { create } from 'zustand';
import { Exam, ExamComponent, CreateExamDto, UpdateExamDto } from '../types';
import { toast } from 'react-toastify';
import api from '../lib/api';

interface ExamState {
  exams: Exam[];
  currentExam: Exam | null;
  loading: boolean;
  history: ExamComponent[][];
  future: ExamComponent[][];

  fetchExams: () => Promise<void>;
  fetchExam: (id: string) => Promise<void>;
  createExam: (data: CreateExamDto) => Promise<Exam>;
  updateExam: (id: string, data: UpdateExamDto) => Promise<void>;
  deleteExam: (id: string) => Promise<void>;
  duplicateExam: (id: string) => Promise<Exam>;
  setCurrentExam: (exam: Exam | null) => void;
  updateComponents: (components: ExamComponent[]) => void;
  undo: () => ExamComponent[] | null;
  redo: () => ExamComponent[] | null;
  pushHistory: (components: ExamComponent[]) => void;
}

const mapExam = (data: any): Exam => ({
  id: data.id.toString(),
  userId: data.userId?.toString() ?? '',
  title: data.title,
  components: data.components || [],
  totalPoints: data.totalPoints ?? 0,
  tags: data.tags || [],
  createdAt: new Date(data.createdAt),
  updatedAt: new Date(data.updatedAt),
});

export const useExamStore = create<ExamState>((set, get) => ({
  exams: [],
  currentExam: null,
  loading: false,
  history: [],
  future: [],

  fetchExams: async () => {
    try {
      set({ loading: true });
      const response = await api.get('/api/exams');
      const exams: Exam[] = (response.data.data || []).map(mapExam);
      set({ exams, loading: false });
    } catch {
      set({ loading: false });
      toast.error('Failed to fetch exams');
    }
  },

  fetchExam: async (id) => {
    try {
      set({ loading: true });
      const response = await api.get(`/api/exams/${id}`);
      const exam = mapExam(response.data.data);
      set({ currentExam: exam, loading: false, history: [], future: [] });
    } catch {
      set({ loading: false });
      toast.error('Failed to fetch exam');
    }
  },

  createExam: async (data) => {
    try {
      set({ loading: true });
      const response = await api.post('/api/exams', data);
      const exam = mapExam(response.data.data);
      set((state) => ({ exams: [exam, ...state.exams], currentExam: exam, loading: false }));
      toast.success('Exam created!');
      return exam;
    } catch (error: any) {
      set({ loading: false });
      toast.error('Failed to create exam');
      throw error;
    }
  },

  updateExam: async (id, data) => {
    try {
      set({ loading: true });
      const response = await api.put(`/api/exams/${id}`, data);
      const exam = mapExam(response.data.data);
      set((state) => ({
        exams: state.exams.map((e) => (e.id === id ? exam : e)),
        currentExam: state.currentExam?.id === id ? exam : state.currentExam,
        loading: false,
      }));
      toast.success('Exam updated!');
    } catch (error: any) {
      set({ loading: false });
      toast.error('Failed to update exam');
      throw error;
    }
  },

  deleteExam: async (id) => {
    try {
      set({ loading: true });
      await api.delete(`/api/exams/${id}`);
      set((state) => ({ exams: state.exams.filter((e) => e.id !== id), loading: false }));
      toast.success('Exam deleted!');
    } catch {
      set({ loading: false });
      toast.error('Failed to delete exam');
    }
  },

  duplicateExam: async (id) => {
    try {
      set({ loading: true });
      const response = await api.get(`/api/exams/${id}`);
      const original = mapExam(response.data.data);
      const newComponents = original.components.map((c) => ({
        ...c,
        id: `${c.type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      }));
      const createResp = await api.post('/api/exams', {
        title: `${original.title} (copie)`,
        components: newComponents,
        tags: original.tags,
      });
      const duplicate = mapExam(createResp.data.data);
      set((state) => ({ exams: [duplicate, ...state.exams], loading: false }));
      toast.success('Examen dupliqué !');
      return duplicate;
    } catch (error: any) {
      set({ loading: false });
      toast.error('Failed to duplicate exam');
      throw error;
    }
  },

  setCurrentExam: (exam) => {
    set({ currentExam: exam, history: [], future: [] });
  },

  updateComponents: (components) => {
    set((state) => {
      if (!state.currentExam) return state;
      const totalPoints = components.reduce(
        (sum, comp) => sum + (('points' in comp && comp.points) ? comp.points : 0), 0
      );
      const updatedExam: Exam = { ...state.currentExam, components, totalPoints };
      api.put(`/api/exams/${state.currentExam.id}`, { components })
        .catch((err) => console.error('Failed to save components:', err));
      return { currentExam: updatedExam };
    });
  },

  pushHistory: (components) => {
    set((state) => ({ history: [...state.history.slice(-49), components], future: [] }));
  },

  undo: () => {
    const { history, future, currentExam } = get();
    if (history.length === 0 || !currentExam) return null;
    const previous = history[history.length - 1];
    set({ history: history.slice(0, -1), future: [currentExam.components, ...future] });
    return previous;
  },

  redo: () => {
    const { future, currentExam } = get();
    if (future.length === 0 || !currentExam) return null;
    const next = future[0];
    set((state) => ({ future: state.future.slice(1), history: [...state.history, currentExam.components] }));
    return next;
  },
}));
