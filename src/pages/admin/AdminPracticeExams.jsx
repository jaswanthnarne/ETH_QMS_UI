import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import {
    BookOpen,
    Calculator,
    MessageSquare,
    Brain,
    Compass,
    Code2,
    Layers,
    Target,
    Award,
    Plus,
    Edit3,
    Trash2,
    Copy,
    Lock,
    Unlock,
    Eye,
    EyeOff,
    Clock,
    RotateCcw,
    Upload,
    Download,
    Search,
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    FileSpreadsheet,
    Users,
    Building2,
    Globe,
    X,
    Check,
    AlertTriangle,
    Loader2,
    Database,
    Shuffle,
    ShieldAlert,
    Video,
    Mic,
    Monitor,
    BarChart3
} from 'lucide-react';
import useAuthStore from '../../store/authStore';
import useCollegeStore from '../../store/collegeStore';
import { useToastStore } from '../../store/toastStore';
import ExamQuestionBankConnectorModal from '../../components/admin/ExamQuestionBankConnectorModal';
import PaperSectionModeCard from '../../components/admin/PaperSectionModeCard';
import PracticeExamResultsModal from '../../components/admin/PracticeExamResultsModal';
import {
    CODING_LANGUAGES,
    ALL_LANGUAGE_IDS,
    createDefaultCodingDetails
} from '../../utils/codingLanguages';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const SMOOTH_EASE = [0.22, 1, 0.36, 1];

export const PRACTICE_ICON_MAP = {
    BookOpen,
    Calculator,
    MessageSquare,
    Brain,
    Compass,
    Code2,
    Layers,
    Target,
    Award
};

const ICON_OPTIONS = Object.keys(PRACTICE_ICON_MAP);

const EMPTY_CATEGORY_FORM = {
    name: '',
    description: '',
    iconName: 'BookOpen',
    targetScope: 'global',
    targetColleges: [],
    targetBatches: [],
    isLocked: false,
    lockMessage: 'This category is currently locked by your administrator.',
    isHidden: false,
    displayOrder: 1
};

const DEFAULT_PRACTICE_SETTINGS = {
    shuffleQuestions: false,
    shuffleOptions: false,
    showExplanations: true,
    showResultImmediately: true,
    enableNegativeMarking: false,
    negativeMarkValue: 0.25,
    allowCopyPaste: false,
    blockTabSwitch: true,
    maxTabSwitches: 3,
    blockDevTools: true,
    blockScreenshots: true,
    blockExtensions: true,
    requireFullscreen: true,
    requireWebcam: false,
    requireMic: false,
    requireScreenshare: false
};

const DEFAULT_DYNAMIC_BANK_PAPER = {
    enabled: false,
    mcqMode: 'fixed',
    codingMode: 'fixed',
    sourceCollegeId: '',
    sourceCourseId: '',
    sourceCourseName: '',
    selectedModules: [],
    programmingMode: 'include',
    objectiveCategories: ['sca', 'mca', 'fib', 'numeric', 'true_false'],
    difficulty: '',
    mcqCount: 10,
    mcqMarks: 1,
    codingCount: 1,
    codingMarks: 10
};

const createEmptyExamForm = (categoryId = '', nextSeries = 1) => ({
    categoryId,
    title: `Practice Exam ${nextSeries}`,
    description: '',
    instructions: [
        'Read every question carefully before clicking randomly like it is a lottery ticket.',
        'Full-screen mode is mandatory — the exam only starts once your browser enters fullscreen.',
        'Need a breather? Use the Pause button to freeze the timer (questions stay hidden while paused).',
        'No ChatGPT, no Google, and no texting your topper friend — this practice builds your own placement edge.'
    ],
    examType: 'practice_series',
    seriesNumber: nextSeries,
    chapterNumber: '',
    chapterName: '',
    difficulty: 'Intermediate',
    targetScope: 'inherit',
    targetColleges: [],
    targetBatches: [],
    isLocked: false,
    lockMessage: 'This practice exam is currently locked by your administrator.',
    isHidden: false,
    durationMinutes: 15,
    maxAttempts: 0,
    passingPercentage: 40,
    settings: { ...DEFAULT_PRACTICE_SETTINGS },
    dynamicBankPaper: { ...DEFAULT_DYNAMIC_BANK_PAPER },
    questionBankBlueprint: null,
    questions: []
});

const createBlankCodingQuestion = () => ({
    type: 'coding',
    text: '',
    points: 10,
    difficulty: 'Medium',
    topicTag: '',
    explanation: '',
    correctAnswerText: '',
    options: [],
    codingDetails: createDefaultCodingDetails()
});

const createBlankQuestion = () => ({
    type: 'single_correct',
    text: '',
    points: 1,
    difficulty: 'Medium',
    topicTag: '',
    explanation: '',
    correctAnswerText: '',
    options: [
        { id: 'A', text: '', isCorrect: true },
        { id: 'B', text: '', isCorrect: false },
        { id: 'C', text: '', isCorrect: false },
        { id: 'D', text: '', isCorrect: false }
    ]
});

