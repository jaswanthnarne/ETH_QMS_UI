import { create } from 'zustand';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const DEFAULT_FEATURE_FLAGS = {
    // Student Portal
    meta_batch: true,
    exams: true,
    practice_exams: true,
    code2career: true,
    placements: true,
    attendance: true,
    study_material: true,
    bytebase: true,
    algoplay: true,
    blogs: true,
    todo: true,
    brain_games: true,
    type_speed: true,
    mentra_bot: true,
    // Trainer Portal (ByteBase & AlgoPlay optional & OFF by default)
    trainer_bytebase: false,
    trainer_algoplay: false,
    trainer_blogs: true,
    trainer_practice_exams: true,
    trainer_study_materials: true,
    trainer_attendance: true,
    trainer_search_user: true,
    trainer_analytics: true,
    trainer_reports: true
};

const useFeatureControlStore = create((set, get) => ({
    features: { ...DEFAULT_FEATURE_FLAGS },
    sources: {},
    loaded: false,
    loading: false,

    fetchEffectiveFeatures: async (token, collegeId = '') => {
        if (!token) return;
        set({ loading: true });
        try {
            const query = collegeId ? `?collegeId=${collegeId}` : '';
            const res = await axios.get(`${API_BASE}/feature-controls/effective${query}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data?.success && res.data.features) {
                set({
                    features: { ...DEFAULT_FEATURE_FLAGS, ...res.data.features },
                    sources: res.data.sources || {},
                    loaded: true,
                    loading: false
                });
                return;
            }
        } catch (err) {
            console.error('Failed to load effective feature controls:', err);
        }
        set({ loading: false, loaded: true });
    },

    isEnabled: (key, fallback = true) => {
        const val = get().features?.[key];
        return typeof val === 'boolean' ? val : fallback;
    },

    resetFeatures: () => {
        set({
            features: { ...DEFAULT_FEATURE_FLAGS },
            sources: {},
            loaded: false,
            loading: false
        });
    }
}));

export default useFeatureControlStore;
