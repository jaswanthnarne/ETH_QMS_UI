import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import axios from 'axios';
import {
    SlidersHorizontal,
    Globe,
    Building2,
    BookOpen,
    Users,
    Save,
    RotateCcw,
    Loader2,
    CheckCircle2,
    XCircle,
    Search,
    Trash2,
    ShieldCheck,
    GraduationCap,
    UserCheck,
    ChevronRight,
    Layers
} from 'lucide-react';
import useAuthStore from '../../store/authStore';
import useCollegeStore from '../../store/collegeStore';
import { useToastStore } from '../../store/toastStore';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const SCOPE_TABS = [
    { id: 'global', label: 'Global Defaults', icon: Globe, desc: 'Platform-wide defaults for all colleges, courses & batches' },
    { id: 'college', label: 'By College', icon: Building2, desc: 'Override features for an entire college' },
    { id: 'course', label: 'By Course', icon: BookOpen, desc: 'Override features for a specific course (global or college-scoped)' },
    { id: 'batch', label: 'By Batch', icon: Users, desc: 'Highest priority — override features for an individual batch' }
];

const FeatureControls = () => {
    const { token, user } = useAuthStore();
    const { selectedCollegeId: storeCollegeId } = useCollegeStore();
    const { collegeId: paramCollegeId } = useParams();
    const location = useLocation();
    const addToast = useToastStore((s) => s.show);

    const urlCollegeMatch = location.pathname.match(/\/college\/([a-f0-9]{24})/i);
    const isolatedCollegeId =
        paramCollegeId ||
        (urlCollegeMatch ? urlCollegeMatch[1] : '') ||
        storeCollegeId ||
        (user?.role === 'college_admin' ? String(user.collegeId || '') : '');

    const isCollegeScopedAdmin = user?.role === 'college_admin' || Boolean(isolatedCollegeId);
    const canEditGlobal = ['super_admin', 'ops_admin', 'ast_ops_admin'].includes(user?.role) && !isolatedCollegeId;

    const [metaLoading, setMetaLoading] = useState(true);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const [catalog, setCatalog] = useState([]);
    const [colleges, setColleges] = useState([]);
    const [courses, setCourses] = useState([]);
    const [batches, setBatches] = useState([]);
    const [savedRules, setSavedRules] = useState([]);

    // Active Scope Selection
    const [scopeType, setScopeType] = useState(canEditGlobal ? 'global' : 'college');
    const [selectedCollegeId, setSelectedCollegeId] = useState(isolatedCollegeId || '');
    const [selectedCourseId, setSelectedCourseId] = useState('');
    const [selectedBatchId, setSelectedBatchId] = useState('');

    // Draft vs Resolved State
    const [ownDraft, setOwnDraft] = useState({});
    const [inheritedMap, setInheritedMap] = useState({});
    const [inheritedSources, setInheritedSources] = useState({});
    const [notes, setNotes] = useState('');
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

    // Filter Controls
    const [portalFilter, setPortalFilter] = useState('all'); // 'all' | 'student' | 'trainer'
    const [searchQuery, setSearchQuery] = useState('');

    const authHeaders = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);

    const fetchMeta = useCallback(async () => {
        if (!token) return;
        setMetaLoading(true);
        try {
            const res = await axios.get(`${API_BASE}/feature-controls/meta`, { headers: authHeaders });
            if (res.data?.success) {
                setCatalog(res.data.catalog || []);
                const cols = res.data.colleges || [];
                const crs = res.data.courses || [];
                const bts = res.data.batches || [];
                setColleges(cols);
                setCourses(crs);
                setBatches(bts);
                setSavedRules(res.data.rules || []);

                if (isolatedCollegeId) {
                    setSelectedCollegeId(isolatedCollegeId);
                } else if (res.data.assignedCollegeId) {
                    setSelectedCollegeId(res.data.assignedCollegeId);
                }
            }
        } catch (err) {
            addToast(err.response?.data?.error || 'Failed to load Feature Controls', 'error');
        } finally {
            setMetaLoading(false);
        }
    }, [token, authHeaders, isolatedCollegeId]);

    useEffect(() => {
        fetchMeta();
    }, [fetchMeta]);

    useEffect(() => {
        if (isolatedCollegeId) {
            setSelectedCollegeId(isolatedCollegeId);
            if (scopeType === 'global') setScopeType('college');
        }
    }, [isolatedCollegeId]);

    // Filter batches dropdown by selected college when applicable
    const filteredBatchesForScope = useMemo(() => {
        if (selectedCollegeId) {
            return batches.filter((b) => String(b.collegeId?._id || b.collegeId) === String(selectedCollegeId));
        }
        return batches;
    }, [batches, selectedCollegeId]);

    // Auto-pick first valid option when switching to College / Course / Batch scope
    useEffect(() => {
        if (scopeType === 'college' && !selectedCollegeId && colleges.length > 0) {
            setSelectedCollegeId(colleges[0]._id);
        } else if (scopeType === 'course' && !selectedCourseId && courses.length > 0) {
            setSelectedCourseId(courses[0]._id);
        } else if (scopeType === 'batch') {
            const exists = filteredBatchesForScope.some((b) => String(b._id) === String(selectedBatchId));
            if (!exists) {
                setSelectedBatchId(filteredBatchesForScope[0]?._id || '');
            }
        }
    }, [scopeType, colleges, courses, filteredBatchesForScope, selectedCollegeId, selectedCourseId, selectedBatchId]);

    const isScopeTargetReady = useMemo(() => {
        if (scopeType === 'global') return true;
        if (scopeType === 'college') return Boolean(selectedCollegeId);
        if (scopeType === 'course') return Boolean(selectedCourseId);
        if (scopeType === 'batch') return Boolean(selectedBatchId);
        return false;
    }, [scopeType, selectedCollegeId, selectedCourseId, selectedBatchId]);

    // Resolve preview for the active scope
    const fetchScopePreview = useCallback(async () => {
        if (!token || !isScopeTargetReady) return;
        setPreviewLoading(true);
        try {
            const params = new URLSearchParams({ scopeType });
            if (scopeType === 'college' && selectedCollegeId) params.set('collegeId', selectedCollegeId);
            if (scopeType === 'course') {
                if (selectedCourseId) params.set('courseId', selectedCourseId);
                if (selectedCollegeId) params.set('collegeId', selectedCollegeId);
            }
            if (scopeType === 'batch' && selectedBatchId) params.set('batchId', selectedBatchId);

            const res = await axios.get(`${API_BASE}/feature-controls/resolve?${params.toString()}`, {
                headers: authHeaders
            });
            if (res.data?.success) {
                setOwnDraft(res.data.ownFeatures || {});
                setInheritedMap(res.data.inherited || {});
                setInheritedSources(res.data.inheritedSources || {});
                setNotes(res.data.notes || '');
                setHasUnsavedChanges(false);
            }
        } catch (err) {
            addToast(err.response?.data?.error || 'Failed to resolve feature scope', 'error');
        } finally {
            setPreviewLoading(false);
        }
    }, [token, authHeaders, scopeType, selectedCollegeId, selectedCourseId, selectedBatchId, isScopeTargetReady]);

    useEffect(() => {
        fetchScopePreview();
    }, [fetchScopePreview]);

    const setFeatureValue = (key, value) => {
        setOwnDraft((prev) => {
            const next = { ...prev };
            if (value === 'inherit') {
                delete next[key];
            } else {
                next[key] = Boolean(value);
            }
            return next;
        });
        setHasUnsavedChanges(true);
    };

    const getEffectiveState = (item) => {
        if (typeof ownDraft[item.key] === 'boolean') {
            const srcLabel =
                scopeType === 'global'
                    ? 'Global'
                    : scopeType === 'college'
                    ? 'College'
                    : scopeType === 'course'
                    ? selectedCollegeId
                        ? 'College Course'
                        : 'Course'
                    : 'Batch';
            return {
                enabled: ownDraft[item.key],
                source: srcLabel,
                isOverridden: true
            };
        }
        return {
            enabled:
                typeof inheritedMap[item.key] === 'boolean'
                    ? inheritedMap[item.key]
                    : Boolean(item.defaultEnabled),
            source: inheritedSources[item.key] || 'Default',
            isOverridden: false
        };
    };

    const handleSave = async () => {
        if (!isScopeTargetReady || saving) return;
        setSaving(true);
        try {
            const payload = {
                scopeType,
                collegeId:
                    scopeType === 'college' || (scopeType === 'course' && selectedCollegeId)
                        ? selectedCollegeId
                        : null,
                courseId: scopeType === 'course' ? selectedCourseId : null,
                batchId: scopeType === 'batch' ? selectedBatchId : null,
                features: ownDraft,
                notes
            };
            const res = await axios.put(`${API_BASE}/feature-controls/rules`, payload, { headers: authHeaders });
            if (res.data?.success) {
                addToast(res.data.message || 'Feature controls saved.', 'success');
                setHasUnsavedChanges(false);
                await Promise.all([fetchMeta(), fetchScopePreview()]);
            }
        } catch (err) {
            addToast(err.response?.data?.error || 'Failed to save feature controls', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleResetToInherit = () => {
        if (scopeType === 'global') {
            const defaults = {};
            catalog.forEach((f) => {
                defaults[f.key] = Boolean(f.defaultEnabled);
            });
            setOwnDraft(defaults);
        } else {
            setOwnDraft({});
        }
        setHasUnsavedChanges(true);
    };

    const applyPreset = (preset) => {
        if (preset === 'exam_focus') {
            setOwnDraft((prev) => ({
                ...prev,
                exams: true,
                practice_exams: true,
                attendance: true,
                study_material: true,
                brain_games: false,
                type_speed: false,
                blogs: false,
                algoplay: false
            }));
            setHasUnsavedChanges(true);
        } else if (preset === 'all_student_on') {
            const next = { ...ownDraft };
            catalog.filter((f) => f.portal === 'student').forEach((f) => {
                next[f.key] = true;
            });
            setOwnDraft(next);
            setHasUnsavedChanges(true);
        } else if (preset === 'trainer_labs_on') {
            setOwnDraft((prev) => ({
                ...prev,
                trainer_bytebase: true,
                trainer_algoplay: true
            }));
            setHasUnsavedChanges(true);
        } else if (preset === 'trainer_labs_off') {
            setOwnDraft((prev) => ({
                ...prev,
                trainer_bytebase: false,
                trainer_algoplay: false
            }));
            setHasUnsavedChanges(true);
        }
    };

    const handleDeleteRule = async (rule) => {
        if (!window.confirm('Clear this custom override rule so it inherits parent defaults?')) return;
        try {
            const res = await axios.delete(`${API_BASE}/feature-controls/rules/${rule._id}`, {
                headers: authHeaders
            });
            if (res.data?.success) {
                addToast(res.data.message || 'Override cleared.', 'success');
                await Promise.all([fetchMeta(), fetchScopePreview()]);
            }
        } catch (err) {
            addToast(err.response?.data?.error || 'Failed to delete override rule', 'error');
        }
    };

    const handleJumpToRule = (rule) => {
        setScopeType(rule.scopeType);
        if (rule.scopeType === 'college') {
            setSelectedCollegeId(rule.collegeId?._id || rule.collegeId || '');
        } else if (rule.scopeType === 'course') {
            setSelectedCourseId(rule.courseId?._id || rule.courseId || '');
            setSelectedCollegeId(rule.collegeId?._id || rule.collegeId || (isolatedCollegeId || ''));
        } else if (rule.scopeType === 'batch') {
            const bColId = rule.batchId?.collegeId?._id || rule.batchId?.collegeId || '';
            if (!isolatedCollegeId && bColId) setSelectedCollegeId(bColId);
            setSelectedBatchId(rule.batchId?._id || rule.batchId || '');
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const filteredCatalog = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return catalog.filter((item) => {
            if (portalFilter !== 'all' && item.portal !== portalFilter) return false;
            if (!q) return true;
            return (
                item.label.toLowerCase().includes(q) ||
                item.description.toLowerCase().includes(q) ||
                item.group.toLowerCase().includes(q)
            );
        });
    }, [catalog, portalFilter, searchQuery]);

    const studentModules = filteredCatalog.filter((f) => f.portal === 'student');
    const trainerModules = filteredCatalog.filter((f) => f.portal === 'trainer');
    const activeOverrideCount = Object.keys(ownDraft).length;

    const visibleScopeTabs = canEditGlobal ? SCOPE_TABS : SCOPE_TABS.filter((t) => t.id !== 'global');

    const describeRuleTarget = (rule) => {
        if (rule.scopeType === 'global') return 'Global Platform Defaults';
        if (rule.scopeType === 'college') return `${rule.collegeId?.name || 'College'}${rule.collegeId?.code ? ` (${rule.collegeId.code})` : ''}`;
        if (rule.scopeType === 'course') {
            const cLabel = `${rule.courseId?.name || 'Course'}${rule.courseId?.code ? ` (${rule.courseId.code})` : ''}`;
            return rule.collegeId ? `${cLabel} · ${rule.collegeId.name}` : `${cLabel} · All Colleges`;
        }
        if (rule.scopeType === 'batch') {
            const b = rule.batchId;
            return `${b?.batchName || 'Batch'}${b?.collegeId?.name ? ` · ${b.collegeId.name}` : ''}${b?.courseId?.code ? ` (${b.courseId.code})` : ''}`;
        }
        return 'Scope';
    };

    const renderModuleGrid = (title, subtitle, iconComp, items) => {
        if (items.length === 0) return null;
        const SectionIcon = iconComp;

        return (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 text-[#3D7690] flex items-center justify-center shrink-0">
                            <SectionIcon size={18} />
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-slate-900">{title}</h2>
                            <p className="text-xs text-slate-500">{subtitle}</p>
                        </div>
                    </div>
                    <span className="text-xs font-semibold text-slate-500 bg-slate-50 border border-slate-200 px-3 py-1 rounded-full w-fit">
                        {items.length} module{items.length === 1 ? '' : 's'}
                    </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {items.map((item) => {
                        const eff = getEffectiveState(item);
                        const ownVal = ownDraft[item.key];
                        const mode =
                            typeof ownVal === 'boolean'
                                ? ownVal
                                    ? 'on'
                                    : 'off'
                                : scopeType === 'global'
                                ? eff.enabled
                                    ? 'on'
                                    : 'off'
                                : 'inherit';

                        return (
                            <div
                                key={item.key}
                                className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-4 ${
                                    eff.isOverridden && scopeType !== 'global'
                                        ? 'border-[#5899B5] bg-sky-50/25'
                                        : 'border-slate-200 bg-white hover:border-slate-300'
                                }`}
                            >
                                <div className="space-y-2">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                                {item.group}
                                            </span>
                                            <h3 className="text-sm font-bold text-slate-900 leading-snug mt-0.5">
                                                {item.label}
                                            </h3>
                                        </div>
                                        <span
                                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${
                                                eff.enabled
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                            }`}
                                        >
                                            {eff.enabled ? <CheckCircle2 size={10} /> : <XCircle size={10} />}
                                            {eff.enabled ? 'ON' : 'OFF'} · {eff.source}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 leading-relaxed">
                                        {item.description}
                                    </p>
                                </div>

                                {scopeType === 'global' ? (
                                    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-100 border border-slate-200">
                                        <button
                                            type="button"
                                            onClick={() => setFeatureValue(item.key, true)}
                                            className={`py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                                                mode === 'on'
                                                    ? 'bg-[#5899B5] text-white shadow-2xs'
                                                    : 'text-slate-600 hover:text-slate-900'
                                            }`}
                                        >
                                            Enabled
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setFeatureValue(item.key, false)}
                                            className={`py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                                                mode === 'off'
                                                    ? 'bg-slate-800 text-white shadow-2xs'
                                                    : 'text-slate-600 hover:text-slate-900'
                                            }`}
                                        >
                                            Disabled
                                        </button>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200">
                                        <button
                                            type="button"
                                            onClick={() => setFeatureValue(item.key, 'inherit')}
                                            className={`py-1.5 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                                                mode === 'inherit'
                                                    ? 'bg-white text-slate-800 shadow-2xs border border-slate-200'
                                                    : 'text-slate-500 hover:text-slate-800'
                                            }`}
                                        >
                                            Inherit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setFeatureValue(item.key, true)}
                                            className={`py-1.5 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                                                mode === 'on'
                                                    ? 'bg-emerald-600 text-white shadow-2xs'
                                                    : 'text-slate-600 hover:text-emerald-700'
                                            }`}
                                        >
                                            Enable
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setFeatureValue(item.key, false)}
                                            className={`py-1.5 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                                                mode === 'off'
                                                    ? 'bg-rose-600 text-white shadow-2xs'
                                                    : 'text-slate-600 hover:text-rose-700'
                                            }`}
                                        >
                                            Disable
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-6 pb-12">
            {/* Header Banner */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 space-y-5">
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-[#3D7690] text-xs font-semibold">
                            <SlidersHorizontal size={13} /> Dynamic Portal Configuration
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-600 text-xs font-medium">
                            <Layers size={12} className="text-[#5899B5]" />
                            Priority: Global <ChevronRight size={11} /> College <ChevronRight size={11} /> Course <ChevronRight size={11} /> Batch
                        </span>
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                        Portal Feature Controls
                    </h1>
                    <p className="text-sm text-slate-500 max-w-3xl leading-relaxed">
                        Enable or disable Student and Trainer portal modules dynamically across the platform, or customize access for a specific College, Course, or Batch. Changes sync live to active users.
                    </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => applyPreset('exam_focus')}
                            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer transition"
                        >
                            Preset: Exam Focus Mode
                        </button>
                        <button
                            type="button"
                            onClick={() => applyPreset('all_student_on')}
                            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer transition"
                        >
                            Preset: All Student Modules ON
                        </button>
                        <button
                            type="button"
                            onClick={() => applyPreset('trainer_labs_on')}
                            className="px-3.5 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-xs font-semibold text-[#3D7690] cursor-pointer transition"
                        >
                            Enable Trainer ByteBase &amp; AlgoPlay
                        </button>
                        <button
                            type="button"
                            onClick={() => applyPreset('trainer_labs_off')}
                            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer transition"
                        >
                            Hide Trainer ByteBase &amp; AlgoPlay
                        </button>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={handleResetToInherit}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer transition"
                        >
                            <RotateCcw size={14} />
                            {scopeType === 'global' ? 'Reset Defaults' : 'Clear Overrides'}
                        </button>
                        <button
                            type="button"
                            disabled={saving || !isScopeTargetReady}
                            onClick={handleSave}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50 transition"
                        >
                            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                            {saving ? 'Saving...' : hasUnsavedChanges ? 'Save Changes *' : 'Save Controls'}
                        </button>
                    </div>
                </div>
            </div>

            {/* Scope Selector Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {visibleScopeTabs.map((tab) => {
                        const Icon = tab.icon;
                        const active = scopeType === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setScopeType(tab.id)}
                                className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                                    active
                                        ? 'border-[#5899B5] bg-sky-50/70 ring-1 ring-[#5899B5]/30'
                                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                                }`}
                            >
                                <div className="flex items-center gap-2.5">
                                    <div
                                        className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                                            active ? 'bg-[#5899B5] text-white' : 'bg-slate-100 text-slate-500'
                                        }`}
                                    >
                                        <Icon size={15} />
                                    </div>
                                    <span className={`text-sm font-bold ${active ? 'text-[#3D7690]' : 'text-slate-800'}`}>
                                        {tab.label}
                                    </span>
                                </div>
                                <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">{tab.desc}</p>
                            </button>
                        );
                    })}
                </div>

                {/* Target Selectors for College / Course / Batch */}
                {scopeType !== 'global' && (
                    <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4">
                        {(scopeType === 'college' || scopeType === 'course' || scopeType === 'batch') && (
                            <div>
                                <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                                    {scopeType === 'course' ? 'College Scope (Optional)' : 'Select College *'}
                                </label>
                                <select
                                    disabled={isCollegeScopedAdmin}
                                    value={selectedCollegeId}
                                    onChange={(e) => setSelectedCollegeId(e.target.value)}
                                    className="w-full h-11 px-4 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:bg-white focus:border-[#5899B5] outline-none disabled:opacity-65"
                                >
                                    {scopeType === 'course' && !isCollegeScopedAdmin && (
                                        <option value="">All Colleges (Global Course Rule)</option>
                                    )}
                                    {scopeType === 'batch' && !isCollegeScopedAdmin && (
                                        <option value="">All Colleges</option>
                                    )}
                                    {colleges.map((c) => (
                                        <option key={c._id} value={c._id}>
                                            {c.name} ({c.code})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {scopeType === 'course' && (
                            <div>
                                <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                                    Select Course *
                                </label>
                                <select
                                    value={selectedCourseId}
                                    onChange={(e) => setSelectedCourseId(e.target.value)}
                                    className="w-full h-11 px-4 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:bg-white focus:border-[#5899B5] outline-none"
                                >
                                    <option value="">Choose Course...</option>
                                    {courses.map((cr) => (
                                        <option key={cr._id} value={cr._id}>
                                            {cr.name} ({cr.code})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {scopeType === 'batch' && (
                            <div className="md:col-span-2">
                                <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                                    Select Batch *
                                </label>
                                <select
                                    value={selectedBatchId}
                                    onChange={(e) => setSelectedBatchId(e.target.value)}
                                    className="w-full h-11 px-4 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:bg-white focus:border-[#5899B5] outline-none"
                                >
                                    <option value="">Choose Batch...</option>
                                    {filteredBatchesForScope.map((b) => (
                                        <option key={b._id} value={b._id}>
                                            {b.batchName} · {b.department}
                                            {b.courseId?.code ? ` · ${b.courseId.code}` : ''}
                                            {b.collegeId?.code ? ` (${b.collegeId.code})` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {scopeType === 'college' && (
                            <div className="md:col-span-2">
                                <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                                    Admin Note (Optional)
                                </label>
                                <input
                                    type="text"
                                    value={notes}
                                    onChange={(e) => {
                                        setNotes(e.target.value);
                                        setHasUnsavedChanges(true);
                                    }}
                                    placeholder="e.g. Placement drive week configuration for this campus..."
                                    className="w-full h-11 px-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:border-[#5899B5] outline-none"
                                />
                            </div>
                        )}
                    </div>
                )}

                {/* Search & Portal Filter */}
                <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {[
                            { id: 'all', label: `All Modules (${catalog.length})` },
                            { id: 'student', label: `Student Portal (${catalog.filter((f) => f.portal === 'student').length})` },
                            { id: 'trainer', label: `Trainer Portal (${catalog.filter((f) => f.portal === 'trainer').length})` }
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setPortalFilter(tab.id)}
                                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition ${
                                    portalFilter === tab.id
                                        ? 'bg-[#5899B5] text-white border-[#3D7690]'
                                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#5899B5]'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-3">
                        {scopeType !== 'global' && (
                            <span className="text-xs font-semibold text-[#3D7690] bg-sky-50 border border-sky-200 px-3 py-1.5 rounded-lg whitespace-nowrap">
                                {activeOverrideCount} custom override{activeOverrideCount === 1 ? '' : 's'}
                            </span>
                        )}
                        <div className="relative w-full sm:w-64">
                            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Filter modules..."
                                className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:border-[#5899B5] outline-none"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Module Toggles */}
            {metaLoading || previewLoading ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-16 flex items-center justify-center gap-2 text-slate-500 text-sm">
                    <Loader2 size={20} className="animate-spin text-[#5899B5]" />
                    Loading dynamic portal configuration...
                </div>
            ) : !isScopeTargetReady ? (
                <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center text-sm text-slate-500">
                    Select a target {scopeType} above to configure its dynamic modules.
                </div>
            ) : (
                <div className="space-y-6">
                    {renderModuleGrid(
                        'Student Portal Pages & Tools',
                        'Controls sidebar navigation, dashboard tabs, and Mentra assistant for students in this scope.',
                        GraduationCap,
                        studentModules
                    )}
                    {renderModuleGrid(
                        'Trainer Portal Pages & Optional Tools',
                        'ByteBase & AlgoPlay are optional (OFF by default). Courses are consolidated inside My Batches.',
                        UserCheck,
                        trainerModules
                    )}
                </div>
            )}

            {/* Active Saved Rules Overview */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                            <ShieldCheck size={17} className="text-[#5899B5]" /> Active Saved Control Rules ({savedRules.length})
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Audit all custom Global, College, Course, and Batch feature rules currently active across the LMS.
                        </p>
                    </div>
                </div>

                {savedRules.length === 0 ? (
                    <div className="p-8 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                        No custom override rules saved yet. All colleges, courses, and batches are running on standard platform defaults (with Trainer ByteBase &amp; AlgoPlay OFF).
                    </div>
                ) : (
                    <div className="border border-slate-200 rounded-xl overflow-x-auto">
                        <table className="w-full text-left text-xs min-w-[680px]">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                                    <th className="px-4 py-3 font-semibold">Scope</th>
                                    <th className="px-4 py-3 font-semibold">Target</th>
                                    <th className="px-4 py-3 font-semibold">Overrides</th>
                                    <th className="px-4 py-3 font-semibold">Last Updated</th>
                                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {savedRules.map((rule) => {
                                    const entries = Object.entries(rule.features || {});
                                    const onCount = entries.filter(([, v]) => v === true).length;
                                    const offCount = entries.filter(([, v]) => v === false).length;
                                    return (
                                        <tr key={rule._id} className="hover:bg-slate-50/70">
                                            <td className="px-4 py-3">
                                                <span className="px-2.5 py-1 rounded-md bg-sky-50 border border-sky-200 text-[#3D7690] font-semibold uppercase text-[10px]">
                                                    {rule.scopeType}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 font-semibold text-slate-800">
                                                {describeRuleTarget(rule)}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold text-[11px]">
                                                        {onCount} Enabled
                                                    </span>
                                                    <span className="px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-[11px]">
                                                        {offCount} Disabled
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-slate-500 font-mono text-[11px]">
                                                {rule.updatedAt
                                                    ? new Date(rule.updatedAt).toLocaleString('en-IN', {
                                                          day: '2-digit',
                                                          month: 'short',
                                                          hour: '2-digit',
                                                          minute: '2-digit'
                                                      })
                                                    : '—'}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <div className="inline-flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleJumpToRule(rule)}
                                                        className="px-3 py-1.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-[#3D7690] font-semibold cursor-pointer"
                                                    >
                                                        Edit
                                                    </button>
                                                    {rule.scopeType !== 'global' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteRule(rule)}
                                                            className="p-1.5 rounded-lg border border-slate-200 hover:border-rose-300 text-rose-500 cursor-pointer"
                                                            title="Clear Override"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default FeatureControls;
