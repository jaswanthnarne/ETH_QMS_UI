import { useState, useEffect, useCallback } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import axios from 'axios';
import {
    Plus,
    Search,
    Trash2,
    Pencil,
    ChevronLeft,
    ChevronRight,
    Loader2,
    BookOpen,
    Layers,
    Code2,
    Building2,
    Eye,
    Lock,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Database
} from 'lucide-react';
import useAuthStore from '../../store/authStore';
import useCollegeStore from '../../store/collegeStore';
import { ConfirmModal, AlertModal } from '../../components/Modals';
import QuestionBankFormModal from '../../components/admin/QuestionBankFormModal';
import AllModulesBankModal from '../../components/admin/AllModulesBankModal';
import { CrossCollegeImportModal } from '../../components/admin/QuestionBankImportModals';
import { getLanguageLabel } from '../../utils/codingLanguages';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const CATEGORY_TABS = [
    { id: 'all', label: 'All' },
    { id: 'sca', label: 'SCA / MCQ' },
    { id: 'mca', label: 'MCA' },
    { id: 'fib', label: 'FIB' },
    { id: 'numeric', label: 'Numeric' },
    { id: 'true_false', label: 'True / False' },
    { id: 'coding', label: 'Programming' }
];

const DIFFICULTY_STYLES = {
    easy: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    medium: 'bg-amber-50 text-amber-700 border-amber-200',
    hard: 'bg-rose-50 text-rose-700 border-rose-200'
};