const AdminPracticeExams = () => {
    const { token, user } = useAuthStore();
    const { selectedCollegeId: storeCollegeId } = useCollegeStore();
    const { collegeId: paramCollegeId } = useParams();
    const location = useLocation();
    const urlCollegeMatch = location.pathname.match(/\/college\/([a-f0-9]+)/i);
    const trainerCollegeIds = user?.role === 'trainer'
        ? [...new Set([
            ...(user?.collegeId ? [String(user.collegeId?._id || user.collegeId)] : []),
            ...(Array.isArray(user?.assignedColleges) ? user.assignedColleges.map((c) => String(c?._id || c)) : [])
        ].filter(Boolean))]
        : [];
    const isolatedCollegeId =
        paramCollegeId ||
        (urlCollegeMatch ? urlCollegeMatch[1] : '') ||
        storeCollegeId ||
        (user?.role === 'college_admin' ? String(user.collegeId || '') : '') ||
        (user?.role === 'trainer' && trainerCollegeIds.length === 1 ? trainerCollegeIds[0] : '');
    const addToast = useToastStore((s) => s.show);
    const isTrainer = user?.role === 'trainer';
    const canManage =
        ['super_admin', 'ops_admin', 'ast_ops_admin', 'college_admin'].includes(user?.role) ||
        (isTrainer && Boolean(user?.canManageExams));

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [categories, setCategories] = useState([]);
    const [exams, setExams] = useState([]);
    const [colleges, setColleges] = useState([]);
    const [batches, setBatches] = useState([]);
    const [scopedBatches, setScopedBatches] = useState([]);
    const [resultsModal, setResultsModal] = useState({ open: false, exam: null, category: null });
    const [isCollegeAdmin, setIsCollegeAdmin] = useState(false);

    // Navigation & Filters
    const [selectedCategoryId, setSelectedCategoryId] = useState(null);
    const [examTypeFilter, setExamTypeFilter] = useState('all'); // 'all' | 'practice_series' | 'chapter_wise'
    const [searchQuery, setSearchQuery] = useState('');

    // Category Modal State
    const [catModalOpen, setCatModalOpen] = useState(false);
    const [editingCategoryId, setEditingCategoryId] = useState(null);
    const [catForm, setCatForm] = useState(EMPTY_CATEGORY_FORM);
    const [catBatchFilterCollege, setCatBatchFilterCollege] = useState('all');

    // Exam Builder State (Full-Page Editor when open)
    const [examBuilderOpen, setExamBuilderOpen] = useState(false);
    const [editingExamId, setEditingExamId] = useState(null);
    const [examForm, setExamForm] = useState(createEmptyExamForm());
    const [builderTab, setBuilderTab] = useState('config'); // 'config' | 'questions'
    const [examBatchFilterCollege, setExamBatchFilterCollege] = useState('all');
    const [uploadingExcel, setUploadingExcel] = useState(false);
    const [uploadMode, setUploadMode] = useState('append'); // 'append' | 'replace'
    const [excelWarnings, setExcelWarnings] = useState([]);
    const [bankModalOpen, setBankModalOpen] = useState(false);
    const [bankDefaultMode, setBankDefaultMode] = useState('include');
    const [activeCodingLangTab, setActiveCodingLangTab] = useState({});
    const fileInputRef = useRef(null);

    const authHeaders = useMemo(
        () => ({ Authorization: `Bearer ${token}` }),
        [token]
    );

    const fetchAll = async () => {
        if (!token) return;
        setLoading(true);
        try {
            const overviewQuery = !isTrainer && isolatedCollegeId ? `?collegeId=${isolatedCollegeId}` : '';
            const [ovRes, targetRes] = await Promise.all([
                axios.get(`${API_BASE}/practice-exams/admin/overview${overviewQuery}`, { headers: authHeaders }),
                canManage
                    ? axios
                          .get(`${API_BASE}/practice-exams/admin/targets`, { headers: authHeaders })
                          .catch(() => ({ data: {} }))
                    : Promise.resolve({ data: {} })
            ]);
            if (ovRes.data?.success) {
                setCategories(ovRes.data.categories || []);
                setExams(ovRes.data.exams || []);
                setScopedBatches(ovRes.data.scopedBatches || []);
            }
            if (targetRes.data?.success) {
                setColleges(targetRes.data.colleges || []);
                setBatches(targetRes.data.batches || []);
                setIsCollegeAdmin(Boolean(targetRes.data.isCollegeAdmin));
            }
        } catch (err) {
            addToast(err?.response?.data?.error || 'Failed to load Practice Exams', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAll();
    }, [token, canManage, isolatedCollegeId]);

    const selectedCategory = useMemo(
        () => categories.find((c) => String(c._id) === String(selectedCategoryId)) || null,
        [categories, selectedCategoryId]
    );

    const filteredCategoryExams = useMemo(() => {
        if (!selectedCategory) return [];
        return exams.filter((ex) => {
            if (String(ex.categoryId) !== String(selectedCategory._id)) return false;
            if (examTypeFilter === 'chapter_wise' && ex.examType !== 'chapter_wise') return false;
            if (examTypeFilter === 'practice_series' && ex.examType === 'chapter_wise') return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                return (
                    ex.title?.toLowerCase().includes(q) ||
                    ex.chapterName?.toLowerCase().includes(q) ||
                    ex.description?.toLowerCase().includes(q)
                );
            }
            return true;
        });
    }, [exams, selectedCategory, examTypeFilter, searchQuery]);

    /* ─────────────────── Excel Template Download ─────────────────── */
    const handleDownloadTemplate = async () => {
        try {
            const res = await axios.get(`${API_BASE}/practice-exams/template/excel`, {
                headers: authHeaders,
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'Ethnotech_Practice_Exam_Template.xlsx');
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            addToast('Excel template downloaded!', 'success');
        } catch {
            addToast('Failed to download Excel template', 'error');
        }
    };

    /* ─────────────────── Excel / CSV Upload & Parse ─────────────────── */
    const handleExcelUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadingExcel(true);
        setExcelWarnings([]);
        try {
            const formData = new FormData();
            formData.append('file', file);
            const res = await axios.post(`${API_BASE}/practice-exams/parse-excel`, formData, {
                headers: {
                    ...authHeaders,
                    'Content-Type': 'multipart/form-data'
                }
            });

            if (res.data?.success && Array.isArray(res.data.questions)) {
                const importedInstructions = Array.isArray(res.data.instructions)
                    ? res.data.instructions.filter(Boolean)
                    : [];
                setExamForm((prev) => ({
                    ...prev,
                    instructions:
                        importedInstructions.length > 0
                            ? importedInstructions
                            : prev.instructions,
                    questions:
                        uploadMode === 'replace'
                            ? res.data.questions
                            : [...prev.questions, ...res.data.questions]
                }));
                setExcelWarnings(res.data.warnings || []);
                addToast(
                    `Imported ${res.data.questions.length} question(s)${
                        importedInstructions.length > 0
                            ? ` + ${importedInstructions.length} exam instruction(s)`
                            : ''
                    } from ${file.name}!`,
                    'success'
                );
            }
        } catch (err) {
            addToast(err?.response?.data?.error || 'Failed to parse Excel question paper', 'error');
        } finally {
            setUploadingExcel(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    /* ─────────────────── Category CRUD Handlers ─────────────────── */
    const openCreateCategory = () => {
        setEditingCategoryId(null);
        setCatForm({
            ...EMPTY_CATEGORY_FORM,
            targetScope: isCollegeAdmin ? 'college' : 'global',
            targetColleges: isCollegeAdmin && colleges[0] ? [colleges[0]._id] : [],
            displayOrder: categories.length + 1
        });
        setCatModalOpen(true);
    };

    const openEditCategory = (cat) => {
        setEditingCategoryId(cat._id);
        setCatForm({
            name: cat.name || '',
            description: cat.description || '',
            iconName: cat.iconName || 'BookOpen',
            targetScope: cat.targetScope || 'global',
            targetColleges: (cat.targetColleges || []).map((c) => (c._id ? String(c._id) : String(c))),
            targetBatches: (cat.targetBatches || []).map((b) => (b._id ? String(b._id) : String(b))),
            isLocked: Boolean(cat.isLocked),
            lockMessage: cat.lockMessage || 'This category is currently locked by your administrator.',
            isHidden: Boolean(cat.isHidden),
            displayOrder: cat.displayOrder || 1
        });
        setCatModalOpen(true);
    };

    const handleSaveCategory = async (e) => {
        e.preventDefault();
        if (!catForm.name.trim()) return;
        setSaving(true);
        try {
            if (editingCategoryId) {
                await axios.put(
                    `${API_BASE}/practice-exams/categories/${editingCategoryId}`,
                    catForm,
                    { headers: authHeaders }
                );
                addToast('Practice category updated!', 'success');
            } else {
                await axios.post(`${API_BASE}/practice-exams/categories`, catForm, {
                    headers: authHeaders
                });
                addToast('Practice category created!', 'success');
            }
            setCatModalOpen(false);
            fetchAll();
        } catch (err) {
            addToast(err?.response?.data?.error || 'Failed to save category', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleQuickToggleCategory = async (cat, field) => {
        try {
            await axios.put(
                `${API_BASE}/practice-exams/categories/${cat._id}`,
                { [field]: !cat[field] },
                { headers: authHeaders }
            );
            addToast(
                field === 'isLocked'
                    ? !cat.isLocked
                        ? `Locked "${cat.name}"`
                        : `Unlocked "${cat.name}"`
                    : !cat.isHidden
                      ? `Hidden "${cat.name}" from students`
                      : `Published "${cat.name}" to students`,
                'success'
            );
            fetchAll();
        } catch {
            addToast('Failed to update category state', 'error');
        }
    };

    const handleDeleteCategory = async (cat) => {
        if (!window.confirm(`Delete category "${cat.name}" and all practice exams inside it?`)) return;
        try {
            await axios.delete(`${API_BASE}/practice-exams/categories/${cat._id}`, {
                headers: authHeaders
            });
            if (String(selectedCategoryId) === String(cat._id)) setSelectedCategoryId(null);
            addToast('Category deleted', 'success');
            fetchAll();
        } catch {
            addToast('Failed to delete category', 'error');
        }
    };

    /* ─────────────────── Practice Exam CRUD Handlers ─────────────────── */
    const openCreateExam = (catId, presetType = 'practice_series') => {
        const catExams = exams.filter((e) => String(e.categoryId) === String(catId));
        const nextNum =
            presetType === 'chapter_wise'
                ? catExams.filter((e) => e.examType === 'chapter_wise').length + 1
                : catExams.filter((e) => e.examType !== 'chapter_wise').length + 1;

        setEditingExamId(null);
        setExamForm({
            ...createEmptyExamForm(catId, nextNum),
            examType: presetType,
            title:
                presetType === 'chapter_wise'
                    ? `Chapter ${nextNum}: Topic Assessment`
                    : `Practice Exam ${nextNum}`,
            chapterNumber: presetType === 'chapter_wise' ? nextNum : '',
            dynamicBankPaper: {
                ...DEFAULT_DYNAMIC_BANK_PAPER,
                sourceCollegeId: isolatedCollegeId || ''
            }
        });
        setBuilderTab('details');
        setExcelWarnings([]);
        setExamBuilderOpen(true);
    };

    const openEditExam = async (ex) => {
        let fullExam = ex;
        if (!Array.isArray(ex.questions)) {
            try {
                const res = await axios.get(`${API_BASE}/practice-exams/admin/exams/${ex._id}`, {
                    headers: authHeaders
                });
                if (res.data?.success && res.data.data) {
                    fullExam = res.data.data;
                }
            } catch (err) {
                addToast(err?.response?.data?.error || 'Failed to load exam questions', 'error');
                return;
            }
        }
        setEditingExamId(fullExam._id);
        setExamForm({
            categoryId: String(fullExam.categoryId),
            title: fullExam.title || '',
            description: fullExam.description || '',
            instructions: Array.isArray(fullExam.instructions) ? fullExam.instructions : [],
            examType: fullExam.examType || 'practice_series',
            seriesNumber: fullExam.seriesNumber || 1,
            chapterNumber: fullExam.chapterNumber || '',
            chapterName: fullExam.chapterName || '',
            difficulty: fullExam.difficulty || 'Intermediate',
            targetScope: fullExam.targetScope || 'inherit',
            targetColleges: (fullExam.targetColleges || []).map((c) => (c._id ? String(c._id) : String(c))),
            targetBatches: (fullExam.targetBatches || []).map((b) => (b._id ? String(b._id) : String(b))),
            isLocked: Boolean(fullExam.isLocked),
            lockMessage: fullExam.lockMessage || 'This practice exam is currently locked by your administrator.',
            isHidden: Boolean(fullExam.isHidden),
            durationMinutes: fullExam.durationMinutes ?? 15,
            maxAttempts: fullExam.maxAttempts ?? 0,
            passingPercentage: fullExam.passingPercentage ?? 40,
            settings: {
                ...DEFAULT_PRACTICE_SETTINGS,
                ...(fullExam.settings || {}),
                shuffleQuestions: Boolean(fullExam.settings?.shuffleQuestions),
                shuffleOptions: Boolean(fullExam.settings?.shuffleOptions),
                showExplanations: fullExam.settings?.showExplanations !== false,
                showResultImmediately: fullExam.settings?.showResultImmediately !== false,
                enableNegativeMarking: Boolean(fullExam.settings?.enableNegativeMarking),
                negativeMarkValue: Number(fullExam.settings?.negativeMarkValue || 0.25)
            },
            dynamicBankPaper: {
                ...DEFAULT_DYNAMIC_BANK_PAPER,
                ...(fullExam.dynamicBankPaper || {}),
                mcqMode:
                    fullExam.dynamicBankPaper?.mcqMode ||
                    (fullExam.dynamicBankPaper?.enabled
                        ? fullExam.dynamicBankPaper.programmingMode === 'only'
                            ? 'none'
                            : 'random'
                        : 'fixed'),
                codingMode:
                    fullExam.dynamicBankPaper?.codingMode ||
                    (fullExam.dynamicBankPaper?.enabled
                        ? fullExam.dynamicBankPaper.programmingMode === 'exclude'
                            ? 'none'
                            : 'random'
                        : 'fixed'),
                sourceCollegeId: fullExam.dynamicBankPaper?.sourceCollegeId
                    ? String(fullExam.dynamicBankPaper.sourceCollegeId)
                    : '',
                sourceCourseId: fullExam.dynamicBankPaper?.sourceCourseId
                    ? String(fullExam.dynamicBankPaper.sourceCourseId)
                    : ''
            },
            questionBankBlueprint: fullExam.questionBankBlueprint || null,
            questions: (fullExam.questions || []).map((q) => ({
                ...q,
                options: Array.isArray(q.options) ? q.options : [],
                ...(q.type === 'coding'
                    ? { codingDetails: { ...createDefaultCodingDetails(), ...(q.codingDetails || {}) } }
                    : {})
            }))
        });
        setBuilderTab('details');
        setExcelWarnings([]);
        setExamBuilderOpen(true);
    };

    const handleSaveExam = async () => {
        if (!examForm.title.trim() || !examForm.categoryId) {
            addToast('Exam title and category are required', 'error');
            return;
        }
        setSaving(true);
        try {
            if (editingExamId) {
                await axios.put(`${API_BASE}/practice-exams/exams/${editingExamId}`, examForm, {
                    headers: authHeaders
                });
                addToast('Practice exam saved!', 'success');
            } else {
                await axios.post(`${API_BASE}/practice-exams/exams`, examForm, {
                    headers: authHeaders
                });
                addToast('Practice exam created!', 'success');
            }
            setExamBuilderOpen(false);
            fetchAll();
        } catch (err) {
            addToast(err?.response?.data?.error || 'Failed to save practice exam', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleQuickToggleExam = async (ex, field) => {
        try {
            await axios.put(
                `${API_BASE}/practice-exams/exams/${ex._id}`,
                { [field]: !ex[field] },
                { headers: authHeaders }
            );
            addToast(
                field === 'isLocked'
                    ? !ex.isLocked
                        ? `Locked "${ex.title}"`
                        : `Unlocked "${ex.title}"`
                    : !ex.isHidden
                      ? `Hidden "${ex.title}" from students`
                      : `Visible "${ex.title}" to allotted students`,
                'success'
            );
            fetchAll();
        } catch {
            addToast('Failed to update exam status', 'error');
        }
    };

    const handleDuplicateExam = async (ex) => {
        try {
            await axios.post(
                `${API_BASE}/practice-exams/exams/${ex._id}/duplicate`,
                {},
                { headers: authHeaders }
            );
            addToast(`Duplicated "${ex.title}"`, 'success');
            fetchAll();
        } catch {
            addToast('Failed to duplicate exam', 'error');
        }
    };

    const handlePracticeBankImport = (mappedQs, meta = {}) => {
        if (!Array.isArray(mappedQs) || mappedQs.length === 0) return;
        const addedMcq = mappedQs.filter((q) => q.type !== 'coding').length;
        const addedCode = mappedQs.filter((q) => q.type === 'coding').length;
        const addedMarks = mappedQs.reduce((sum, q) => sum + (Number(q.points) || 1), 0);

        setExamForm((prev) => {
            let nextQuestions;
            if (meta.replaceExisting) {
                if (meta.programmingMode === 'only') {
                    nextQuestions = [...(prev.questions || []).filter((q) => q.type !== 'coding'), ...mappedQs];
                } else if (meta.programmingMode === 'exclude') {
                    nextQuestions = [...mappedQs, ...(prev.questions || []).filter((q) => q.type === 'coding')];
                } else {
                    nextQuestions = mappedQs;
                }
            } else {
                nextQuestions = [...(prev.questions || []), ...mappedQs];
            }
            return {
                ...prev,
                questionBankBlueprint: meta.blueprint || prev.questionBankBlueprint,
                questions: nextQuestions
            };
        });

        const modeLabel = meta.blueprint?.generationMode === 'random' ? 'Randomly scheduled' : 'Imported';
        addToast(
            `${modeLabel} ${addedMcq} MCQ + ${addedCode} Coding (${addedMarks} Marks) from Question Bank!`,
            'success'
        );
        setBuilderTab(addedCode > 0 && addedMcq === 0 ? 'coding' : 'questions');
    };

    const handleDeleteExam = async (ex) => {
        if (!window.confirm(`Delete practice exam "${ex.title}" permanently?`)) return;
        try {
            await axios.delete(`${API_BASE}/practice-exams/exams/${ex._id}`, {
                headers: authHeaders
            });
            addToast('Practice exam deleted', 'success');
            fetchAll();
        } catch {
            addToast('Failed to delete practice exam', 'error');
        }
    };

    /* ─────────────────── Helper: Toggle Multi-Select IDs ─────────────────── */
    const toggleIdInList = (list, id) => {
        const s = String(id);
        return list.includes(s) ? list.filter((x) => x !== s) : [...list, s];
    };

    const renderTargetBadge = (entity) => {
        const scope = entity.targetScope || 'global';
        if (scope === 'inherit') return 'Inherits Category Scope';
        if (scope === 'global') return 'All Colleges (Global)';
        if (scope === 'college') {
            const count = (entity.targetColleges || []).length;
            return `${count} College${count === 1 ? '' : 's'}`;
        }
        const bCount = (entity.targetBatches || []).length;
        return `${bCount} Specific Batch${bCount === 1 ? '' : 'es'}`;
    };

    /* ========================================================================
       VIEW A: FULL EXAM & QUESTION PAPER BUILDER
       ======================================================================== */
    if (examBuilderOpen) {
        const visibleBatchesForExam = batches.filter(
            (b) =>
                examBatchFilterCollege === 'all' ||
                String(b.collegeId?._id || b.collegeId) === String(examBatchFilterCollege)
        );

        const mcqPracticeItems = (examForm.questions || [])
            .map((q, idx) => ({ q, idx }))
            .filter(({ q }) => q.type !== 'coding');
        const codingPracticeItems = (examForm.questions || [])
            .map((q, idx) => ({ q, idx }))
            .filter(({ q }) => q.type === 'coding');

        const dbp = examForm.dynamicBankPaper || DEFAULT_DYNAMIC_BANK_PAPER;
        const mcqMode = dbp.mcqMode || 'fixed';
        const codingMode = dbp.codingMode || 'fixed';

        const fixedMcqMarks = mcqPracticeItems.reduce((s, { q }) => s + (Number(q.points) || 1), 0);
        const fixedCodingMarks = codingPracticeItems.reduce((s, { q }) => s + (Number(q.points) || 10), 0);

        const totalMcqCount = mcqMode === 'random' ? Math.max(0, Number(dbp.mcqCount) || 0) : mcqMode === 'fixed' ? mcqPracticeItems.length : 0;
        const totalMcqMarks =
            mcqMode === 'random'
                ? totalMcqCount * Math.max(0.25, Number(dbp.mcqMarks) || 1)
                : mcqMode === 'fixed'
                ? fixedMcqMarks
                : 0;
        const totalCodingCount = codingMode === 'random' ? Math.max(0, Number(dbp.codingCount) || 0) : codingMode === 'fixed' ? codingPracticeItems.length : 0;
        const totalCodingMarks =
            codingMode === 'random'
                ? totalCodingCount * Math.max(1, Number(dbp.codingMarks) || 10)
                : codingMode === 'fixed'
                ? fixedCodingMarks
                : 0;
        const grandTotalQuestions = totalMcqCount + totalCodingCount;
        const grandTotalMarks = Number((totalMcqMarks + totalCodingMarks).toFixed(2));

        // Dynamic Step-by-Step Wizard driven directly by Step 2 (Paper Mode)!
        const wizardSteps = [
            { id: 'details', label: 'Exam Details' },
            { id: 'paper_mode', label: 'Paper Mode' },
            ...(mcqMode === 'fixed' ? [{ id: 'questions', label: `MCQ Section (${mcqPracticeItems.length})` }] : []),
            ...(codingMode === 'fixed' ? [{ id: 'coding', label: `Coding Section (${codingPracticeItems.length})`, isCoding: true }] : []),
            { id: 'security', label: 'Security & Proctoring' },
            { id: 'publish', label: 'Review & Publish' }
        ];

        const normalizedTab = builderTab === 'config' ? 'details' : builderTab;
        const activeStepIdx = Math.max(0, wizardSteps.findIndex((s) => s.id === normalizedTab));
        const activeStep = wizardSteps[activeStepIdx] || wizardSteps[0];
        const prevStep = activeStepIdx > 0 ? wizardSteps[activeStepIdx - 1] : null;
        const nextStep = activeStepIdx < wizardSteps.length - 1 ? wizardSteps[activeStepIdx + 1] : null;

        const publishWarnings = [];
        if (!examForm.title?.trim()) publishWarnings.push('Exam title is required (Step 1: Exam Details).');
        if (!examForm.categoryId) publishWarnings.push('Select a Practice Category (Step 1: Exam Details).');
        if (grandTotalQuestions === 0) publishWarnings.push('Your paper currently has 0 questions. Configure questions or Random counts.');
        if (mcqMode === 'fixed' && mcqPracticeItems.length === 0 && codingMode === 'none') {
            publishWarnings.push('MCQ Section is set to Fixed with 0 MCQs added.');
        }
        if (codingMode === 'fixed' && codingPracticeItems.length === 0 && mcqMode === 'none') {
            publishWarnings.push('Coding Section is set to Fixed with 0 Coding problems added.');
        }
        if (mcqMode === 'random' && totalMcqCount === 0) {
            publishWarnings.push('MCQ Section is set to Random — set No. of MCQs > 0 in Step 2 (Paper Mode).');
        }
        if (codingMode === 'random' && totalCodingCount === 0) {
            publishWarnings.push('Coding Section is set to Random — set No. of Coding Qs > 0 in Step 2 (Paper Mode).');
        }

        const goToStep = (stepId) => {
            if (activeStep.id === 'details' && stepId !== 'details') {
                if (!examForm.title?.trim()) {
                    addToast('Please enter an Exam Title first.', 'warning');
                    return;
                }
            }
            setBuilderTab(stepId);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };

        return (
            <motion.div
                key="admin-exam-builder"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: SMOOTH_EASE }}
                className="max-w-6xl mx-auto px-2 sm:px-4 py-2 space-y-6 pb-14"
            >
                {/* Dynamic Step-by-Step Wizard Header */}
                <div className="space-y-4">
                    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                            <button
                                type="button"
                                onClick={() => setExamBuilderOpen(false)}
                                className="p-2.5 rounded-xl border border-slate-200 hover:border-[#5899B5] text-slate-600 cursor-pointer transition"
                                title="Back to Practice Exams"
                            >
                                <ArrowLeft size={16} />
                            </button>
                            <div>
                                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5899B5]">
                                    {editingExamId ? 'Edit Practice Exam' : 'Create Practice Exam'} • Step {activeStepIdx + 1} of {wizardSteps.length}
                                </div>
                                <h1 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
                                    {examForm.title || 'Untitled Practice Exam'}
                                </h1>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            {wizardSteps.map((s, idx) => (
                                <div
                                    key={s.id}
                                    className={`h-1.5 w-7 sm:w-9 rounded-full transition-colors ${
                                        idx <= activeStepIdx ? 'bg-[#5899B5]' : 'bg-slate-200'
                                    }`}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Dynamic Stepper Pills Bar (Automatically adapts to Paper Mode!) */}
                    <div className="bg-white p-1.5 rounded-2xl border border-slate-200 flex flex-wrap gap-1.5">
                        {wizardSteps.map((st, idx) => {
                            const isCurrent = st.id === activeStep.id;
                            const isCompleted = idx < activeStepIdx;
                            return (
                                <button
                                    key={st.id}
                                    type="button"
                                    onClick={() => goToStep(st.id)}
                                    className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                                        isCurrent
                                            ? 'bg-[#5899B5] text-white shadow-xs'
                                            : isCompleted
                                            ? 'bg-sky-50/70 text-[#3D7690] hover:bg-sky-100/70'
                                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                    }`}
                                >
                                    {isCompleted && <Check size={13} />}
                                    {st.isCoding && <Code2 size={13} />}
                                    <span>
                                        {idx + 1}. {st.label}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {activeStep.id === 'details' ? (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                        {/* Left 7 Cols: Details, Timer, Attempts, Lock/Hide */}
                        <div className="lg:col-span-7 space-y-5">
                            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                                <h2 className="text-sm font-semibold text-[#3D7690]">
                                    Exam Identity & Structure
                                </h2>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                                    <div className="sm:col-span-2">
                                        <label className="font-medium text-slate-600">Exam Title *</label>
                                        <input
                                            type="text"
                                            value={examForm.title}
                                            onChange={(e) =>
                                                setExamForm({ ...examForm, title: e.target.value })
                                            }
                                            placeholder="e.g. Practice Exam 1 or Chapter 1: Percentages"
                                            className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#5899B5] outline-none"
                                        />
                                    </div>

                                    <div>
                                        <label className="font-medium text-slate-600">Category *</label>
                                        <select
                                            value={examForm.categoryId}
                                            onChange={(e) =>
                                                setExamForm({ ...examForm, categoryId: e.target.value })
                                            }
                                            className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 focus:border-[#5899B5] outline-none"
                                        >
                                            {categories.map((c) => (
                                                <option key={c._id} value={c._id}>
                                                    {c.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="font-medium text-slate-600">Exam Structure Type</label>
                                        <select
                                            value={examForm.examType}
                                            onChange={(e) =>
                                                setExamForm({ ...examForm, examType: e.target.value })
                                            }
                                            className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200 focus:border-[#5899B5] outline-none"
                                        >
                                            <option value="practice_series">
                                                Practice Series (Practice Exam 1..N)
                                            </option>
                                            <option value="chapter_wise">Chapter-Wise Exam</option>
                                            <option value="demo">Demo Exam</option>
                                            <option value="mock_test">Full Mock Test</option>
                                        </select>
                                    </div>

                                    {examForm.examType === 'chapter_wise' ? (
                                        <>
                                            <div>
                                                <label className="font-medium text-slate-600">
                                                    Chapter Number
                                                </label>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    value={examForm.chapterNumber}
                                                    onChange={(e) =>
                                                        setExamForm({
                                                            ...examForm,
                                                            chapterNumber: e.target.value
                                                        })
                                                    }
                                                    placeholder="e.g. 1"
                                                    className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200"
                                                />
                                            </div>
                                            <div>
                                                <label className="font-medium text-slate-600">
                                                    Chapter Name
                                                </label>
                                                <input
                                                    type="text"
                                                    value={examForm.chapterName}
                                                    onChange={(e) =>
                                                        setExamForm({
                                                            ...examForm,
                                                            chapterName: e.target.value
                                                        })
                                                    }
                                                    placeholder="e.g. Percentages & Ratios"
                                                    className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200"
                                                />
                                            </div>
                                        </>
                                    ) : (
                                        <div>
                                            <label className="font-medium text-slate-600">
                                                Series Order (Exam #)
                                            </label>
                                            <input
                                                type="number"
                                                min="1"
                                                value={examForm.seriesNumber}
                                                onChange={(e) =>
                                                    setExamForm({
                                                        ...examForm,
                                                        seriesNumber: Number(e.target.value) || 1
                                                    })
                                                }
                                                className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200"
                                            />
                                        </div>
                                    )}

                                    <div>
                                        <label className="font-medium text-slate-600">Difficulty</label>
                                        <select
                                            value={examForm.difficulty}
                                            onChange={(e) =>
                                                setExamForm({ ...examForm, difficulty: e.target.value })
                                            }
                                            className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-200"
                                        >
                                            <option value="Beginner">Beginner</option>
                                            <option value="Intermediate">Intermediate</option>
                                            <option value="Advanced">Advanced</option>
                                        </select>
                                    </div>

                                    <div className="sm:col-span-2">
                                        <label className="font-medium text-slate-600">Description</label>
                                        <textarea
                                            rows="2"
                                            value={examForm.description}
                                            onChange={(e) =>
                                                setExamForm({ ...examForm, description: e.target.value })
                                            }
                                            placeholder="Brief overview of topics covered in this practice exam..."
                                            className="w-full mt-1 px-3.5 py-2 rounded-xl border border-slate-200"
                                        />
                                    </div>

                                    <div className="sm:col-span-2">
                                        <div className="flex items-center justify-between">
                                            <label className="font-medium text-slate-600">
                                                Pre-Exam Instructions (Auto-loaded from Excel Sheet 1 • One per line)
                                            </label>
                                            <span className="text-[10px] text-[#3D7690]">
                                                Students must click "I Accept" before entering fullscreen
                                            </span>
                                        </div>
                                        <textarea
                                            rows="4"
                                            value={(examForm.instructions || []).join('\n')}
                                            onChange={(e) =>
                                                setExamForm({
                                                    ...examForm,
                                                    instructions: e.target.value.split('\n')
                                                })
                                            }
                                            placeholder="Enter exam instructions (one instruction per line)..."
                                            className="w-full mt-1 px-3.5 py-2 rounded-xl border border-slate-200 leading-relaxed"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Timer, Attempts & Scoring Controls */}
                            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                                <h2 className="text-sm font-semibold text-[#3D7690] flex items-center gap-2">
                                    <Clock size={16} /> Timer, Attempts & Evaluation Controls
                                </h2>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
                                    <div>
                                        <label className="font-medium text-slate-600">
                                            Timer Duration (Minutes)
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={examForm.durationMinutes}
                                            onChange={(e) =>
                                                setExamForm({
                                                    ...examForm,
                                                    durationMinutes: Math.max(0, Number(e.target.value))
                                                })
                                            }
                                            className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 font-mono"
                                        />
                                        <div className="flex flex-wrap gap-1 mt-1.5">
                                            {[0, 10, 15, 30, 60].map((m) => (
                                                <button
                                                    key={m}
                                                    type="button"
                                                    onClick={() =>
                                                        setExamForm({ ...examForm, durationMinutes: m })
                                                    }
                                                    className={`px-2 py-0.5 rounded-md text-[10px] border cursor-pointer ${
                                                        examForm.durationMinutes === m
                                                            ? 'bg-[#5899B5] text-white border-[#3D7690]'
                                                            : 'bg-slate-50 text-slate-600 border-slate-200'
                                                    }`}
                                                >
                                                    {m === 0 ? 'Untimed' : `${m}m`}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="font-medium text-slate-600">
                                            Max Attempts Allowed
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={examForm.maxAttempts}
                                            onChange={(e) =>
                                                setExamForm({
                                                    ...examForm,
                                                    maxAttempts: Math.max(0, Number(e.target.value))
                                                })
                                            }
                                            className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 font-mono"
                                        />
                                        <div className="flex flex-wrap gap-1 mt-1.5">
                                            {[0, 1, 2, 3, 5].map((a) => (
                                                <button
                                                    key={a}
                                                    type="button"
                                                    onClick={() =>
                                                        setExamForm({ ...examForm, maxAttempts: a })
                                                    }
                                                    className={`px-2 py-0.5 rounded-md text-[10px] border cursor-pointer ${
                                                        examForm.maxAttempts === a
                                                            ? 'bg-[#5899B5] text-white border-[#3D7690]'
                                                            : 'bg-slate-50 text-slate-600 border-slate-200'
                                                    }`}
                                                >
                                                    {a === 0 ? 'Unlimited' : `${a}x`}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="font-medium text-slate-600">
                                            Passing Percentage (%)
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            max="100"
                                            value={examForm.passingPercentage}
                                            onChange={(e) =>
                                                setExamForm({
                                                    ...examForm,
                                                    passingPercentage: Number(e.target.value)
                                                })
                                            }
                                            className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 font-mono"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 text-xs">
                                    {[
                                        { key: 'shuffleQuestions', label: 'Shuffle Questions' },
                                        { key: 'shuffleOptions', label: 'Shuffle Options' },
                                        { key: 'showExplanations', label: 'Show Explanations' },
                                        { key: 'enableNegativeMarking', label: 'Negative Marking' }
                                    ].map((opt) => (
                                        <label
                                            key={opt.key}
                                            className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={Boolean(examForm.settings?.[opt.key])}
                                                onChange={(e) =>
                                                    setExamForm({
                                                        ...examForm,
                                                        settings: {
                                                            ...examForm.settings,
                                                            [opt.key]: e.target.checked
                                                        }
                                                    })
                                                }
                                            />
                                            <span className="text-slate-700 font-medium">
                                                {opt.label}
                                            </span>
                                        </label>
                                    ))}
                                </div>

                                {examForm.settings?.enableNegativeMarking && (
                                    <div className="flex items-center gap-3 text-xs pt-1">
                                        <label className="font-medium text-slate-600">
                                            Negative Mark Deducted Per Wrong Answer:
                                        </label>
                                        <input
                                            type="number"
                                            step="0.25"
                                            min="0"
                                            value={examForm.settings.negativeMarkValue}
                                            onChange={(e) =>
                                                setExamForm({
                                                    ...examForm,
                                                    settings: {
                                                        ...examForm.settings,
                                                        negativeMarkValue: Number(e.target.value)
                                                    }
                                                })
                                            }
                                            className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono"
                                        />
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Right 5 Cols: Lock/Hide Controls + College & Batch Allotment */}
                        <div className="lg:col-span-5 space-y-5">
                            {/* Lock & Visibility */}
                            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5">
                                <h2 className="text-sm font-semibold text-[#3D7690] flex items-center gap-2">
                                    <Lock size={15} /> Lock & Visibility Controls
                                </h2>

                                <div className="grid grid-cols-2 gap-3 text-xs">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setExamForm({ ...examForm, isLocked: !examForm.isLocked })
                                        }
                                        className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                                            examForm.isLocked
                                                ? 'bg-amber-50 border-amber-300 text-amber-800'
                                                : 'bg-slate-50 border-slate-200 text-slate-700'
                                        }`}
                                    >
                                        <div className="flex items-center gap-2 font-semibold">
                                            {examForm.isLocked ? <Lock size={15} /> : <Unlock size={15} />}
                                            {examForm.isLocked ? 'Locked' : 'Unlocked'}
                                        </div>
                                        <p className="text-[11px] opacity-80 mt-1">
                                            {examForm.isLocked
                                                ? 'Visible to students as Locked; cannot start.'
                                                : 'Students can start this practice exam.'}
                                        </p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setExamForm({ ...examForm, isHidden: !examForm.isHidden })
                                        }
                                        className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                                            examForm.isHidden
                                                ? 'bg-rose-50 border-rose-300 text-rose-800'
                                                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                        }`}
                                    >
                                        <div className="flex items-center gap-2 font-semibold">
                                            {examForm.isHidden ? <EyeOff size={15} /> : <Eye size={15} />}
                                            {examForm.isHidden ? 'Hidden' : 'Visible'}
                                        </div>
                                        <p className="text-[11px] opacity-80 mt-1">
                                            {examForm.isHidden
                                                ? 'Completely hidden from student portal.'
                                                : 'Visible to allotted colleges/batches.'}
                                        </p>
                                    </button>
                                </div>

                                {examForm.isLocked && (
                                    <div className="text-xs">
                                        <label className="font-medium text-slate-600">
                                            Custom Lock Message for Students
                                        </label>
                                        <input
                                            type="text"
                                            value={examForm.lockMessage}
                                            onChange={(e) =>
                                                setExamForm({ ...examForm, lockMessage: e.target.value })
                                            }
                                            className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200"
                                        />
                                    </div>
                                )}
                            </div>

                            {/* Allotment: Global / Entire College(s) / Specific Batch(es) */}
                            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5">
                                <h2 className="text-sm font-semibold text-[#3D7690] flex items-center gap-2">
                                    <Users size={15} /> Assign to College or Specific Batches
                                </h2>

                                <div className="grid grid-cols-2 gap-2 text-xs">
                                    {[
                                        { id: 'inherit', label: 'Inherit Category' },
                                        ...(!isCollegeAdmin
                                            ? [{ id: 'global', label: 'All Colleges (Global)' }]
                                            : []),
                                        { id: 'college', label: 'Entire College(s)' },
                                        { id: 'batches', label: 'Specific Batch(es)' }
                                    ].map((sc) => (
                                        <button
                                            key={sc.id}
                                            type="button"
                                            onClick={() =>
                                                setExamForm({ ...examForm, targetScope: sc.id })
                                            }
                                            className={`px-3 py-2 rounded-xl border font-medium cursor-pointer transition ${
                                                examForm.targetScope === sc.id
                                                    ? 'bg-[#5899B5] text-white border-[#3D7690]'
                                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#5899B5]'
                                            }`}
                                        >
                                            {sc.label}
                                        </button>
                                    ))}
                                </div>

                                {examForm.targetScope === 'college' && (
                                    <div className="space-y-2 pt-1">
                                        <div className="text-[11px] font-medium text-slate-500">
                                            Select College(s) ({examForm.targetColleges.length} selected):
                                        </div>
                                        <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                                            {colleges.map((col) => {
                                                const picked = examForm.targetColleges.includes(
                                                    String(col._id)
                                                );
                                                return (
                                                    <label
                                                        key={col._id}
                                                        className={`flex items-center justify-between p-2.5 rounded-xl border text-xs cursor-pointer ${
                                                            picked
                                                                ? 'bg-[#5899B5]/10 border-[#5899B5] text-[#3D7690]'
                                                                : 'bg-slate-50 border-slate-200 text-slate-700'
                                                        }`}
                                                    >
                                                        <span className="flex items-center gap-2">
                                                            <input
                                                                type="checkbox"
                                                                checked={picked}
                                                                onChange={() =>
                                                                    setExamForm({
                                                                        ...examForm,
                                                                        targetColleges: toggleIdInList(
                                                                            examForm.targetColleges,
                                                                            col._id
                                                                        )
                                                                    })
                                                                }
                                                            />
                                                            <span className="font-medium">{col.name}</span>
                                                        </span>
                                                        {col.code && (
                                                            <span className="text-[10px] font-mono text-slate-400">
                                                                {col.code}
                                                            </span>
                                                        )}
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {examForm.targetScope === 'batches' && (
                                    <div className="space-y-2.5 pt-1">
                                        <select
                                            value={examBatchFilterCollege}
                                            onChange={(e) => setExamBatchFilterCollege(e.target.value)}
                                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                                        >
                                            <option value="all">Filter Batches by All Colleges</option>
                                            {colleges.map((c) => (
                                                <option key={c._id} value={c._id}>
                                                    {c.name}
                                                </option>
                                            ))}
                                        </select>

                                        <div className="text-[11px] font-medium text-slate-500">
                                            Select Batches ({examForm.targetBatches.length} selected):
                                        </div>

                                        <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                                            {visibleBatchesForExam.map((b) => {
                                                const picked = examForm.targetBatches.includes(
                                                    String(b._id)
                                                );
                                                return (
                                                    <label
                                                        key={b._id}
                                                        className={`flex items-center justify-between p-2.5 rounded-xl border text-xs cursor-pointer ${
                                                            picked
                                                                ? 'bg-[#5899B5]/10 border-[#5899B5] text-[#3D7690]'
                                                                : 'bg-slate-50 border-slate-200 text-slate-700'
                                                        }`}
                                                    >
                                                        <span className="flex items-center gap-2 min-w-0">
                                                            <input
                                                                type="checkbox"
                                                                checked={picked}
                                                                onChange={() =>
                                                                    setExamForm({
                                                                        ...examForm,
                                                                        targetBatches: toggleIdInList(
                                                                            examForm.targetBatches,
                                                                            b._id
                                                                        )
                                                                    })
                                                                }
                                                            />
                                                            <span className="truncate font-medium">
                                                                {b.batchName}
                                                            </span>
                                                        </span>
                                                        <span className="text-[10px] text-slate-400 shrink-0 ml-2">
                                                            {b.collegeId?.code || b.collegeId?.name || ''}
                                                        </span>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ) : activeStep.id === 'paper_mode' ? (
                    /* STEP 2: PAPER MODE (DRIVES THE NEXT STEPS DYNAMICALLY!) */
                    <div className="space-y-5">
                        <PaperSectionModeCard
                            value={dbp}
                            onChange={(nextDbp) =>
                                setExamForm((prev) => ({ ...prev, dynamicBankPaper: nextDbp }))
                            }
                            token={token}
                            colleges={colleges}
                            lockCollege={Boolean(isolatedCollegeId) || isCollegeAdmin}
                            defaultCollegeId={isolatedCollegeId || (isCollegeAdmin && colleges[0] ? colleges[0]._id : '')}
                            fixedMcqCount={mcqPracticeItems.length}
                            fixedMcqMarks={fixedMcqMarks}
                            fixedCodingCount={codingPracticeItems.length}
                            fixedCodingMarks={fixedCodingMarks}
                            allowHalfMcqMarks={true}
                        />

                        {/* Live Preview of Dynamic Next Steps Based on Paper Mode */}
                        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div className="space-y-1">
                                <span className="font-bold text-slate-800 block">
                                    Dynamic Flow Based on Your Paper Mode:
                                </span>
                                <div className="flex flex-wrap items-center gap-1.5 text-slate-600">
                                    {wizardSteps.map((s, idx) => (
                                        <React.Fragment key={s.id}>
                                            <span
                                                className={`px-2.5 py-1 rounded-lg font-semibold ${
                                                    s.id === 'paper_mode'
                                                        ? 'bg-[#5899B5] text-white'
                                                        : 'bg-slate-50 border border-slate-200 text-slate-700'
                                                }`}
                                            >
                                                {idx + 1}. {s.label}
                                            </span>
                                            {idx < wizardSteps.length - 1 && (
                                                <ArrowRight size={12} className="text-slate-400" />
                                            )}
                                        </React.Fragment>
                                    ))}
                                </div>
                            </div>
                            <span className="text-[11px] text-slate-500">
                                {mcqMode === 'random' && codingMode === 'random'
                                    ? 'Both sections are Random — manual question steps skipped automatically!'
                                    : mcqMode === 'random' && codingMode === 'fixed'
                                    ? 'MCQs are Random — next step goes straight to Coding Section!'
                                    : mcqMode === 'fixed' && codingMode === 'random'
                                    ? 'Coding is Random — next step goes straight to MCQ Section!'
                                    : 'Configure your fixed section(s) in the next step(s).'}
                            </span>
                        </div>
                    </div>
                ) : activeStep.id === 'coding' ? (
                    /* TAB 3: DEDICATED SEPARATE CODING SECTION FOR PRACTICE EXAMS */
                    <div className="space-y-5">
                        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                            <div className="flex items-start gap-3.5">
                                <div className="w-11 h-11 rounded-xl bg-sky-50 border border-sky-200 text-[#3D7690] flex items-center justify-center shrink-0">
                                    <Code2 size={20} />
                                </div>
                                <div>
                                    <h3 className="text-sm font-semibold text-slate-900">
                                        Separate Coding Section ({codingPracticeItems.length} Problem{codingPracticeItems.length !== 1 ? 's' : ''})
                                    </h3>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Coding questions appear in their own dedicated Coding Section during the Practice Exam. Add problems manually or pull directly from your Question Bank.
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setBankDefaultMode('only');
                                        setBankModalOpen(true);
                                    }}
                                    className="px-4 py-2 rounded-xl border border-[#5899B5]/50 bg-sky-50 hover:bg-sky-100 text-[#3D7690] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                                >
                                    <Database size={14} /> Pull Coding from Bank
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setExamForm((prev) => ({
                                            ...prev,
                                            questions: [...prev.questions, createBlankCodingQuestion()]
                                        }))
                                    }
                                    className="px-4 py-2 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                                >
                                    <Plus size={14} /> Add Coding Problem
                                </button>
                            </div>
                        </div>

                        {codingPracticeItems.length === 0 ? (
                            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2.5">
                                <Code2 size={28} className="text-slate-300 mx-auto" />
                                <p className="text-sm font-semibold text-slate-700">No coding problems in this Practice Exam yet</p>
                                <p className="text-xs text-slate-500 max-w-md mx-auto">
                                    Pull Coding problems from your Question Bank, click &ldquo;Add Coding Problem&rdquo;, or enable Per-Student Dynamic Random Paper in Tab 1.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {codingPracticeItems.map(({ q, idx: qIdx }, cNum) => {
                                    const cd = q.codingDetails || createDefaultCodingDetails();
                                    const allowedLangs =
                                        cd.languageMode === 'all'
                                            ? ALL_LANGUAGE_IDS
                                            : cd.allowedLanguages?.length
                                            ? cd.allowedLanguages
                                            : ['python'];
                                    const activeLang = allowedLangs.includes(activeCodingLangTab[qIdx])
                                        ? activeCodingLangTab[qIdx]
                                        : cd.defaultLanguage || allowedLangs[0];

                                    const updateQ = (patch) => {
                                        setExamForm((prev) => {
                                            const copy = [...prev.questions];
                                            copy[qIdx] = { ...copy[qIdx], ...patch };
                                            return { ...prev, questions: copy };
                                        });
                                    };
                                    const updateCd = (patch) => updateQ({ codingDetails: { ...cd, ...patch } });

                                    return (
                                        <div key={qIdx} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex items-center gap-2">
                                                    <span className="px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-[#3D7690] font-semibold">
                                                        Coding #{cNum + 1}
                                                    </span>
                                                    {q.sourceBankId && (
                                                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-semibold inline-flex items-center gap-1">
                                                            <Database size={10} /> Bank {q.sourceModuleName ? `· ${q.sourceModuleName}` : ''}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <label className="text-slate-500 font-medium">Marks:</label>
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        value={q.points || 10}
                                                        onChange={(e) => updateQ({ points: Math.max(1, Number(e.target.value) || 10) })}
                                                        className="w-20 h-8 px-2.5 rounded-lg border border-slate-200 font-mono font-semibold"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setExamForm((prev) => ({
                                                                ...prev,
                                                                questions: prev.questions.filter((_, i) => i !== qIdx)
                                                            }))
                                                        }
                                                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                                                        title="Delete Coding Problem"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 gap-3">
                                                <input
                                                    type="text"
                                                    value={cd.title || ''}
                                                    onChange={(e) => updateCd({ title: e.target.value })}
                                                    placeholder="Problem Title *"
                                                    className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 font-semibold focus:bg-white focus:border-[#5899B5]"
                                                />
                                                <textarea
                                                    rows="3"
                                                    value={q.text || ''}
                                                    onChange={(e) => updateQ({ text: e.target.value })}
                                                    placeholder="Problem Description *"
                                                    className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5899B5]"
                                                />
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                    <input
                                                        type="text"
                                                        value={cd.inputFormat || ''}
                                                        onChange={(e) => updateCd({ inputFormat: e.target.value })}
                                                        placeholder="Input Format"
                                                        className="h-9 px-3 rounded-lg bg-slate-50 border border-slate-200"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={cd.outputFormat || ''}
                                                        onChange={(e) => updateCd({ outputFormat: e.target.value })}
                                                        placeholder="Output Format"
                                                        className="h-9 px-3 rounded-lg bg-slate-50 border border-slate-200"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={cd.constraints || ''}
                                                        onChange={(e) => updateCd({ constraints: e.target.value })}
                                                        placeholder="Constraints"
                                                        className="h-9 px-3 rounded-lg bg-slate-50 border border-slate-200 font-mono"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={cd.example || ''}
                                                        onChange={(e) => updateCd({ example: e.target.value })}
                                                        placeholder="Example (Input / Output)"
                                                        className="h-9 px-3 rounded-lg bg-slate-50 border border-slate-200 font-mono"
                                                    />
                                                </div>
                                            </div>

                                            {/* Languages */}
                                            <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                                                <span className="font-semibold text-slate-600 mr-1">Languages:</span>
                                                {CODING_LANGUAGES.map((l) => {
                                                    const active = allowedLangs.includes(l.id);
                                                    return (
                                                        <button
                                                            key={l.id}
                                                            type="button"
                                                            onClick={() => {
                                                                let next = active
                                                                    ? allowedLangs.filter((id) => id !== l.id)
                                                                    : [...allowedLangs, l.id];
                                                                if (next.length === 0) next = [l.id];
                                                                updateCd({
                                                                    languageMode: next.length === ALL_LANGUAGE_IDS.length ? 'all' : 'specific',
                                                                    allowedLanguages: next,
                                                                    defaultLanguage: next.includes(cd.defaultLanguage) ? cd.defaultLanguage : next[0]
                                                                });
                                                            }}
                                                            className={`px-2.5 py-1 rounded-md border font-semibold cursor-pointer ${
                                                                active
                                                                    ? 'bg-sky-50 border-[#5899B5] text-[#3D7690]'
                                                                    : 'bg-white border-slate-200 text-slate-400'
                                                            }`}
                                                        >
                                                            {l.label}
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            {/* Public & Private Test Cases */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                {[false, true].map((isHidden) => {
                                                    const cases = (cd.testCases || [])
                                                        .map((tc, tIdx) => ({ tc, tIdx }))
                                                        .filter(({ tc }) => Boolean(tc.isHidden) === isHidden);
                                                    return (
                                                        <div key={String(isHidden)} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                                                            <div className="flex items-center justify-between font-semibold text-slate-700">
                                                                <span>{isHidden ? `Private Test Cases (${cases.length})` : `Public Test Cases (${cases.length})`}</span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        updateCd({
                                                                            testCases: [
                                                                                ...(cd.testCases || []),
                                                                                { input: '', expectedOutput: '', isHidden, explanation: '' }
                                                                            ]
                                                                        })
                                                                    }
                                                                    className="text-[#3D7690] hover:underline cursor-pointer"
                                                                >
                                                                    + Add Case
                                                                </button>
                                                            </div>
                                                            {cases.map(({ tc, tIdx }) => (
                                                                <div key={tIdx} className="grid grid-cols-2 gap-1.5">
                                                                    <input
                                                                        type="text"
                                                                        value={tc.input || ''}
                                                                        onChange={(e) => {
                                                                            const next = (cd.testCases || []).map((c, i) =>
                                                                                i === tIdx ? { ...c, input: e.target.value } : c
                                                                            );
                                                                            updateCd({ testCases: next });
                                                                        }}
                                                                        placeholder="Input"
                                                                        className="h-8 px-2 rounded bg-white border border-slate-200 font-mono text-[11px]"
                                                                    />
                                                                    <input
                                                                        type="text"
                                                                        value={tc.expectedOutput || ''}
                                                                        onChange={(e) => {
                                                                            const next = (cd.testCases || []).map((c, i) =>
                                                                                i === tIdx ? { ...c, expectedOutput: e.target.value } : c
                                                                            );
                                                                            updateCd({ testCases: next });
                                                                        }}
                                                                        placeholder="Expected Output"
                                                                        className="h-8 px-2 rounded bg-white border border-slate-200 font-mono text-[11px]"
                                                                    />
                                                                </div>
                                                            ))}
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            {/* Light Sample Code Editor */}
                                            <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                                                <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-1.5">
                                                    <span className="font-semibold text-slate-600 mr-1">Sample Code:</span>
                                                    {allowedLangs.map((langId) => (
                                                        <button
                                                            key={langId}
                                                            type="button"
                                                            onClick={() => setActiveCodingLangTab((p) => ({ ...p, [qIdx]: langId }))}
                                                            className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                                                                activeLang === langId
                                                                    ? 'bg-[#5899B5] text-white'
                                                                    : 'bg-white border border-slate-200 text-slate-600'
                                                            }`}
                                                        >
                                                            {CODING_LANGUAGES.find((l) => l.id === langId)?.short || langId}
                                                        </button>
                                                    ))}
                                                </div>
                                                <textarea
                                                    rows="4"
                                                    value={cd.starterCodes?.[activeLang] || ''}
                                                    onChange={(e) =>
                                                        updateCd({
                                                            starterCodes: { ...(cd.starterCodes || {}), [activeLang]: e.target.value }
                                                        })
                                                    }
                                                    className="w-full p-3 bg-white font-mono text-xs text-slate-800 outline-none"
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                ) : activeStep.id === 'questions' ? (
                    /* STEP: MCQ & OBJECTIVE SECTION — QUESTION BANK SCHEDULER + EXCEL UPLOAD + MANUAL BUILDER */
                    <div className="space-y-5">
                        {/* Schedule / Pull Directly from Question Bank (Course, Modules, MCQ/Coding Counts & Marks, Randomizer) */}
                        <div className="bg-white rounded-2xl border border-[#5899B5]/40 p-5 space-y-3.5">
                            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                                <div className="flex items-start gap-3.5">
                                    <div className="w-11 h-11 rounded-xl bg-sky-50 border border-sky-200 text-[#3D7690] flex items-center justify-center shrink-0">
                                        <Database size={20} />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-semibold text-slate-900">
                                            Schedule Practice Paper from Question Bank (Manual or Random)
                                        </h3>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                            Choose Course &amp; Modules (or leave open for Random across the bank), pick exact MCQ &amp; Coding counts + marks, and track the paper blueprint automatically.
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setBankModalOpen(true)}
                                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold cursor-pointer transition shrink-0"
                                >
                                    <Shuffle size={14} />
                                    Schedule from Question Bank
                                </button>
                            </div>

                            {examForm.questionBankBlueprint?.connected && (
                                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-slate-700">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                                        <span className="font-semibold text-emerald-800">
                                            Question Bank Track ({examForm.questionBankBlueprint.generationMode === 'random' ? 'Random' : 'Manual'}):
                                        </span>
                                        <span>{examForm.questionBankBlueprint.sourceCourseName || 'All Courses'}</span>
                                        {examForm.questionBankBlueprint.selectedModules?.length > 0 && (
                                            <span className="text-slate-500">
                                                • Modules {examForm.questionBankBlueprint.selectedModules.join(', ')}
                                            </span>
                                        )}
                                        <span className="text-slate-500">
                                            • {examForm.questionBankBlueprint.mcqCount || 0} MCQ
                                            {examForm.questionBankBlueprint.mcqMarks ? ` (${examForm.questionBankBlueprint.mcqMarks}m)` : ''}
                                            {' + '}
                                            {examForm.questionBankBlueprint.codingCount || 0} Coding
                                            {examForm.questionBankBlueprint.codingMarks ? ` (${examForm.questionBankBlueprint.codingMarks}m)` : ''}
                                        </span>
                                    </div>
                                    <span className="text-[11px] font-mono font-semibold text-emerald-700">
                                        {(examForm.questions || []).filter((q) => q.sourceBankId).length} linked Qs
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Excel Question Paper Import & Template Bar */}
                        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                            <div className="flex items-start gap-3.5">
                                <div className="w-11 h-11 rounded-xl bg-[#5899B5]/10 border border-[#5899B5]/25 text-[#3D7690] flex items-center justify-center shrink-0">
                                    <FileSpreadsheet size={20} />
                                </div>
                                <div>
                                    <h3 className="text-sm font-semibold text-slate-900">
                                        Upload Question Paper via Excel (.xlsx) or CSV
                                    </h3>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Download the official Ethnotech Excel template, fill your MCQ / Multi-Correct / True-False / Numeric / Fill-Blank questions with explanations, and upload here.
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                                <button
                                    type="button"
                                    onClick={handleDownloadTemplate}
                                    className="px-3.5 py-2 rounded-xl border border-[#5899B5] text-[#3D7690] hover:bg-[#5899B5]/10 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                                >
                                    <Download size={14} /> Download Excel Template
                                </button>

                                <select
                                    value={uploadMode}
                                    onChange={(e) => setUploadMode(e.target.value)}
                                    className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs"
                                >
                                    <option value="append">Append to Existing</option>
                                    <option value="replace">Replace All Questions</option>
                                </select>

                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".xlsx,.xls,.csv"
                                    onChange={handleExcelUpload}
                                    className="hidden"
                                />
                                <button
                                    type="button"
                                    disabled={uploadingExcel}
                                    onClick={() => fileInputRef.current?.click()}
                                    className="px-4 py-2 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                >
                                    {uploadingExcel ? (
                                        <Loader2 size={14} className="animate-spin" />
                                    ) : (
                                        <Upload size={14} />
                                    )}
                                    Upload Excel / CSV
                                </button>
                            </div>
                        </div>

                        {excelWarnings.length > 0 && (
                            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                                <div className="font-semibold flex items-center gap-1.5">
                                    <AlertTriangle size={14} /> Import Notes:
                                </div>
                                <ul className="list-disc pl-5 space-y-0.5">
                                    {excelWarnings.map((w, i) => (
                                        <li key={i}>{w}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Questions List + Add Manual Question */}
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-600">
                                Total Questions: {examForm.questions.length} • Total Marks:{' '}
                                {examForm.questions.reduce((s, q) => s + (Number(q.points) || 1), 0)}
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    setExamForm((prev) => ({
                                        ...prev,
                                        questions: [...prev.questions, createBlankQuestion()]
                                    }))
                                }
                                className="px-3.5 py-2 rounded-xl bg-[#5899B5]/10 border border-[#5899B5]/30 text-[#3D7690] hover:bg-[#5899B5] hover:text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
                            >
                                <Plus size={14} /> Add Question Manually
                            </button>
                        </div>

                        {mcqPracticeItems.length === 0 ? (
                            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2">
                                <p className="text-sm font-medium text-slate-700">
                                    No MCQ / Objective questions added yet
                                </p>
                                <p className="text-xs text-slate-500">
                                    Schedule from Question Bank, upload an Excel/CSV paper, click &ldquo;Add Question Manually&rdquo;, or enable Per-Student Dynamic Random Paper in Tab 1.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {mcqPracticeItems.map(({ q, idx: qIdx }) => {
                                    const updateQ = (patch) => {
                                        setExamForm((prev) => {
                                            const copy = [...prev.questions];
                                            copy[qIdx] = { ...copy[qIdx], ...patch };
                                            return { ...prev, questions: copy };
                                        });
                                    };

                                    return (
                                        <div
                                            key={qIdx}
                                            className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3 text-xs"
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="px-2.5 py-1 rounded-lg bg-[#5899B5]/10 text-[#3D7690] font-semibold">
                                                        Question #{qIdx + 1}
                                                    </span>
                                                    {q.sourceBankId && (
                                                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-semibold inline-flex items-center gap-1">
                                                            <Database size={10} />
                                                            Bank {q.sourceModuleName ? `· ${q.sourceModuleName}` : ''}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <select
                                                        value={q.type}
                                                        onChange={(e) => {
                                                            const nextType = e.target.value;
                                                            let nextOpts = q.options || [];
                                                            if (nextType === 'true_false') {
                                                                nextOpts = [
                                                                    { id: 'A', text: 'True', isCorrect: true },
                                                                    { id: 'B', text: 'False', isCorrect: false }
                                                                ];
                                                            } else if (
                                                                (nextType === 'single_correct' ||
                                                                    nextType === 'multiple_correct') &&
                                                                nextOpts.length < 2
                                                            ) {
                                                                nextOpts = createBlankQuestion().options;
                                                            }
                                                            updateQ({ type: nextType, options: nextOpts });
                                                        }}
                                                        className="px-2.5 py-1.5 rounded-lg border border-slate-200"
                                                    >
                                                        <option value="single_correct">Single Correct MCQ</option>
                                                        <option value="multiple_correct">Multiple Correct</option>
                                                        <option value="true_false">True / False</option>
                                                        <option value="numeric">Numeric Answer</option>
                                                        <option value="fill_blank">Fill in the Blank</option>
                                                        <option value="coding">Programming / Coding</option>
                                                    </select>
                                                    <input
                                                        type="number"
                                                        min="0.5"
                                                        step="0.5"
                                                        value={q.points || 1}
                                                        onChange={(e) =>
                                                            updateQ({ points: Number(e.target.value) || 1 })
                                                        }
                                                        className="w-20 px-2 py-1.5 rounded-lg border border-slate-200 font-mono"
                                                        title="Marks"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setExamForm((prev) => ({
                                                                ...prev,
                                                                questions: prev.questions.filter(
                                                                    (_, idx) => idx !== qIdx
                                                                )
                                                            }))
                                                        }
                                                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                                                        title="Delete Question"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            </div>

                                            <textarea
                                                rows="2"
                                                value={q.text}
                                                onChange={(e) => updateQ({ text: e.target.value })}
                                                placeholder="Enter question statement..."
                                                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-[#5899B5] outline-none"
                                            />

                                            {q.type === 'coding' ? (
                                                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2 text-xs">
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <span className="font-semibold text-slate-900 inline-flex items-center gap-1.5">
                                                            <Code2 size={14} className="text-[#3D7690]" />
                                                            {q.codingDetails?.title || 'Programming Problem'}
                                                        </span>
                                                        <span className="text-[11px] font-mono text-slate-500">
                                                            {(q.codingDetails?.testCases || []).filter((t) => !t.isHidden).length} Public ·{' '}
                                                            {(q.codingDetails?.testCases || []).filter((t) => t.isHidden).length} Private tests
                                                        </span>
                                                    </div>
                                                    {q.codingDetails?.constraints && (
                                                        <p className="text-[11px] font-mono text-slate-600">
                                                            <b>Constraints:</b> {q.codingDetails.constraints}
                                                        </p>
                                                    )}
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {(q.codingDetails?.allowedLanguages || ['python', 'javascript'])
                                                            .filter((l) => ['python', 'javascript'].includes(l))
                                                            .map((lang) => (
                                                            <span
                                                                key={lang}
                                                                className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10.5px] font-mono text-slate-600 uppercase"
                                                            >
                                                                {lang}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            ) : q.type === 'numeric' || q.type === 'fill_blank' ? (
                                                <div>
                                                    <label className="font-medium text-slate-600">
                                                        Correct Answer Text / Value *
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={q.correctAnswerText || ''}
                                                        onChange={(e) =>
                                                            updateQ({ correctAnswerText: e.target.value })
                                                        }
                                                        placeholder="Exact answer (e.g. 60 or Found)"
                                                        className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 font-mono"
                                                    />
                                                </div>
                                            ) : (
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                    {(q.options || []).map((opt, oIdx) => (
                                                        <div
                                                            key={opt.id || oIdx}
                                                            className={`flex items-center gap-2 p-2 rounded-xl border ${
                                                                opt.isCorrect
                                                                    ? 'bg-emerald-50/70 border-emerald-300'
                                                                    : 'bg-slate-50 border-slate-200'
                                                            }`}
                                                        >
                                                            <input
                                                                type={
                                                                    q.type === 'multiple_correct'
                                                                        ? 'checkbox'
                                                                        : 'radio'
                                                                }
                                                                name={`correct-q-${qIdx}`}
                                                                checked={Boolean(opt.isCorrect)}
                                                                onChange={() => {
                                                                    const nextOpts = (q.options || []).map(
                                                                        (item, i) =>
                                                                            q.type === 'multiple_correct'
                                                                                ? i === oIdx
                                                                                    ? {
                                                                                          ...item,
                                                                                          isCorrect:
                                                                                              !item.isCorrect
                                                                                      }
                                                                                    : item
                                                                                : {
                                                                                      ...item,
                                                                                      isCorrect: i === oIdx
                                                                                  }
                                                                    );
                                                                    updateQ({ options: nextOpts });
                                                                }}
                                                            />
                                                            <span className="font-mono font-semibold text-[#3D7690]">
                                                                {opt.id}.
                                                            </span>
                                                            <input
                                                                type="text"
                                                                value={opt.text}
                                                                onChange={(e) => {
                                                                    const nextOpts = [...(q.options || [])];
                                                                    nextOpts[oIdx] = {
                                                                        ...nextOpts[oIdx],
                                                                        text: e.target.value
                                                                    };
                                                                    updateQ({ options: nextOpts });
                                                                }}
                                                                placeholder={`Option ${opt.id}`}
                                                                className="flex-1 bg-transparent outline-none text-slate-800"
                                                            />
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                                                <input
                                                    type="text"
                                                    value={q.topicTag || ''}
                                                    onChange={(e) => updateQ({ topicTag: e.target.value })}
                                                    placeholder="Topic tag (optional)"
                                                    className="px-3 py-1.5 rounded-xl border border-slate-200"
                                                />
                                                <input
                                                    type="text"
                                                    value={q.explanation || ''}
                                                    onChange={(e) => updateQ({ explanation: e.target.value })}
                                                    placeholder="Step-by-step explanation shown after submission..."
                                                    className="sm:col-span-2 px-3 py-1.5 rounded-xl border border-slate-200"
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                ) : activeStep.id === 'security' ? (
                    /* STEP: MANUAL SECURITY, ANTI-CHEAT & MOCK PROCTORING */
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 space-y-6">
                        <div>
                            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                                <ShieldAlert size={18} className="text-[#5899B5]" /> Manual Security, Anti-Cheat &amp; Mock Proctoring
                            </h2>
                            <p className="text-xs text-slate-500 mt-1">
                                Manually configure copy-paste, tab switch limits, DevTools, screenshots, browser extensions, fullscreen, and mock Camera/Mic/Screenshare permissions.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
                            {[
                                {
                                    key: 'allowCopyPaste',
                                    label: 'Allow Copy & Paste',
                                    desc: 'If enabled, students can copy, paste & right-click freely'
                                },
                                {
                                    key: 'blockTabSwitch',
                                    label: 'Enforce Tab Switch Detection',
                                    desc: 'Track & block switching tabs or losing window focus'
                                },
                                {
                                    key: 'blockDevTools',
                                    label: 'Block DevTools & Inspect',
                                    desc: 'Block F12, Ctrl+Shift+I/J/C, View Source & docked DevTools'
                                },
                                {
                                    key: 'blockScreenshots',
                                    label: 'Block Screenshots & PrintScreen',
                                    desc: 'Trigger screen blackout on PrintScreen / snip shortcuts'
                                },
                                {
                                    key: 'blockExtensions',
                                    label: 'Block Browser Extensions',
                                    desc: 'Scan & block AI / overlay extensions before & during exam'
                                },
                                {
                                    key: 'requireFullscreen',
                                    label: 'Require Fullscreen Mode',
                                    desc: 'Force fullscreen entry & pause exam if student exits fullscreen'
                                }
                            ].map((item) => (
                                <label
                                    key={item.key}
                                    className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition ${
                                        examForm.settings?.[item.key]
                                            ? 'bg-sky-50/70 border-[#5899B5]/50'
                                            : 'bg-slate-50 border-slate-200 hover:bg-white'
                                    }`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={Boolean(examForm.settings?.[item.key])}
                                        onChange={(e) =>
                                            setExamForm({
                                                ...examForm,
                                                settings: {
                                                    ...examForm.settings,
                                                    [item.key]: e.target.checked
                                                }
                                            })
                                        }
                                        className="mt-0.5 w-4 h-4 accent-[#5899B5]"
                                    />
                                    <div>
                                        <span className="font-semibold text-slate-800 block">{item.label}</span>
                                        <span className="text-[11px] text-slate-500 mt-0.5 block leading-relaxed">{item.desc}</span>
                                    </div>
                                </label>
                            ))}
                        </div>

                        {examForm.settings?.blockTabSwitch && (
                            <div className="flex flex-wrap items-center gap-3.5 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                                <label className="font-semibold text-slate-700">
                                    Max Tab Switches / Violations Before Auto-Submit:
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    max="20"
                                    value={examForm.settings?.maxTabSwitches ?? 3}
                                    onChange={(e) =>
                                        setExamForm({
                                            ...examForm,
                                            settings: {
                                                ...examForm.settings,
                                                maxTabSwitches: Math.max(0, Number(e.target.value) || 0)
                                            }
                                        })
                                    }
                                    className="w-24 h-10 px-3 rounded-lg bg-white border border-slate-200 font-mono font-bold text-center text-sm"
                                />
                                <span className="text-slate-500">
                                    (Set <b>0</b> for warn-only / unlimited; default <b>3</b> strikes auto-submits)
                                </span>
                            </div>
                        )}

                        {/* Mock Device Permissions */}
                        <div className="pt-5 border-t border-slate-100 space-y-3">
                            <span className="block text-sm font-bold text-slate-800">
                                Mock Device Permissions (Camera / Microphone / Screenshare)
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
                                {[
                                    { key: 'requireWebcam', label: 'Require Camera (Mock)', desc: 'Shows camera permission check & Cam Active badge', icon: Video },
                                    { key: 'requireMic', label: 'Require Microphone (Mock)', desc: 'Shows microphone check & Mic Active badge', icon: Mic },
                                    { key: 'requireScreenshare', label: 'Require Screenshare (Mock)', desc: 'Shows screen share check & Screen Active badge', icon: Monitor }
                                ].map((dev) => {
                                    const DevIcon = dev.icon;
                                    const on = Boolean(examForm.settings?.[dev.key]);
                                    return (
                                        <label
                                            key={dev.key}
                                            className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition ${
                                                on
                                                    ? 'bg-sky-50 border-[#5899B5] text-[#3D7690]'
                                                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white'
                                            }`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={on}
                                                onChange={(e) =>
                                                    setExamForm({
                                                        ...examForm,
                                                        settings: {
                                                            ...examForm.settings,
                                                            [dev.key]: e.target.checked
                                                        }
                                                    })
                                                }
                                                className="mt-0.5 w-4 h-4 accent-[#5899B5]"
                                            />
                                            <div>
                                                <span className="font-semibold flex items-center gap-1.5">
                                                    <DevIcon size={14} /> {dev.label}
                                                </span>
                                                <span className="text-[11px] text-slate-500 mt-1 block">{dev.desc}</span>
                                            </div>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                ) : (
                    /* FINAL STEP: REVIEW & PUBLISH PRACTICE EXAM */
                    <div className="space-y-5">
                        {publishWarnings.length > 0 && (
                            <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                                <div className="font-bold flex items-center gap-1.5 text-sm">
                                    <AlertTriangle size={16} /> Please check before publishing:
                                </div>
                                <ul className="list-disc pl-5 space-y-1">
                                    {publishWarnings.map((w, i) => (
                                        <li key={i}>{w}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 space-y-6">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5899B5]">
                                        Final Check
                                    </span>
                                    <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                                        Practice Exam Summary &amp; Publish
                                    </h2>
                                </div>
                                <span className="px-3.5 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-[#3D7690] text-xs font-bold">
                                    {grandTotalQuestions} Questions · {grandTotalMarks} Total Marks
                                </span>
                            </div>

                            {/* Key Metadata Grid */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                                <div>
                                    <span className="text-slate-400 block">Exam Title</span>
                                    <span className="font-bold text-slate-900 mt-0.5 block">{examForm.title || '—'}</span>
                                </div>
                                <div>
                                    <span className="text-slate-400 block">Timer &amp; Attempts</span>
                                    <span className="font-bold text-slate-900 mt-0.5 block">
                                        {examForm.durationMinutes > 0 ? `${examForm.durationMinutes} min` : 'Untimed'} ·{' '}
                                        {examForm.maxAttempts > 0 ? `${examForm.maxAttempts} attempt(s)` : 'Unlimited'}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-slate-400 block">Allotment</span>
                                    <span className="font-bold text-slate-900 mt-0.5 block">{renderTargetBadge(examForm)}</span>
                                </div>
                                <div>
                                    <span className="text-slate-400 block">Visibility &amp; Lock</span>
                                    <span className="font-bold text-slate-900 mt-0.5 block">
                                        {examForm.isHidden ? 'Hidden' : 'Visible'} · {examForm.isLocked ? 'Locked' : 'Unlocked'}
                                    </span>
                                </div>
                            </div>

                            {/* Paper Mode Section Breakdown */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                                <div className="p-4 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3">
                                    <div>
                                        <span className="font-bold text-slate-900 block">
                                            Section A: MCQ &amp; Objective ({mcqMode === 'random' ? 'Random / Student' : mcqMode === 'fixed' ? 'Fixed' : 'None'})
                                        </span>
                                        <span className="text-slate-500 mt-0.5 block">
                                            {totalMcqCount} question(s) · {totalMcqMarks} marks
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => goToStep(mcqMode === 'fixed' ? 'questions' : 'paper_mode')}
                                        className="text-[#3D7690] font-semibold hover:underline cursor-pointer"
                                    >
                                        Edit
                                    </button>
                                </div>
                                <div className="p-4 rounded-xl border border-[#5899B5]/35 bg-white flex items-center justify-between gap-3">
                                    <div>
                                        <span className="font-bold text-[#3D7690] flex items-center gap-1.5">
                                            <Code2 size={14} /> Section B: Coding ({codingMode === 'random' ? 'Random / Student' : codingMode === 'fixed' ? 'Fixed' : 'None'})
                                        </span>
                                        <span className="text-slate-500 mt-0.5 block">
                                            {totalCodingCount} coding problem(s) · {totalCodingMarks} marks
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => goToStep(codingMode === 'fixed' ? 'coding' : 'paper_mode')}
                                        className="text-[#3D7690] font-semibold hover:underline cursor-pointer"
                                    >
                                        Edit
                                    </button>
                                </div>
                            </div>

                            {/* Security & Proctoring Summary Badges */}
                            <div className="pt-4 border-t border-slate-100 space-y-2.5 text-xs">
                                <div className="flex items-center justify-between">
                                    <span className="font-bold text-slate-800">Active Security &amp; Proctoring Rules</span>
                                    <button
                                        type="button"
                                        onClick={() => goToStep('security')}
                                        className="text-[#3D7690] font-semibold hover:underline cursor-pointer"
                                    >
                                        Edit Security
                                    </button>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <span className="px-3 py-1 rounded-lg bg-slate-50 border border-slate-200 font-medium text-slate-700">
                                        Copy/Paste: {examForm.settings?.allowCopyPaste ? 'Allowed' : 'Blocked'}
                                    </span>
                                    <span className="px-3 py-1 rounded-lg bg-slate-50 border border-slate-200 font-medium text-slate-700">
                                        Tab Switch:{' '}
                                        {examForm.settings?.blockTabSwitch === false
                                            ? 'Disabled'
                                            : examForm.settings?.maxTabSwitches > 0
                                            ? `Max ${examForm.settings.maxTabSwitches} strike(s)`
                                            : 'Warn Only'}
                                    </span>
                                    <span className="px-3 py-1 rounded-lg bg-slate-50 border border-slate-200 font-medium text-slate-700">
                                        DevTools: {examForm.settings?.blockDevTools === false ? 'Allowed' : 'Blocked'}
                                    </span>
                                    <span className="px-3 py-1 rounded-lg bg-slate-50 border border-slate-200 font-medium text-slate-700">
                                        Screenshots: {examForm.settings?.blockScreenshots === false ? 'Allowed' : 'Blocked'}
                                    </span>
                                    <span className="px-3 py-1 rounded-lg bg-slate-50 border border-slate-200 font-medium text-slate-700">
                                        Fullscreen: {examForm.settings?.requireFullscreen === false ? 'Optional' : 'Required'}
                                    </span>
                                    {examForm.settings?.requireWebcam && (
                                        <span className="px-3 py-1 rounded-lg bg-sky-50 border border-sky-200 font-semibold text-[#3D7690]">
                                            Camera (Mock)
                                        </span>
                                    )}
                                    {examForm.settings?.requireMic && (
                                        <span className="px-3 py-1 rounded-lg bg-sky-50 border border-sky-200 font-semibold text-[#3D7690]">
                                            Mic (Mock)
                                        </span>
                                    )}
                                    {examForm.settings?.requireScreenshare && (
                                        <span className="px-3 py-1 rounded-lg bg-sky-50 border border-sky-200 font-semibold text-[#3D7690]">
                                            Screenshare (Mock)
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Bottom Wizard Navigation Bar (Back -> Next -> Publish at the End!) */}
                <div className="bg-white rounded-2xl border border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                    <button
                        type="button"
                        disabled={!prevStep}
                        onClick={() => prevStep && goToStep(prevStep.id)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:border-[#5899B5] text-xs font-semibold text-slate-700 disabled:opacity-0 cursor-pointer transition"
                    >
                        <ArrowLeft size={14} /> Back{prevStep ? `: ${prevStep.label}` : ''}
                    </button>

                    <span className="text-xs text-slate-400 font-medium hidden sm:inline">
                        Step {activeStepIdx + 1} of {wizardSteps.length} — {activeStep.label}
                    </span>

                    {nextStep ? (
                        <button
                            type="button"
                            onClick={() => goToStep(nextStep.id)}
                            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs sm:text-sm font-semibold cursor-pointer transition shadow-xs"
                        >
                            Next: {nextStep.label} <ArrowRight size={15} />
                        </button>
                    ) : (
                        <button
                            type="button"
                            disabled={saving || publishWarnings.length > 0}
                            onClick={handleSaveExam}
                            className="inline-flex items-center gap-2 px-7 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold cursor-pointer transition shadow-xs"
                        >
                            {saving ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
                            {saving
                                ? 'Publishing...'
                                : editingExamId
                                ? 'Update & Publish Practice Exam'
                                : 'Publish Practice Exam'}
                        </button>
                    )}
                </div>

                <ExamQuestionBankConnectorModal
                    isOpen={bankModalOpen}
                    onClose={() => setBankModalOpen(false)}
                    token={token}
                    targetType="practice"
                    colleges={colleges}
                    collegeId={isolatedCollegeId || (isCollegeAdmin && colleges[0] ? colleges[0]._id : '')}
                    lockCollege={Boolean(isolatedCollegeId) || isCollegeAdmin}
                    defaultProgrammingMode={bankDefaultMode}
                    existingQuestions={examForm.questions || []}
                    onImportQuestions={handlePracticeBankImport}
                />
            </motion.div>
        );
    }

    /* ========================================================================
       VIEW B: MAIN PRACTICE EXAMS MANAGEMENT HUB (CATEGORIES -> EXAMS)
       ======================================================================== */
    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, ease: SMOOTH_EASE }}
            className="space-y-6 pb-10"
        >
            {/* Header Banner */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 space-y-5">
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#5899B5]/10 border border-[#5899B5]/25 text-[#3D7690] text-xs font-medium whitespace-nowrap">
                            <Layers size={14} className="shrink-0" /> Independent Practice Exams Studio
                        </div>
                        {isTrainer && (
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-600 text-xs font-medium whitespace-nowrap">
                                <Users size={13} className="text-[#5899B5] shrink-0" />
                                My Assigned Batches ({scopedBatches.length})
                                {!canManage && ' · View & Results Only'}
                            </div>
                        )}
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                        {selectedCategory ? `${selectedCategory.name} — Practice Exams` : 'Practice Exam Categories'}
                    </h1>
                    <p className="text-sm text-slate-500 max-w-3xl leading-relaxed">
                        {isTrainer && !canManage
                            ? 'Browse practice exams available to your assigned batches and inspect or export your batch students’ practice results.'
                            : selectedCategory
                            ? selectedCategory.description || 'Manage Practice Series (Exam 1..N) and Chapter-Wise assessments in this category.'
                            : 'Create categories like Demo, Aptitude, and Soft Skills, upload Excel question papers, control timers & attempts, and allot to entire colleges or specific batches.'}
                    </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
                    {selectedCategory && (
                        <button
                            type="button"
                            onClick={() => {
                                setSelectedCategoryId(null);
                                setSearchQuery('');
                                setExamTypeFilter('all');
                            }}
                            className="px-4 py-2.5 rounded-xl border border-slate-200 hover:border-[#5899B5] text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition"
                        >
                            <ArrowLeft size={14} /> All Categories
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={() =>
                            setResultsModal({
                                open: true,
                                exam: null,
                                category: selectedCategory || null
                            })
                        }
                        className="px-4 py-2.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-[#3D7690] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition"
                    >
                        <BarChart3 size={14} />
                        {isTrainer
                            ? selectedCategory
                                ? 'Batch Results (Category)'
                                : 'My Batch Results'
                            : selectedCategory
                            ? 'Category Results'
                            : 'All Results'}
                    </button>

                    {canManage && (
                        <>
                            <button
                                type="button"
                                onClick={handleDownloadTemplate}
                                className="px-4 py-2.5 rounded-xl border border-[#5899B5]/40 bg-[#5899B5]/5 hover:bg-[#5899B5]/15 text-[#3D7690] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition"
                            >
                                <Download size={14} /> Excel Template
                            </button>

                            {selectedCategory ? (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => openCreateExam(selectedCategory._id, 'practice_series')}
                                        className="px-4 py-2.5 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition"
                                    >
                                        <Plus size={14} /> Add Practice Exam
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => openCreateExam(selectedCategory._id, 'chapter_wise')}
                                        className="px-4 py-2.5 rounded-xl border border-[#5899B5] text-[#3D7690] hover:bg-[#5899B5] hover:text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition"
                                    >
                                        <Plus size={14} /> Add Chapter-Wise Exam
                                    </button>
                                </>
                            ) : (
                                <button
                                    type="button"
                                    onClick={openCreateCategory}
                                    className="px-4 py-2.5 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition"
                                >
                                    <Plus size={14} /> New Category
                                </button>
                            )}
                        </>
                    )}
                </div>
            </div>

            <AnimatePresence mode="wait">
            {loading ? (
                <motion.div
                    key="admin-practice-loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="bg-white rounded-2xl border border-slate-200 p-16 flex items-center justify-center gap-2 text-slate-500 text-sm"
                >
                    <Loader2 size={20} className="animate-spin text-[#5899B5]" />
                    Loading Practice Exams studio...
                </motion.div>
            ) : !selectedCategory ? (
                /* LEVEL 1: CATEGORIES GRID */
                <motion.div
                    key="admin-categories-grid"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.28, ease: SMOOTH_EASE }}
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                >
                    {categories.map((cat, idx) => {
                        const IconComp = PRACTICE_ICON_MAP[cat.iconName] || BookOpen;
                        return (
                            <motion.div
                                key={cat._id}
                                initial={{ opacity: 0, y: 16, scale: 0.985 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                transition={{
                                    duration: 0.28,
                                    delay: Math.min(idx * 0.045, 0.28),
                                    ease: SMOOTH_EASE
                                }}
                                className={`group bg-white rounded-2xl border p-5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                                    cat.isHidden
                                        ? 'border-dashed border-slate-300 opacity-70'
                                        : 'border-slate-200 hover:border-[#5899B5]'
                                }`}
                            >
                                <div className="space-y-3">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="w-11 h-11 rounded-xl bg-[#5899B5]/10 border border-[#5899B5]/25 text-[#3D7690] flex items-center justify-center shrink-0">
                                            <IconComp size={20} />
                                        </div>
                                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                                            {cat.isLocked && (
                                                <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-medium flex items-center gap-1">
                                                    <Lock size={10} /> Locked
                                                </span>
                                            )}
                                            <span
                                                className={`px-2 py-0.5 rounded-md text-[10px] font-medium border ${
                                                    cat.isHidden
                                                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                }`}
                                            >
                                                {cat.isHidden ? 'Hidden' : 'Visible'}
                                            </span>
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="text-base font-semibold text-slate-900">
                                            {cat.name}
                                        </h3>
                                        <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                                            {cat.description || 'Practice exams and chapter-wise drills.'}
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
                                        <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                                            <div className="font-mono font-semibold text-[#3D7690]">
                                                {cat.examCount || 0}
                                            </div>
                                            <div className="text-[10px] text-slate-500">Exams</div>
                                        </div>
                                        <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                                            <div className="font-mono font-semibold text-[#3D7690]">
                                                {cat.chapterWiseCount || 0}
                                            </div>
                                            <div className="text-[10px] text-slate-500">Chapter-Wise</div>
                                        </div>
                                        <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                                            <div className="font-mono font-semibold text-slate-700">
                                                {cat.totalAttempts || 0}
                                            </div>
                                            <div className="text-[10px] text-slate-500">Attempts</div>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-4 mt-4 border-t border-slate-100 space-y-2.5">
                                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                                        <span className="flex items-center gap-1">
                                            <Globe size={12} className="text-[#5899B5]" />
                                            {renderTargetBadge(cat)}
                                        </span>
                                        <span>{cat.totalQuestions || 0} Questions</span>
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => setSelectedCategoryId(cat._id)}
                                            className="flex-1 py-2 px-3 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition"
                                        >
                                            {canManage ? 'Manage Exams' : 'View Exams & Results'} <ArrowRight size={13} />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setResultsModal({ open: true, exam: null, category: cat })}
                                            className="p-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-[#3D7690] cursor-pointer"
                                            title={isTrainer ? 'View My Batches Results in this Category' : 'View Results in this Category'}
                                        >
                                            <BarChart3 size={14} />
                                        </button>

                                        {canManage && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => handleQuickToggleCategory(cat, 'isLocked')}
                                                    className="p-2 rounded-xl border border-slate-200 hover:border-[#5899B5] text-slate-600 cursor-pointer"
                                                    title={cat.isLocked ? 'Unlock Category' : 'Lock Category'}
                                                >
                                                    {cat.isLocked ? (
                                                        <Lock size={14} className="text-amber-600" />
                                                    ) : (
                                                        <Unlock size={14} />
                                                    )}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleQuickToggleCategory(cat, 'isHidden')}
                                                    className="p-2 rounded-xl border border-slate-200 hover:border-[#5899B5] text-slate-600 cursor-pointer"
                                                    title={cat.isHidden ? 'Show Category' : 'Hide Category'}
                                                >
                                                    {cat.isHidden ? (
                                                        <EyeOff size={14} className="text-rose-500" />
                                                    ) : (
                                                        <Eye size={14} className="text-[#3D7690]" />
                                                    )}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => openEditCategory(cat)}
                                                    className="p-2 rounded-xl border border-slate-200 hover:border-[#5899B5] text-slate-600 cursor-pointer"
                                                    title="Edit Category"
                                                >
                                                    <Edit3 size={14} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteCategory(cat)}
                                                    className="p-2 rounded-xl border border-slate-200 hover:border-rose-300 text-rose-500 cursor-pointer"
                                                    title="Delete Category"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </motion.div>
                        );
                    })}
                </motion.div>
            ) : (
                /* LEVEL 2: EXAMS INSIDE SELECTED CATEGORY */
                <motion.div
                    key={`admin-cat-${selectedCategory._id}`}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.28, ease: SMOOTH_EASE }}
                    className="space-y-4"
                >
                    {/* Filter & Search Bar */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {[
                                { id: 'all', label: 'All Exams' },
                                { id: 'practice_series', label: 'Practice Series (Exam 1..N)' },
                                { id: 'chapter_wise', label: 'Chapter-Wise Exams' }
                            ].map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setExamTypeFilter(tab.id)}
                                    className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition ${
                                        examTypeFilter === tab.id
                                            ? 'bg-[#5899B5] text-white border-[#3D7690]'
                                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#5899B5]'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        <div className="relative w-full sm:w-72">
                            <Search
                                size={14}
                                className="text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                            />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search exams or chapters..."
                                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-[#5899B5]"
                            />
                        </div>
                    </div>

                    {filteredCategoryExams.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-2">
                            <p className="text-sm font-medium text-slate-700">
                                No practice exams in "{selectedCategory.name}" yet
                            </p>
                            <p className="text-xs text-slate-500">
                                Click "Add Practice Exam" or "Add Chapter-Wise Exam" above and upload your Excel question paper.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {filteredCategoryExams.map((ex, idx) => (
                                <motion.div
                                    key={ex._id}
                                    initial={{ opacity: 0, y: 14, scale: 0.985 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    transition={{
                                        duration: 0.26,
                                        delay: Math.min(idx * 0.03, 0.24),
                                        ease: SMOOTH_EASE
                                    }}
                                    className={`bg-white rounded-2xl border p-5 flex flex-col justify-between transition-all hover:shadow-md hover:-translate-y-0.5 ${
                                        ex.isHidden
                                            ? 'border-dashed border-slate-300 opacity-70'
                                            : 'border-slate-200 hover:border-[#5899B5]'
                                    }`}
                                >
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="px-2.5 py-0.5 rounded-md bg-[#5899B5]/10 border border-[#5899B5]/25 text-[#3D7690] text-[10px] font-medium uppercase">
                                                {ex.examType === 'chapter_wise'
                                                    ? `Chapter ${ex.chapterNumber || ''}`
                                                    : ex.examType === 'demo'
                                                      ? 'Demo'
                                                      : `Series #${ex.seriesNumber || 1}`}
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                {ex.isLocked && (
                                                    <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-medium flex items-center gap-1">
                                                        <Lock size={10} /> Locked
                                                    </span>
                                                )}
                                                <span
                                                    className={`px-2 py-0.5 rounded-md text-[10px] font-medium border ${
                                                        ex.isHidden
                                                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                    }`}
                                                >
                                                    {ex.isHidden ? 'Hidden' : 'Visible'}
                                                </span>
                                            </div>
                                        </div>

                                        <div>
                                            <h3 className="text-base font-semibold text-slate-900">
                                                {ex.title}
                                            </h3>
                                            <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                                                {ex.description || 'Timed practice assessment.'}
                                            </p>
                                        </div>

                                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                                            <span className="px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 flex items-center gap-1">
                                                <Clock size={11} className="text-[#5899B5]" />
                                                {ex.durationMinutes > 0
                                                    ? `${ex.durationMinutes} min`
                                                    : 'Untimed'}
                                            </span>
                                            <span className="px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 flex items-center gap-1">
                                                <RotateCcw size={11} className="text-[#5899B5]" />
                                                {ex.maxAttempts > 0
                                                    ? `${ex.maxAttempts} Attempt${ex.maxAttempts > 1 ? 's' : ''}`
                                                    : 'Unlimited'}
                                            </span>
                                            <span className="px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-600">
                                                {ex.questionCount || 0} Qs
                                                {ex.codingCount > 0 ? ` (${ex.mcqCount || 0} MCQ · ${ex.codingCount} Code)` : ''}
                                                {' • '}
                                                {ex.totalMarks || 0} Marks
                                            </span>
                                            {ex.dynamicBankPaper?.enabled ? (
                                                <span className="px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 inline-flex items-center gap-1 font-medium">
                                                    <Shuffle size={10} />
                                                    {ex.dynamicBankPaper.mcqMode === 'random' && ex.dynamicBankPaper.codingMode === 'fixed'
                                                        ? 'MCQ Random · Code Fixed'
                                                        : ex.dynamicBankPaper.mcqMode === 'fixed' && ex.dynamicBankPaper.codingMode === 'random'
                                                        ? 'MCQ Fixed · Code Random'
                                                        : 'Live Random / Student'}
                                                </span>
                                            ) : ex.questionBankBlueprint?.connected ? (
                                                <span className="px-2 py-0.5 rounded-lg bg-sky-50 border border-sky-200 text-[#3D7690] inline-flex items-center gap-1 font-medium">
                                                    <Database size={10} />
                                                    QB {ex.questionBankBlueprint.generationMode === 'random' ? 'Random' : 'Manual'}
                                                </span>
                                            ) : null}
                                        </div>

                                        <div className="text-[11px] text-slate-500 flex items-center justify-between pt-1">
                                            <span className="flex items-center gap-1">
                                                <Building2 size={11} className="text-[#5899B5]" />
                                                {renderTargetBadge(ex)}
                                            </span>
                                            <span>
                                                {ex.analytics?.totalAttempts || 0} runs (Avg{' '}
                                                {ex.analytics?.avgPercentage || 0}%)
                                            </span>
                                        </div>
                                    </div>

                                    <div className="pt-3.5 mt-4 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setResultsModal({
                                                    open: true,
                                                    exam: ex,
                                                    category: selectedCategory
                                                })
                                            }
                                            className={`${
                                                canManage ? 'px-3' : 'flex-1 px-3'
                                            } py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-[#3D7690] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition`}
                                            title={isTrainer ? 'View results for your assigned batches' : 'View student results'}
                                        >
                                            <BarChart3 size={13} />
                                            Results{ex.analytics?.totalAttempts ? ` (${ex.analytics.totalAttempts})` : ''}
                                        </button>

                                        {canManage && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => openEditExam(ex)}
                                                    className="flex-1 py-2 px-3 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                                                >
                                                    <Edit3 size={13} /> Edit & Questions
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleQuickToggleExam(ex, 'isLocked')}
                                                    className="p-2 rounded-xl border border-slate-200 hover:border-[#5899B5] text-slate-600 cursor-pointer"
                                                    title={ex.isLocked ? 'Unlock Exam' : 'Lock Exam'}
                                                >
                                                    {ex.isLocked ? (
                                                        <Lock size={14} className="text-amber-600" />
                                                    ) : (
                                                        <Unlock size={14} />
                                                    )}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleQuickToggleExam(ex, 'isHidden')}
                                                    className="p-2 rounded-xl border border-slate-200 hover:border-[#5899B5] text-slate-600 cursor-pointer"
                                                    title={ex.isHidden ? 'Show Exam' : 'Hide Exam'}
                                                >
                                                    {ex.isHidden ? (
                                                        <EyeOff size={14} className="text-rose-500" />
                                                    ) : (
                                                        <Eye size={14} className="text-[#3D7690]" />
                                                    )}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDuplicateExam(ex)}
                                                    className="p-2 rounded-xl border border-slate-200 hover:border-[#5899B5] text-slate-600 cursor-pointer"
                                                    title="Duplicate Exam"
                                                >
                                                    <Copy size={14} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteExam(ex)}
                                                    className="p-2 rounded-xl border border-slate-200 hover:border-rose-300 text-rose-500 cursor-pointer"
                                                    title="Delete Exam"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </motion.div>
            )}
            </AnimatePresence>

            {/* CATEGORY CREATE / EDIT MODAL */}
            <AnimatePresence>
            {catModalOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
                >
                    <motion.form
                        initial={{ opacity: 0, scale: 0.96, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 12 }}
                        transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                        onSubmit={handleSaveCategory}
                        className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl text-xs"
                    >
                        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                            <h3 className="text-base font-semibold text-slate-900">
                                {editingCategoryId ? 'Edit Practice Category' : 'Create Practice Category'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setCatModalOpen(false)}
                                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <div className="space-y-3">
                            <div>
                                <label className="font-medium text-slate-600">Category Name *</label>
                                <input
                                    type="text"
                                    required
                                    value={catForm.name}
                                    onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                                    placeholder="e.g. Demo, Aptitude, Soft Skills, Coding Logic..."
                                    className="w-full mt-1 px-3.5 py-2 rounded-xl border border-slate-200 focus:border-[#5899B5] outline-none"
                                />
                            </div>

                            <div>
                                <label className="font-medium text-slate-600">Description</label>
                                <textarea
                                    rows="2"
                                    value={catForm.description}
                                    onChange={(e) =>
                                        setCatForm({ ...catForm, description: e.target.value })
                                    }
                                    placeholder="Describe what students practice inside this category..."
                                    className="w-full mt-1 px-3.5 py-2 rounded-xl border border-slate-200"
                                />
                            </div>

                            <div>
                                <label className="font-medium text-slate-600">Category Icon</label>
                                <div className="flex flex-wrap gap-2 mt-1.5">
                                    {ICON_OPTIONS.map((name) => {
                                        const Ic = PRACTICE_ICON_MAP[name];
                                        return (
                                            <button
                                                key={name}
                                                type="button"
                                                onClick={() => setCatForm({ ...catForm, iconName: name })}
                                                className={`p-2.5 rounded-xl border cursor-pointer transition ${
                                                    catForm.iconName === name
                                                        ? 'bg-[#5899B5] text-white border-[#3D7690]'
                                                        : 'bg-slate-50 text-slate-600 border-slate-200'
                                                }`}
                                                title={name}
                                            >
                                                <Ic size={16} />
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Category Allotment Scope */}
                            <div className="space-y-2.5 pt-3 border-t border-slate-100">
                                <label className="block font-medium text-slate-600 mb-1">
                                    Allot Category To:
                                </label>
                                <div className="grid grid-cols-3 gap-2">
                                    {[
                                        ...(!isCollegeAdmin
                                            ? [{ id: 'global', label: 'All Colleges' }]
                                            : []),
                                        { id: 'college', label: 'Entire College(s)' },
                                        { id: 'batches', label: 'Specific Batch(es)' }
                                    ].map((sc) => (
                                        <button
                                            key={sc.id}
                                            type="button"
                                            onClick={() =>
                                                setCatForm({ ...catForm, targetScope: sc.id })
                                            }
                                            className={`py-2 px-2.5 rounded-xl border font-medium cursor-pointer ${
                                                catForm.targetScope === sc.id
                                                    ? 'bg-[#5899B5] text-white border-[#3D7690]'
                                                    : 'bg-slate-50 text-slate-600 border-slate-200'
                                            }`}
                                        >
                                            {sc.label}
                                        </button>
                                    ))}
                                </div>

                                {catForm.targetScope === 'college' && (
                                    <div className="max-h-36 overflow-y-auto space-y-1.5 pt-1">
                                        {colleges.map((c) => (
                                            <label
                                                key={c._id}
                                                className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={catForm.targetColleges.includes(String(c._id))}
                                                    onChange={() =>
                                                        setCatForm({
                                                            ...catForm,
                                                            targetColleges: toggleIdInList(
                                                                catForm.targetColleges,
                                                                c._id
                                                            )
                                                        })
                                                    }
                                                />
                                                <span>{c.name}</span>
                                            </label>
                                        ))}
                                    </div>
                                )}

                                {catForm.targetScope === 'batches' && (
                                    <div className="space-y-2 pt-1">
                                        <select
                                            value={catBatchFilterCollege}
                                            onChange={(e) => setCatBatchFilterCollege(e.target.value)}
                                            className="w-full px-3 py-1.5 rounded-xl border border-slate-200"
                                        >
                                            <option value="all">Filter by All Colleges</option>
                                            {colleges.map((c) => (
                                                <option key={c._id} value={c._id}>
                                                    {c.name}
                                                </option>
                                            ))}
                                        </select>
                                        <div className="max-h-36 overflow-y-auto space-y-1.5">
                                            {batches
                                                .filter(
                                                    (b) =>
                                                        catBatchFilterCollege === 'all' ||
                                                        String(b.collegeId?._id || b.collegeId) ===
                                                            String(catBatchFilterCollege)
                                                )
                                                .map((b) => (
                                                    <label
                                                        key={b._id}
                                                        className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer"
                                                    >
                                                        <span className="flex items-center gap-2">
                                                            <input
                                                                type="checkbox"
                                                                checked={catForm.targetBatches.includes(
                                                                    String(b._id)
                                                                )}
                                                                onChange={() =>
                                                                    setCatForm({
                                                                        ...catForm,
                                                                        targetBatches: toggleIdInList(
                                                                            catForm.targetBatches,
                                                                            b._id
                                                                        )
                                                                    })
                                                                }
                                                            />
                                                            <span>{b.batchName}</span>
                                                        </span>
                                                        <span className="text-[10px] text-slate-400">
                                                            {b.collegeId?.code || ''}
                                                        </span>
                                                    </label>
                                                ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Lock & Hide Toggles */}
                            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={catForm.isLocked}
                                        onChange={(e) =>
                                            setCatForm({ ...catForm, isLocked: e.target.checked })
                                        }
                                    />
                                    <span>Lock Entire Category</span>
                                </label>
                                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={catForm.isHidden}
                                        onChange={(e) =>
                                            setCatForm({ ...catForm, isHidden: e.target.checked })
                                        }
                                    />
                                    <span>Hide from Students</span>
                                </label>
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                            <button
                                type="button"
                                onClick={() => setCatModalOpen(false)}
                                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="px-5 py-2 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white font-semibold cursor-pointer disabled:opacity-50"
                            >
                                {saving ? 'Saving...' : editingCategoryId ? 'Update Category' : 'Create Category'}
                            </button>
                        </div>
                    </motion.form>
                </motion.div>
            )}
            </AnimatePresence>

            <PracticeExamResultsModal
                isOpen={resultsModal.open}
                onClose={() => setResultsModal({ open: false, exam: null, category: null })}
                token={token}
                exam={resultsModal.exam}
                category={resultsModal.category}
                collegeId={isolatedCollegeId}
                isTrainer={isTrainer}
            />
        </motion.div>
    );
};

export default AdminPracticeExams;