const formatTypeBadge = (type) => {
    switch (type) {
        case 'single_correct':
        case 'mcq':
            return { label: 'SCA / MCQ', cls: 'bg-sky-50 text-[#3D7690] border-sky-200' };
        case 'multiple_correct':
        case 'multiple':
            return { label: 'MCA', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
        case 'fill_blank':
        case 'fill_blanks':
            return { label: 'FIB', cls: 'bg-cyan-50 text-cyan-800 border-cyan-200' };
        case 'numeric':
            return { label: 'Numeric', cls: 'bg-teal-50 text-teal-800 border-teal-200' };
        case 'true_false':
            return { label: 'True / False', cls: 'bg-slate-100 text-slate-700 border-slate-200' };
        case 'coding':
            return { label: 'Programming', cls: 'bg-sky-50 text-[#3D7690] border-sky-200' };
        default:
            return { label: String(type || 'MCQ').toUpperCase(), cls: 'bg-slate-100 text-slate-700 border-slate-200' };
    }
};

const QuestionBank = () => {
    const { token, user } = useAuthStore();
    const { selectedCollegeId: storeCollegeId } = useCollegeStore();
    const { collegeId: paramCollegeId } = useParams();
    const location = useLocation();
    const urlCollegeMatch = location.pathname.match(/\/college\/([a-f0-9]+)/i);
    const routeCollegeId = paramCollegeId || (urlCollegeMatch ? urlCollegeMatch[1] : null) || storeCollegeId || '';

    const isCollegeAdmin = user?.role === 'college_admin';
    const isTrainer = user?.role === 'trainer';
    const trainerCollegeIds = isTrainer
        ? [...new Set([
            ...(user?.collegeId ? [String(user.collegeId?._id || user.collegeId)] : []),
            ...(Array.isArray(user?.assignedColleges) ? user.assignedColleges.map((c) => String(c?._id || c)) : [])
        ].filter(Boolean))]
        : [];
    const isTrainerSingleCollege = isTrainer && trainerCollegeIds.length <= 1;
    const isReadOnly = ['regional_manager', 'asst_rm', 'placement'].includes(user?.role) || (isTrainer && !user?.canManageExams);
    const canCrossCollegeImport = ['super_admin', 'ops_admin', 'ast_ops_admin', 'college_admin'].includes(user?.role);

    const effectiveCollegeId = isCollegeAdmin
        ? (user?.collegeId || '')
        : isTrainer
            ? (routeCollegeId || trainerCollegeIds[0] || '')
            : routeCollegeId;

    const [colleges, setColleges] = useState([]);
    const [courses, setCourses] = useState([]);
    const [activeCollegeFilter, setActiveCollegeFilter] = useState(effectiveCollegeId);

    // Course -> Auto-fetched Modules & Named Question Banks
    const [filterCourse, setFilterCourse] = useState('');
    const [filterBankName, setFilterBankName] = useState('');
    const [availableBanks, setAvailableBanks] = useState([]);
    const [courseModules, setCourseModules] = useState([]);
    const [modulesLoading, setModulesLoading] = useState(false);
    const [filterModule, setFilterModule] = useState('all');

    // Category, difficulty, search, pagination
    const [activeCategory, setActiveCategory] = useState('all');
    const [filterDifficulty, setFilterDifficulty] = useState('');
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [categoryCounts, setCategoryCounts] = useState({
        all: 0,
        sca: 0,
        mca: 0,
        fib: 0,
        numeric: 0,
        true_false: 0,
        coding: 0
    });
    const [questions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expandedCodingIds, setExpandedCodingIds] = useState({});

    // Clean 2-modal setup (+ Edit modal)
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [editingQuestion, setEditingQuestion] = useState(null);
    const [crossImportOpen, setCrossImportOpen] = useState(false);
    const [confirmState, setConfirmState] = useState({ open: false });
    const [alertState, setAlertState] = useState({ open: false });

    useEffect(() => {
        setActiveCollegeFilter(effectiveCollegeId);
    }, [effectiveCollegeId]);

    useEffect(() => {
        const t = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 250);
        return () => clearTimeout(t);
    }, [search]);

    // Fetch Colleges & Courses
    useEffect(() => {
        if (!token) return;
        const headers = { Authorization: `Bearer ${token}` };

        if (!isCollegeAdmin) {
            axios
                .get(`${API}/admin/colleges`, { headers })
                .then((res) => {
                    const list = res.data?.data || [];
                    if (isTrainer && trainerCollegeIds.length > 0) {
                        setColleges(list.filter((c) => trainerCollegeIds.includes(String(c._id))));
                    } else {
                        setColleges(list);
                    }
                })
                .catch(() => { });
        }

        const coursesUrl = activeCollegeFilter
            ? `${API}/admin/colleges/${activeCollegeFilter}/courses`
            : `${API}/admin/courses`;
        axios
            .get(coursesUrl, { headers })
            .then((res) => {
                const list = res.data?.data || [];
                setCourses(list);
                if (filterCourse && !list.some((c) => c._id === filterCourse)) {
                    setFilterCourse('');
                    setCourseModules([]);
                    setFilterModule('all');
                }
            })
            .catch(() => setCourses([]));
    }, [token, activeCollegeFilter, isCollegeAdmin]);

    // Auto-fetch Course Modules
    const fetchCourseModules = useCallback(async () => {
        if (!filterCourse || !token) {
            setCourseModules([]);
            setFilterModule('all');
            return;
        }
        setModulesLoading(true);
        try {
            const params = new URLSearchParams();
            if (activeCollegeFilter) params.set('collegeId', activeCollegeFilter);
            if (filterBankName) params.set('bankName', filterBankName);
            const qs = params.toString() ? `?${params.toString()}` : '';
            const res = await axios.get(`${API}/question-bank/course-modules/${filterCourse}${qs}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data?.success) {
                setCourseModules(res.data.data?.modules || []);
                if (Array.isArray(res.data.data?.availableBanks)) {
                    setAvailableBanks(res.data.data.availableBanks);
                }
            }
        } catch {
            setCourseModules([]);
        } finally {
            setModulesLoading(false);
        }
    }, [filterCourse, activeCollegeFilter, filterBankName, token]);

    useEffect(() => {
        fetchCourseModules();
    }, [fetchCourseModules]);

    // Fetch Questions
    const fetchQuestions = useCallback(async () => {
        if (!token) return;
        setLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), limit: '15' });
            if (activeCollegeFilter) params.set('collegeId', activeCollegeFilter);
            if (filterCourse) params.set('courseId', filterCourse);
            if (filterBankName) params.set('bankName', filterBankName);
            if (filterModule !== 'all') params.set('moduleNumber', String(filterModule));
            if (activeCategory !== 'all') params.set('category', activeCategory);
            if (filterDifficulty) params.set('difficulty', filterDifficulty);
            if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());

            const res = await axios.get(`${API}/question-bank?${params.toString()}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data?.success) {
                setQuestions(res.data.data || []);
                setTotalPages(res.data.totalPages || 1);
                setTotalCount(res.data.totalCount || 0);
                if (Array.isArray(res.data.filters?.banks)) {
                    setAvailableBanks(res.data.filters.banks);
                }
                setCategoryCounts(
                    res.data.categoryCounts || {
                        all: 0,
                        sca: 0,
                        mca: 0,
                        fib: 0,
                        numeric: 0,
                        true_false: 0,
                        coding: 0
                    }
                );
            }
        } catch (err) {
            console.error('Fetch question bank error:', err);
        } finally {
            setLoading(false);
        }
    }, [token, page, activeCollegeFilter, filterCourse, filterBankName, filterModule, activeCategory, filterDifficulty, debouncedSearch]);

    useEffect(() => {
        fetchQuestions();
    }, [fetchQuestions]);

    const handleRefreshAll = () => {
        fetchQuestions();
        fetchCourseModules();
    };

    const handleDelete = (id) => {
        setConfirmState({
            open: true,
            title: 'Delete Question',
            message: 'Are you sure you want to permanently remove this question from the Question Bank?',
            type: 'danger',
            confirmText: 'Delete',
            onConfirm: async () => {
                try {
                    await axios.delete(`${API}/question-bank/${id}`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    setAlertState({
                        open: true,
                        title: 'Deleted',
                        message: 'Question removed from Question Bank.',
                        type: 'success'
                    });
                    handleRefreshAll();
                } catch (err) {
                    setAlertState({
                        open: true,
                        title: 'Delete Failed',
                        message: err.response?.data?.error || 'Could not delete question.',
                        type: 'error'
                    });
                }
            }
        });
    };

    const selectedCourseObj = courses.find((c) => c._id === filterCourse);

    return (
        <div className="px-1 sm:px-2 py-1 space-y-6 pb-10">
            {/* Clean Light Header with Only 2 Clear Actions */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#3D7690] uppercase tracking-wide mb-1">
                        <Database size={12} />
                        Course &amp; Module Repository
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900">Question Bank</h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        Manage SCA / MCQ, MCA, FIB, Numeric, and Programming questions organized by Course and Module.
                    </p>
                </div>

                {!isReadOnly && (
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        {canCrossCollegeImport && (
                            <button
                                type="button"
                                onClick={() => setCrossImportOpen(true)}
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer"
                            >
                                <Building2 size={15} className="text-[#5899B5]" />
                                Import from College
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => setCreateModalOpen(true)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold shadow-2xs transition cursor-pointer"
                        >
                            <Plus size={15} />
                            Create Question Bank
                        </button>
                    </div>
                )}
            </div>

            {/* Clean Filter Bar + Auto-Fetched Modules + Category Tabs */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    {!isCollegeAdmin && !routeCollegeId && !isTrainerSingleCollege && (
                        <div>
                            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">
                                College
                            </label>
                            <select
                                value={activeCollegeFilter}
                                onChange={(e) => {
                                    setActiveCollegeFilter(e.target.value);
                                    setFilterBankName('');
                                    setPage(1);
                                }}
                                className="w-full h-11 px-4 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#5899B5]"
                            >
                                <option value="">All Colleges</option>
                                {colleges.map((c) => (
                                    <option key={c._id} value={c._id}>
                                        {c.name} ({c.code})
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">
                            Course
                        </label>
                        <select
                            value={filterCourse}
                            onChange={(e) => {
                                setFilterCourse(e.target.value);
                                setFilterBankName('');
                                setFilterModule('all');
                                setPage(1);
                            }}
                            className="w-full h-11 px-4 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#5899B5]"
                        >
                            <option value="">All Courses</option>
                            {courses.map((c) => (
                                <option key={c._id} value={c._id}>
                                    {c.name} ({c.code}) — {c.modulesCount || 5} Modules
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">
                            Question Bank (Version)
                        </label>
                        <select
                            value={filterBankName}
                            onChange={(e) => {
                                setFilterBankName(e.target.value);
                                setPage(1);
                            }}
                            className="w-full h-11 px-4 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#5899B5]"
                        >
                            <option value="">All Question Banks ({availableBanks.length})</option>
                            {availableBanks.map((b) => (
                                <option key={b.bankName} value={b.bankName}>
                                    {b.bankName} ({b.totalQuestions} Qs)
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">
                            Difficulty
                        </label>
                        <select
                            value={filterDifficulty}
                            onChange={(e) => {
                                setFilterDifficulty(e.target.value);
                                setPage(1);
                            }}
                            className="w-full h-11 px-4 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#5899B5]"
                        >
                            <option value="">All Difficulties</option>
                            <option value="easy">Easy</option>
                            <option value="medium">Medium</option>
                            <option value="hard">Hard</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">
                            Search
                        </label>
                        <div className="relative">
                            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search question text or title..."
                                className="w-full h-11 pl-10 pr-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:border-[#5899B5]"
                            />
                        </div>
                    </div>
                </div>

                {/* Auto-Fetched Course Modules Strip */}
                {filterCourse && (
                    <div className="pt-3.5 border-t border-slate-100 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-slate-600 inline-flex items-center gap-1.5 mr-1">
                            <Layers size={13} className="text-[#5899B5]" />
                            {selectedCourseObj?.name}: {modulesLoading ? 'Loading...' : `${courseModules.length} Modules`}
                        </span>
                        <button
                            type="button"
                            onClick={() => {
                                setFilterModule('all');
                                setPage(1);
                            }}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${filterModule === 'all'
                                    ? 'bg-[#5899B5] text-white border-[#5899B5]'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                }`}
                        >
                            All Modules
                        </button>
                        {courseModules.map((m) => {
                            const active = Number(filterModule) === m.moduleNumber;
                            return (
                                <button
                                    key={m.moduleNumber}
                                    type="button"
                                    onClick={() => {
                                        setFilterModule(m.moduleNumber);
                                        setPage(1);
                                    }}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${active
                                            ? 'bg-[#5899B5] text-white border-[#5899B5]'
                                            : 'bg-white text-slate-700 border-slate-200 hover:border-[#5899B5]'
                                        }`}
                                >
                                    <span>{m.label}</span>
                                    <span
                                        className={`px-1.5 rounded text-[10px] font-mono ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                                            }`}
                                    >
                                        {m.questionCount}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Separated Category Tabs */}
                <div className="pt-3.5 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                    {CATEGORY_TABS.map((tab) => {
                        const active = activeCategory === tab.id;
                        const count = categoryCounts[tab.id] || 0;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => {
                                    setActiveCategory(tab.id);
                                    setPage(1);
                                }}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${active
                                        ? 'bg-sky-50 text-[#3D7690] border-[#5899B5]'
                                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                    }`}
                            >
                                {tab.id === 'coding' && <Code2 size={13} />}
                                <span>{tab.label}</span>
                                <span
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${active ? 'bg-[#5899B5] text-white' : 'bg-slate-100 text-slate-500'
                                        }`}
                                >
                                    {count}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Question List */}
            {loading ? (
                <div className="py-16 flex flex-col items-center justify-center gap-2 bg-white border border-slate-200 rounded-xl">
                    <Loader2 size={24} className="animate-spin text-[#5899B5]" />
                    <p className="text-xs text-slate-400">Loading questions...</p>
                </div>
            ) : questions.length === 0 ? (
                <div className="py-14 px-6 text-center bg-white border border-slate-200 rounded-xl space-y-2.5">
                    <div className="w-11 h-11 mx-auto rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center">
                        <BookOpen size={20} />
                    </div>
                    <h3 className="text-sm font-bold text-slate-800">No questions found</h3>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                        Click &ldquo;Create Question Bank&rdquo; to upload via Excel or add questions manually for single or multiple modules.
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {questions.map((q) => {
                        const badge = formatTypeBadge(q.type);
                        const isCoding = q.type === 'coding';
                        const cd = q.codingDetails || {};
                        const publicTests = (cd.testCases || []).filter((tc) => !tc.isHidden).length;
                        const privateTests = (cd.testCases || []).filter((tc) => tc.isHidden).length;
                        const expanded = Boolean(expandedCodingIds[q._id]);

                        return (
                            <div
                                key={q._id}
                                className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition space-y-3"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className={`px-2.5 py-0.5 rounded-md border text-[10.5px] font-bold uppercase ${badge.cls}`}>
                                            {badge.label}
                                        </span>
                                        <span className="px-2.5 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-[#3D7690] text-[10.5px] font-semibold inline-flex items-center gap-1">
                                            <Database size={11} /> {q.bankName || 'Default Question Bank'}
                                        </span>
                                        <span className="px-2.5 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-slate-700 text-[10.5px] font-semibold inline-flex items-center gap-1">
                                            <Layers size={11} className="text-[#5899B5]" /> {q.moduleName || `Module ${q.moduleNumber || 1}`}
                                        </span>
                                        {q.courseId?.name && (
                                            <span className="px-2.5 py-0.5 rounded-md bg-slate-50 text-slate-600 text-[10.5px] font-medium inline-flex items-center gap-1">
                                                <BookOpen size={11} /> {q.courseId.name}
                                            </span>
                                        )}
                                        <span
                                            className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase ${DIFFICULTY_STYLES[q.difficulty] || DIFFICULTY_STYLES.medium
                                                }`}
                                        >
                                            {q.difficulty || 'medium'}
                                        </span>
                                        <span className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-[10.5px] font-mono font-semibold text-slate-600">
                                            {q.points} pts
                                        </span>
                                        {q.importedFromCollegeId?.name && (
                                            <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-semibold inline-flex items-center gap-1">
                                                <Building2 size={10} /> From {q.importedFromCollegeId.name}
                                            </span>
                                        )}
                                    </div>

                                    {!isReadOnly && (
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditingQuestion(q);
                                                    setEditModalOpen(true);
                                                }}
                                                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-[#3D7690] hover:border-[#5899B5] transition cursor-pointer"
                                                title="Edit question"
                                            >
                                                <Pencil size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(q._id)}
                                                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-300 transition cursor-pointer"
                                                title="Delete question"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {isCoding ? (
                                    <div className="space-y-3">
                                        <div>
                                            <h3 className="text-sm font-bold text-slate-900">
                                                {cd.title || 'Programming Question'}
                                            </h3>
                                            <p className="text-xs sm:text-sm text-slate-600 mt-1 whitespace-pre-wrap leading-relaxed">
                                                {q.text}
                                            </p>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold">
                                                <Eye size={12} /> {publicTests} Public
                                            </span>
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-700 font-semibold">
                                                <Lock size={12} /> {privateTests} Private
                                            </span>
                                            {(cd.allowedLanguages || []).map((langId) => (
                                                <span
                                                    key={langId}
                                                    className="px-2 py-1 rounded-md bg-sky-50 text-[#3D7690] font-mono font-semibold"
                                                >
                                                    {getLanguageLabel(langId)}
                                                </span>
                                            ))}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setExpandedCodingIds((prev) => ({
                                                        ...prev,
                                                        [q._id]: !prev[q._id]
                                                    }))
                                                }
                                                className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[#3D7690] hover:underline cursor-pointer"
                                            >
                                                {expanded ? 'Hide Details' : 'View Details & Sample Code'}
                                                {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                            </button>
                                        </div>

                                        {expanded && (
                                            <div className="pt-3 border-t border-slate-100 space-y-3 text-xs">
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                    {cd.inputFormat && (
                                                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                                                            <span className="block text-[10px] font-bold uppercase text-slate-400">Input Format</span>
                                                            <p className="text-slate-700 mt-1 whitespace-pre-wrap">{cd.inputFormat}</p>
                                                        </div>
                                                    )}
                                                    {cd.outputFormat && (
                                                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                                                            <span className="block text-[10px] font-bold uppercase text-slate-400">Output Format</span>
                                                            <p className="text-slate-700 mt-1 whitespace-pre-wrap">{cd.outputFormat}</p>
                                                        </div>
                                                    )}
                                                    {cd.constraints && (
                                                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                                                            <span className="block text-[10px] font-bold uppercase text-slate-400">Constraints</span>
                                                            <p className="text-slate-800 font-mono mt-1 whitespace-pre-wrap">{cd.constraints}</p>
                                                        </div>
                                                    )}
                                                    {cd.example && (
                                                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                                                            <span className="block text-[10px] font-bold uppercase text-slate-400">Example</span>
                                                            <p className="text-slate-800 font-mono mt-1 whitespace-pre-wrap">{cd.example}</p>
                                                        </div>
                                                    )}
                                                </div>
                                                {cd.explanation && (
                                                    <div className="p-3 rounded-lg bg-sky-50/60 border border-sky-200 text-slate-700">
                                                        <b className="text-slate-900">Explanation:</b> {cd.explanation}
                                                    </div>
                                                )}
                                                {cd.starterCodes?.[cd.defaultLanguage || 'python'] && (
                                                    <div className="rounded-lg border border-slate-200 overflow-hidden bg-slate-50">
                                                        <div className="px-3.5 py-2 bg-slate-100 border-b border-slate-200 text-[11px] font-mono font-semibold text-slate-700">
                                                            Sample Code ({getLanguageLabel(cd.defaultLanguage || 'python')})
                                                        </div>
                                                        <pre className="p-3.5 text-xs font-mono text-slate-800 bg-white overflow-x-auto">
                                                            {cd.starterCodes[cd.defaultLanguage || 'python']}
                                                        </pre>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="space-y-2.5">
                                        <p className="text-sm font-medium text-slate-900 leading-relaxed whitespace-pre-wrap">
                                            {q.text}
                                        </p>

                                        {q.options?.choices?.length > 0 && (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                {q.options.choices.map((c, idx) => (
                                                    <div
                                                        key={c.id || idx}
                                                        className={`px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${c.isCorrect
                                                                ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                                                                : 'bg-slate-50 border-slate-200 text-slate-600'
                                                            }`}
                                                    >
                                                        <span>
                                                            <b className="mr-1.5">{String.fromCharCode(65 + idx)}.</b>
                                                            {c.text}
                                                        </span>
                                                        {c.isCorrect && <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />}
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {q.correctAnswerText && (
                                            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                                                <span>Answer:</span>
                                                <code className="font-mono">{q.correctAnswerText}</code>
                                            </div>
                                        )}

                                        {q.explanation && (
                                            <p className="text-xs text-slate-500">
                                                <b className="text-slate-700">Explanation:</b> {q.explanation}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between pt-2">
                            <span className="text-xs text-slate-500">
                                Page {page} of {totalPages} ({totalCount} questions)
                            </span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={page <= 1}
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
                                >
                                    <ChevronLeft size={14} /> Prev
                                </button>
                                <button
                                    type="button"
                                    disabled={page >= totalPages}
                                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
                                >
                                    Next <ChevronRight size={14} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Unified Create Question Bank Modal (Single/Multiple Modules + Optional Programming + Excel/Manual) */}
            <AllModulesBankModal
                isOpen={createModalOpen}
                onClose={() => setCreateModalOpen(false)}
                onSaved={handleRefreshAll}
                token={token}
                colleges={colleges}
                courses={courses}
                defaultCollegeId={activeCollegeFilter || effectiveCollegeId || user?.collegeId || ''}
                defaultCourseId={filterCourse}
                defaultBankName={filterBankName}
                isCollegeAdmin={isCollegeAdmin || Boolean(routeCollegeId) || isTrainerSingleCollege}
            />

            {/* Edit Existing Question Modal */}
            <QuestionBankFormModal
                isOpen={editModalOpen}
                onClose={() => {
                    setEditModalOpen(false);
                    setEditingQuestion(null);
                }}
                onSaved={(msg) => {
                    setAlertState({ open: true, title: 'Saved', message: msg, type: 'success' });
                    handleRefreshAll();
                }}
                token={token}
                colleges={colleges}
                courses={courses}
                defaultCollegeId={activeCollegeFilter || effectiveCollegeId || user?.collegeId || ''}
                defaultCourseId={filterCourse}
                defaultBankName={filterBankName}
                defaultModuleNumber={filterModule !== 'all' ? Number(filterModule) : 1}
                editingQuestion={editingQuestion}
                isCollegeAdmin={isCollegeAdmin || Boolean(routeCollegeId) || isTrainerSingleCollege}
            />

            {/* Cross-College Question Bank Import Modal */}
            <CrossCollegeImportModal
                isOpen={crossImportOpen}
                onClose={() => setCrossImportOpen(false)}
                onImported={handleRefreshAll}
                token={token}
                colleges={colleges}
                courses={courses}
                defaultTargetCollegeId={activeCollegeFilter || user?.collegeId || ''}
                isCollegeAdmin={isCollegeAdmin || Boolean(routeCollegeId)}
            />

            <ConfirmModal
                isOpen={confirmState.open}
                onClose={() => setConfirmState({ ...confirmState, open: false })}
                onConfirm={confirmState.onConfirm}
                title={confirmState.title}
                message={confirmState.message}
                type={confirmState.type}
                confirmText={confirmState.confirmText}
            />

            <AlertModal
                isOpen={alertState.open}
                onClose={() => setAlertState({ ...alertState, open: false })}
                title={alertState.title}
                message={alertState.message}
                type={alertState.type}
            />
        </div>
    );
};

export default QuestionBank;
