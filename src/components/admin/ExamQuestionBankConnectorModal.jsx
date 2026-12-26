import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import {
    X,
    Database,
    Layers,
    Code2,
    Search,
    Check,
    CheckSquare,
    Square,
    Loader2,
    Plus,
    Shuffle,
    Eye,
    Lock,
    CheckCircle2,
    AlertTriangle,
    SlidersHorizontal
} from 'lucide-react';
import { createDefaultCodingDetails } from '../../utils/codingLanguages';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const OBJECTIVE_CATEGORY_OPTIONS = [
    { id: 'sca', label: 'SCA / MCQ' },
    { id: 'mca', label: 'MCA' },
    { id: 'fib', label: 'FIB' },
    { id: 'numeric', label: 'Numeric' },
    { id: 'true_false', label: 'True / False' }
];

const ALL_OBJ_CAT_IDS = OBJECTIVE_CATEGORY_OPTIONS.map((c) => c.id);

const capitalizeDifficulty = (d) => {
    const val = String(d || 'medium').toLowerCase();
    if (val === 'easy') return 'Easy';
    if (val === 'hard') return 'Hard';
    return 'Medium';
};

const mapBankQuestion = (bq, { targetType = 'exam', customMcqMarks = null, customCodingMarks = null } = {}) => {
    const isCoding = bq.type === 'coding';
    const resolvedMarks = isCoding
        ? customCodingMarks !== null
            ? Number(customCodingMarks)
            : Number(bq.points) || 10
        : customMcqMarks !== null
        ? Number(customMcqMarks)
        : Number(bq.points) || (targetType === 'practice' ? 1 : 5);

    const sourceCourseId = bq.courseId?._id || bq.courseId || null;
    const sourceModuleNumber = bq.moduleNumber || 1;
    const sourceModuleName = bq.moduleName || `Module ${sourceModuleNumber}`;

    if (targetType === 'practice') {
        if (isCoding) {
            return {
                type: 'coding',
                text: bq.text || bq.codingDetails?.title || '',
                points: Math.max(0.25, resolvedMarks),
                options: [],
                correctAnswerText: '',
                explanation: bq.explanation || bq.codingDetails?.explanation || '',
                topicTag: bq.topic || sourceModuleName,
                difficulty: capitalizeDifficulty(bq.difficulty),
                codingDetails: {
                    ...createDefaultCodingDetails(),
                    ...(bq.codingDetails || {})
                },
                sourceBankId: bq._id,
                sourceCourseId,
                sourceModuleNumber,
                sourceModuleName
            };
        }

        const normType =
            bq.type === 'mcq'
                ? 'single_correct'
                : bq.type === 'multiple'
                ? 'multiple_correct'
                : bq.type === 'fill_blanks'
                ? 'fill_blank'
                : bq.type || 'single_correct';

        const rawChoices = bq.options?.choices || [];
        let options = [];
        if (normType === 'true_false') {
            const trueCorrect =
                rawChoices.find((c) => String(c.text).toLowerCase() === 'true')?.isCorrect ??
                String(bq.correctAnswerText || '').toLowerCase() !== 'false';
            options = [
                { id: 'A', text: 'True', isCorrect: Boolean(trueCorrect) },
                { id: 'B', text: 'False', isCorrect: !trueCorrect }
            ];
        } else if (normType === 'single_correct' || normType === 'multiple_correct') {
            options = rawChoices.map((c, idx) => ({
                id: String.fromCharCode(65 + idx),
                text: String(c.text || ''),
                isCorrect: Boolean(c.isCorrect)
            }));
        }

        return {
            type: normType,
            text: bq.text || '',
            points: Math.max(0.25, resolvedMarks),
            options,
            correctAnswerText:
                normType === 'fill_blank' || normType === 'numeric'
                    ? String(bq.correctAnswerText || '')
                    : '',
            explanation: bq.explanation || '',
            topicTag: bq.topic || sourceModuleName,
            difficulty: capitalizeDifficulty(bq.difficulty),
            sourceBankId: bq._id,
            sourceCourseId,
            sourceModuleNumber,
            sourceModuleName
        };
    }

    // Default: Real Exam shape (CreateExam.jsx)
    if (isCoding) {
        return {
            id: Date.now() + Math.random(),
            sourceBankId: bq._id,
            sourceCourseId,
            sourceModuleNumber,
            sourceModuleName,
            type: 'coding',
            text: bq.text || bq.codingDetails?.title || '',
            options: [],
            correctAnswer: '',
            correctAnswers: [],
            marks: Math.max(1, resolvedMarks),
            sectionIndex: 0,
            codingDetails: {
                ...createDefaultCodingDetails(),
                ...(bq.codingDetails || {})
            }
        };
    }

    const normType =
        bq.type === 'mcq'
            ? 'single_correct'
            : bq.type === 'multiple'
            ? 'multiple_correct'
            : bq.type === 'fill_blanks'
            ? 'fill_blank'
            : bq.type || 'single_correct';

    const choices = bq.options?.choices || [];
    return {
        id: Date.now() + Math.random(),
        sourceBankId: bq._id,
        sourceCourseId,
        sourceModuleNumber,
        sourceModuleName,
        type: normType,
        text: bq.text || '',
        options:
            normType === 'true_false'
                ? ['True', 'False']
                : normType === 'fill_blank' || normType === 'numeric'
                ? []
                : choices.map((c) => c.text),
        correctAnswer:
            normType === 'multiple_correct'
                ? ''
                : bq.correctAnswerText || choices.find((c) => c.isCorrect)?.text || '',
        correctAnswers:
            normType === 'multiple_correct'
                ? choices.filter((c) => c.isCorrect).map((c) => c.text)
                : [],
        marks: Math.max(1, resolvedMarks),
        sectionIndex: 0
    };
};

const shuffleArray = (arr) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
};

const ExamQuestionBankConnectorModal = ({
    isOpen,
    onClose,
    token,
    targetType = 'exam', // 'exam' | 'practice'
    colleges = [],
    collegeId = '',
    lockCollege = false,
    courses = [],
    defaultCourseId = '',
    defaultProgrammingMode = 'include', // 'include' | 'exclude' | 'only'
    existingQuestions = [],
    onImportQuestions
}) => {
    const [selectedCollegeId, setSelectedCollegeId] = useState(collegeId || '');
    const [bankCatalog, setBankCatalog] = useState([]);
    const [scopedCollegeInfo, setScopedCollegeInfo] = useState(null);
    const [catalogTotals, setCatalogTotals] = useState({ totalQuestions: 0, objectiveCount: 0, codingCount: 0 });
    const [coursesLoading, setCoursesLoading] = useState(false);

    const [courseId, setCourseId] = useState(defaultCourseId || '');
    const [modules, setModules] = useState([]);
    const [modulesLoading, setModulesLoading] = useState(false);
    const [moduleScope, setModuleScope] = useState('multiple'); // 'single' | 'multiple'
    const [selectedModules, setSelectedModules] = useState([]);

    // Programming inclusion/exclusion + objective category filters
    const [programmingMode, setProgrammingMode] = useState(defaultProgrammingMode); // 'include' | 'exclude' | 'only'
    const [selectedObjCats, setSelectedObjCats] = useState([...ALL_OBJ_CAT_IDS]);
    const [selectedBankName, setSelectedBankName] = useState('');
    const [availableBanks, setAvailableBanks] = useState([]);
    const [difficulty, setDifficulty] = useState('');
    const [search, setSearch] = useState('');

    // Creator-controlled Question Counts & Marks
    const [modeTab, setModeTab] = useState('auto'); // 'auto' (Random Blueprint) | 'pick' (Manual Pick)
    const [mcqCount, setMcqCount] = useState(targetType === 'practice' ? 20 : 10);
    const [mcqMarks, setMcqMarks] = useState(targetType === 'practice' ? 1 : 2);
    const [codingCount, setCodingCount] = useState(2);
    const [codingMarks, setCodingMarks] = useState(10);
    const [applyCustomMarks, setApplyCustomMarks] = useState(true);
    const [replaceExisting, setReplaceExisting] = useState(false);

    // Fetched bank questions
    const [bankQuestions, setBankQuestions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedIds, setSelectedIds] = useState([]);
    const [error, setError] = useState('');

    const existingBankIds = useMemo(
        () => new Set((existingQuestions || []).map((q) => String(q.sourceBankId || '')).filter(Boolean)),
        [existingQuestions]
    );
    const existingTextSet = useMemo(
        () =>
            new Set(
                (existingQuestions || [])
                    .map((q) => String(q.text || '').trim().toLowerCase())
                    .filter(Boolean)
            ),
        [existingQuestions]
    );

    // Initialize on open
    useEffect(() => {
        if (!isOpen) return;
        setSelectedCollegeId(collegeId || '');
        setCourseId(defaultCourseId || '');
        setSelectedBankName('');
        setAvailableBanks([]);
        setProgrammingMode(defaultProgrammingMode || 'include');
        setSelectedObjCats([...ALL_OBJ_CAT_IDS]);
        setDifficulty('');
        setSearch('');
        setSelectedIds([]);
        setModeTab('auto');
        setMcqCount(targetType === 'practice' ? 20 : 10);
        setMcqMarks(targetType === 'practice' ? 1 : 2);
        setCodingCount(defaultProgrammingMode === 'exclude' ? 0 : 2);
        setCodingMarks(10);
        setApplyCustomMarks(true);
        setReplaceExisting(false);
        setError('');
    }, [isOpen, collegeId, defaultCourseId, defaultProgrammingMode, targetType]);

    // Directly fetch Question Bank catalog (Course Name + College Code + Question Counts)
    useEffect(() => {
        if (!isOpen || !token) return;
        let cancelled = false;
        setCoursesLoading(true);
        const effCol = lockCollege ? (collegeId || '') : selectedCollegeId;
        const params = effCol ? `?collegeId=${effCol}` : '';
        axios
            .get(`${API}/question-bank/catalog${params}`, { headers: { Authorization: `Bearer ${token}` } })
            .then((res) => {
                if (cancelled) return;
                const list = res.data?.data || [];
                setBankCatalog(list);
                setScopedCollegeInfo(res.data?.college || null);
                setCatalogTotals(res.data?.totals || { totalQuestions: 0, objectiveCount: 0, codingCount: 0 });
                setCourseId((prev) => (prev && list.some((b) => b.courseId === prev) ? prev : ''));
            })
            .catch(() => {
                if (!cancelled) setBankCatalog([]);
            })
            .finally(() => {
                if (!cancelled) setCoursesLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [isOpen, selectedCollegeId, collegeId, lockCollege, token]);

    // Auto-fetch Course Modules & Named Banks when courseId or selectedBankName changes
    useEffect(() => {
        if (!isOpen || !token || !courseId) {
            setModules([]);
            setSelectedModules([]);
            setAvailableBanks([]);
            return;
        }
        let cancelled = false;
        setModulesLoading(true);
        const params = new URLSearchParams();
        if (selectedCollegeId) params.set('collegeId', selectedCollegeId);
        if (selectedBankName) params.set('bankName', selectedBankName);
        const qs = params.toString() ? `?${params.toString()}` : '';
        axios
            .get(`${API}/question-bank/course-modules/${courseId}${qs}`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then((res) => {
                if (!cancelled && res.data?.success) {
                    const list = res.data.data?.modules || [];
                    setModules(list);
                    setAvailableBanks(res.data.data?.availableBanks || []);
                    setSelectedModules(list.map((m) => m.moduleNumber));
                    setModuleScope('multiple');
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setModules([]);
                    setSelectedModules([]);
                    setAvailableBanks([]);
                }
            })
            .finally(() => {
                if (!cancelled) setModulesLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [isOpen, token, courseId, selectedCollegeId, selectedBankName]);

    // Fetch matching questions from Question Bank
    const fetchBankQuestions = useCallback(async () => {
        if (!isOpen || !token) return;
        if (programmingMode === 'exclude' && selectedObjCats.length === 0) {
            setBankQuestions([]);
            setSelectedIds([]);
            return;
        }

        setLoading(true);
        setError('');
        try {
            const params = new URLSearchParams({ limit: '250', page: '1' });
            if (selectedCollegeId) params.set('collegeId', selectedCollegeId);
            if (courseId) params.set('courseId', courseId);
            if (selectedBankName) params.set('bankName', selectedBankName);
            if (courseId && selectedModules.length > 0) {
                params.set('modules', selectedModules.join(','));
            }
            if (difficulty) params.set('difficulty', difficulty);
            if (search.trim()) params.set('search', search.trim());

            if (programmingMode === 'only') {
                params.set('includeProgramming', 'only');
            } else if (programmingMode === 'exclude') {
                params.set('includeProgramming', 'false');
                if (selectedObjCats.length > 0 && selectedObjCats.length < ALL_OBJ_CAT_IDS.length) {
                    params.set('categories', selectedObjCats.join(','));
                }
            } else {
                const cats = [...selectedObjCats, 'coding'];
                params.set('includeProgramming', 'true');
                if (selectedObjCats.length < ALL_OBJ_CAT_IDS.length) {
                    params.set('categories', cats.join(','));
                }
            }

            const res = await axios.get(`${API}/question-bank?${params.toString()}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data?.success) {
                const list = res.data.data || [];
                setBankQuestions(list);
                setSelectedIds((prev) => prev.filter((id) => list.some((q) => q._id === id)));
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load questions from Question Bank.');
        } finally {
            setLoading(false);
        }
    }, [
        isOpen,
        token,
        selectedCollegeId,
        courseId,
        selectedBankName,
        selectedModules,
        programmingMode,
        selectedObjCats,
        difficulty,
        search
    ]);

    useEffect(() => {
        const t = setTimeout(() => {
            fetchBankQuestions();
        }, 180);
        return () => clearTimeout(t);
    }, [fetchBankQuestions]);

    const isAlreadyInExam = useCallback(
        (bq) =>
            existingBankIds.has(String(bq._id)) ||
            existingTextSet.has(String(bq.text || '').trim().toLowerCase()),
        [existingBankIds, existingTextSet]
    );

    const availableObjective = useMemo(
        () => bankQuestions.filter((q) => q.type !== 'coding' && (replaceExisting || !isAlreadyInExam(q))),
        [bankQuestions, replaceExisting, isAlreadyInExam]
    );
    const availableCoding = useMemo(
        () => bankQuestions.filter((q) => q.type === 'coding' && (replaceExisting || !isAlreadyInExam(q))),
        [bankQuestions, replaceExisting, isAlreadyInExam]
    );

    if (!isOpen) return null;

    const handleScopeChange = (nextScope) => {
        setModuleScope(nextScope);
        if (nextScope === 'single') {
            const first = selectedModules[0] || modules[0]?.moduleNumber;
            setSelectedModules(first ? [first] : []);
        } else {
            const all = modules.map((m) => m.moduleNumber);
            setSelectedModules(selectedModules.length > 0 ? selectedModules : all);
        }
    };

    const handleModuleClick = (modNum) => {
        if (moduleScope === 'single') {
            if (selectedModules.length === 1 && selectedModules[0] === modNum) {
                setSelectedModules([]);
                return;
            }
            setSelectedModules([modNum]);
            return;
        }
        setSelectedModules((prev) =>
            prev.includes(modNum)
                ? prev.filter((n) => n !== modNum)
                : [...prev, modNum].sort((a, b) => a - b)
        );
    };

    const toggleObjCat = (catId) => {
        setSelectedObjCats((prev) =>
            prev.includes(catId) ? prev.filter((c) => c !== catId) : [...prev, catId]
        );
    };

    const toggleQuestion = (id) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const selectableQuestions = bankQuestions.filter((q) => replaceExisting || !isAlreadyInExam(q));

    const handleSelectAllVisible = () => {
        if (selectedIds.length === selectableQuestions.length && selectableQuestions.length > 0) {
            setSelectedIds([]);
        } else {
            setSelectedIds(selectableQuestions.map((q) => q._id));
        }
    };

    const buildBlueprintMeta = (generationMode, importedList) => {
        const selectedBank = bankCatalog.find((b) => b.courseId === courseId);
        const importedMcq = importedList.filter((q) => q.type !== 'coding').length;
        const importedCode = importedList.filter((q) => q.type === 'coding').length;
        return {
            connected: true,
            generationMode,
            sourceCollegeId: selectedCollegeId || selectedBank?.collegeId || null,
            sourceCourseId: courseId || null,
            sourceCourseName:
                selectedBank?.label ||
                selectedBank?.courseName ||
                (scopedCollegeInfo ? `All Banks in ${scopedCollegeInfo.code}` : 'All Question Banks'),
            selectedModules: courseId ? selectedModules : [],
            programmingMode,
            mcqCount: importedMcq,
            mcqMarks: applyCustomMarks ? Number(mcqMarks) || 1 : 0,
            codingCount: importedCode,
            codingMarks: applyCustomMarks ? Number(codingMarks) || 10 : 0,
            totalBankQuestions: importedList.length,
            generatedAt: new Date().toISOString()
        };
    };

    const handleImportSelected = () => {
        const picked = bankQuestions.filter((q) => selectedIds.includes(q._id));
        if (picked.length === 0) return;
        const mapped = picked.map((bq) =>
            mapBankQuestion(bq, {
                targetType,
                customMcqMarks: applyCustomMarks ? Number(mcqMarks) || 1 : null,
                customCodingMarks: applyCustomMarks ? Number(codingMarks) || 10 : null
            })
        );
        onImportQuestions(mapped, {
            replaceExisting,
            courseId,
            modules: selectedModules,
            programmingMode,
            blueprint: buildBlueprintMeta('manual', mapped)
        });
        onClose();
    };

    const handleAutoPullRandom = () => {
        setError('');
        const wantObj =
            programmingMode === 'only' ? 0 : Math.min(Math.max(0, Number(mcqCount) || 0), availableObjective.length);
        const wantCode =
            programmingMode === 'exclude' ? 0 : Math.min(Math.max(0, Number(codingCount) || 0), availableCoding.length);

        const chosen = [
            ...shuffleArray(availableObjective).slice(0, wantObj),
            ...shuffleArray(availableCoding).slice(0, wantCode)
        ];

        if (chosen.length === 0) {
            setError(
                'No matching questions available for the requested counts/filters. Try clearing Course/Module filters to pull randomly from the entire Question Bank, or check "Replace existing questions".'
            );
            return;
        }

        const mapped = chosen.map((bq) =>
            mapBankQuestion(bq, {
                targetType,
                customMcqMarks: applyCustomMarks ? Number(mcqMarks) || 1 : null,
                customCodingMarks: applyCustomMarks ? Number(codingMarks) || 10 : null
            })
        );
        onImportQuestions(mapped, {
            replaceExisting,
            courseId,
            modules: selectedModules,
            programmingMode,
            blueprint: buildBlueprintMeta('random', mapped)
        });
        onClose();
    };

    // Live marks projection for Random Blueprint
    const effectiveMcqPull =
        programmingMode === 'only' ? 0 : Math.min(Math.max(0, Number(mcqCount) || 0), availableObjective.length);
    const effectiveCodePull =
        programmingMode === 'exclude' ? 0 : Math.min(Math.max(0, Number(codingCount) || 0), availableCoding.length);
    const projectedMcqMarks = effectiveMcqPull * (Number(mcqMarks) || 1);
    const projectedCodeMarks = effectiveCodePull * (Number(codingMarks) || 10);
    const projectedTotalMarks = projectedMcqMarks + projectedCodeMarks;

    const selectedObjCount = bankQuestions.filter(
        (q) => selectedIds.includes(q._id) && q.type !== 'coding'
    ).length;
    const selectedCodeCount = bankQuestions.filter(
        (q) => selectedIds.includes(q._id) && q.type === 'coding'
    ).length;

    return (
        <div
            className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-6 bg-slate-900/45 backdrop-blur-xs"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
                {/* Clean Light Header */}
                <div className="px-7 py-5 bg-white border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
                    <div className="flex items-center gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 text-[#3D7690] flex items-center justify-center shrink-0">
                            <Database size={19} />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-slate-900">
                                {targetType === 'practice'
                                    ? 'Schedule Practice Exam from Question Bank'
                                    : 'Schedule Exam Paper from Question Bank'}
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Choose source (College / Course / Modules) or leave open for random across the entire bank. Set MCQ &amp; Coding counts and marks.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer transition"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 overflow-y-auto p-6 sm:p-7 space-y-6 bg-slate-50/60">
                    {/* SECTION 1: WHERE TO PULL FROM (Optional — leave as All for Random across entire bank!) */}
                    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                                1. Choose Source (Optional — Leave as &ldquo;All&rdquo; for Random Bank Pull)
                            </h4>
                            <span className="text-[11px] font-medium text-slate-500">
                                Matching Pool: <b className="text-slate-800">{availableObjective.length}</b> MCQ/Obj ·{' '}
                                <b className="text-slate-800">{availableCoding.length}</b> Coding
                            </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label className="text-xs font-semibold text-slate-700">
                                        Course (College Code)
                                    </label>
                                    {lockCollege && scopedCollegeInfo && (
                                        <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-[#3D7690] text-[10.5px] font-bold">
                                            {scopedCollegeInfo.code}
                                        </span>
                                    )}
                                </div>
                                <select
                                    value={courseId}
                                    disabled={coursesLoading}
                                    onChange={(e) => {
                                        const picked = bankCatalog.find((b) => b.courseId === e.target.value);
                                        if (!lockCollege && picked?.collegeId) {
                                            setSelectedCollegeId(picked.collegeId);
                                        }
                                        setCourseId(e.target.value);
                                        setSelectedBankName('');
                                    }}
                                    className="w-full h-11 px-4 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#5899B5] disabled:opacity-60"
                                >
                                    <option value="">
                                        {coursesLoading
                                            ? 'Loading Question Banks...'
                                            : scopedCollegeInfo
                                            ? `All Banks in ${scopedCollegeInfo.code} (${catalogTotals.totalQuestions} Qs)`
                                            : `All Question Banks (${catalogTotals.totalQuestions} Qs)`}
                                    </option>
                                    {bankCatalog.map((b) => (
                                        <option key={`${b.collegeId}-${b.courseId}`} value={b.courseId}>
                                            {b.label} — {b.totalQuestions} Qs{b.codingCount > 0 ? ` (${b.codingCount} Code)` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-2">
                                    Question Bank Name (Version)
                                </label>
                                <select
                                    disabled={!courseId || availableBanks.length === 0}
                                    value={selectedBankName}
                                    onChange={(e) => setSelectedBankName(e.target.value)}
                                    className="w-full h-11 px-4 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#5899B5] disabled:opacity-60"
                                >
                                    <option value="">
                                        {!courseId
                                            ? 'Select a course to pick a bank version'
                                            : availableBanks.length === 0
                                            ? 'All Question Banks in Course'
                                            : `All Versions (${availableBanks.length})`}
                                    </option>
                                    {availableBanks.map((bn) => (
                                        <option key={bn.bankName} value={bn.bankName}>
                                            {bn.bankName} — {bn.totalQuestions} Qs{bn.codingCount > 0 ? ` (${bn.codingCount} Code)` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-2">
                                    Programming Questions
                                </label>
                                <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 h-11">
                                    {[
                                        { id: 'include', label: 'Include Both' },
                                        { id: 'exclude', label: 'Exclude Coding' },
                                        { id: 'only', label: 'Coding Only' }
                                    ].map((opt) => (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => {
                                                setProgrammingMode(opt.id);
                                                if (opt.id === 'exclude') setCodingCount(0);
                                                else if (codingCount === 0) setCodingCount(2);
                                            }}
                                            className={`rounded-md text-xs font-semibold transition cursor-pointer ${
                                                programmingMode === opt.id
                                                    ? 'bg-white text-[#3D7690] shadow-2xs'
                                                    : 'text-slate-600 hover:text-slate-900'
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Auto-Fetched Course Modules with Single / Multiple + Deselect */}
                        {courseId && (
                            <div className="pt-4 border-t border-slate-100 space-y-3.5">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-2">
                                        <Layers size={14} className="text-[#5899B5]" />
                                        <span className="text-xs font-semibold text-slate-700">Modules</span>
                                        <span className="text-[11px] text-slate-500">
                                            {modulesLoading
                                                ? 'Fetching...'
                                                : selectedModules.length === 0
                                                ? '(None chosen — will pull randomly from ALL modules)'
                                                : `(${selectedModules.length} of ${modules.length} selected — click to toggle)`}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-3">
                                        <div className="inline-flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
                                            <button
                                                type="button"
                                                onClick={() => handleScopeChange('single')}
                                                className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                                                    moduleScope === 'single'
                                                        ? 'bg-white text-[#3D7690] shadow-2xs'
                                                        : 'text-slate-600'
                                                }`}
                                            >
                                                Single
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleScopeChange('multiple')}
                                                className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                                                    moduleScope === 'multiple'
                                                        ? 'bg-white text-[#3D7690] shadow-2xs'
                                                        : 'text-slate-600'
                                                }`}
                                            >
                                                Multiple
                                            </button>
                                        </div>

                                        {modules.length > 0 && (
                                            <div className="flex items-center gap-2.5 text-xs">
                                                {selectedModules.length < modules.length && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setModuleScope('multiple');
                                                            setSelectedModules(modules.map((m) => m.moduleNumber));
                                                        }}
                                                        className="font-semibold text-[#3D7690] hover:underline cursor-pointer"
                                                    >
                                                        Select All
                                                    </button>
                                                )}
                                                {selectedModules.length > 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedModules([])}
                                                        className="font-semibold text-slate-500 hover:text-rose-600 hover:underline cursor-pointer"
                                                    >
                                                        Deselect All
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-2.5">
                                    {modules.map((m) => {
                                        const isSelected = selectedModules.includes(m.moduleNumber);
                                        return (
                                            <button
                                                key={m.moduleNumber}
                                                type="button"
                                                onClick={() => handleModuleClick(m.moduleNumber)}
                                                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                                                    isSelected
                                                        ? 'bg-[#5899B5] text-white border-[#5899B5]'
                                                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#5899B5] hover:text-slate-900'
                                                }`}
                                            >
                                                {isSelected && <Check size={13} />}
                                                <span>{m.label}</span>
                                                <span
                                                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                                                        isSelected
                                                            ? 'bg-white/20 text-white'
                                                            : 'bg-white border border-slate-200 text-slate-500'
                                                    }`}
                                                >
                                                    {m.questionCount} Qs
                                                    {m.codingCount > 0 ? ` · ${m.codingCount} Code` : ''}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Objective Types + Difficulty + Search */}
                        <div className="pt-4 border-t border-slate-100 space-y-3.5">
                            {programmingMode !== 'only' && (
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-semibold text-slate-600 mr-1">
                                        Objective Types:
                                    </span>
                                    {OBJECTIVE_CATEGORY_OPTIONS.map((cat) => {
                                        const active = selectedObjCats.includes(cat.id);
                                        return (
                                            <button
                                                key={cat.id}
                                                type="button"
                                                onClick={() => toggleObjCat(cat.id)}
                                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                                                    active
                                                        ? 'bg-sky-50 border-[#5899B5] text-[#3D7690]'
                                                        : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700'
                                                }`}
                                            >
                                                {active && <Check size={12} />}
                                                {cat.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="sm:col-span-2 relative">
                                    <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Optional search filter (topic, keyword, coding title)..."
                                        className="w-full h-10 pl-10 pr-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:border-[#5899B5]"
                                    />
                                </div>
                                <select
                                    value={difficulty}
                                    onChange={(e) => setDifficulty(e.target.value)}
                                    className="w-full h-10 px-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#5899B5]"
                                >
                                    <option value="">All Difficulties</option>
                                    <option value="easy">Easy</option>
                                    <option value="medium">Medium</option>
                                    <option value="hard">Hard</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* SECTION 2: CREATOR CONTROLS — QUESTION COUNTS & MARKS PER TYPE */}
                    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <SlidersHorizontal size={15} className="text-[#5899B5]" />
                                <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                                    2. Paper Blueprint — Question Counts &amp; Marks (Controlled by Exam Creator)
                                </h4>
                            </div>

                            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={applyCustomMarks}
                                    onChange={(e) => setApplyCustomMarks(e.target.checked)}
                                    className="w-4 h-4 rounded accent-[#5899B5]"
                                />
                                <span>Apply my marks below to imported questions</span>
                            </label>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {programmingMode !== 'only' && (
                                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-slate-800">
                                            MCQ / Objective Questions
                                        </span>
                                        <span className="text-[11px] font-mono text-slate-500">
                                            {availableObjective.length} available
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                                                No. of MCQs (Random)
                                            </label>
                                            <input
                                                type="number"
                                                min={0}
                                                max={availableObjective.length}
                                                value={mcqCount}
                                                onChange={(e) => setMcqCount(Math.max(0, Number(e.target.value)))}
                                                className="w-full h-10 px-3.5 rounded-lg bg-white border border-slate-200 text-sm font-semibold text-slate-900 focus:border-[#5899B5]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                                                Marks per MCQ
                                            </label>
                                            <input
                                                type="number"
                                                min={targetType === 'practice' ? 0.5 : 1}
                                                step={targetType === 'practice' ? 0.5 : 1}
                                                disabled={!applyCustomMarks}
                                                value={mcqMarks}
                                                onChange={(e) => setMcqMarks(Math.max(0.5, Number(e.target.value)))}
                                                className="w-full h-10 px-3.5 rounded-lg bg-white border border-slate-200 text-sm font-semibold text-slate-900 focus:border-[#5899B5] disabled:opacity-50"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {programmingMode !== 'exclude' && (
                                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-slate-800 inline-flex items-center gap-1.5">
                                            <Code2 size={14} className="text-[#3D7690]" />
                                            Coding / Programming Questions
                                        </span>
                                        <span className="text-[11px] font-mono text-slate-500">
                                            {availableCoding.length} available
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                                                No. of Coding Qs (Random)
                                            </label>
                                            <input
                                                type="number"
                                                min={0}
                                                max={availableCoding.length}
                                                value={codingCount}
                                                onChange={(e) => setCodingCount(Math.max(0, Number(e.target.value)))}
                                                className="w-full h-10 px-3.5 rounded-lg bg-white border border-slate-200 text-sm font-semibold text-slate-900 focus:border-[#5899B5]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                                                Marks per Coding Q
                                            </label>
                                            <input
                                                type="number"
                                                min={1}
                                                step={1}
                                                disabled={!applyCustomMarks}
                                                value={codingMarks}
                                                onChange={(e) => setCodingMarks(Math.max(1, Number(e.target.value)))}
                                                className="w-full h-10 px-3.5 rounded-lg bg-white border border-slate-200 text-sm font-semibold text-slate-900 focus:border-[#5899B5] disabled:opacity-50"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Live Blueprint Marks Summary */}
                        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg bg-sky-50/70 border border-sky-200/80 text-xs">
                            <span className="text-slate-700 font-medium">
                                Random Paper Projection:{' '}
                                {programmingMode !== 'only' && (
                                    <b>
                                        {effectiveMcqPull} MCQ × {mcqMarks}m ({projectedMcqMarks}m)
                                    </b>
                                )}
                                {programmingMode === 'include' && ' + '}
                                {programmingMode !== 'exclude' && (
                                    <b>
                                        {effectiveCodePull} Coding × {codingMarks}m ({projectedCodeMarks}m)
                                    </b>
                                )}
                            </span>
                            <span className="font-bold text-[#3D7690]">
                                Total: {effectiveMcqPull + effectiveCodePull} Qs · {projectedTotalMarks} Marks
                            </span>
                        </div>
                    </div>

                    {error && (
                        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
                            <AlertTriangle size={15} className="shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* SECTION 3: RANDOM AUTO-GENERATE vs MANUAL PICK */}
                    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                        <div className="px-6 pt-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => setModeTab('auto')}
                                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
                                        modeTab === 'auto'
                                            ? 'border-[#5899B5] text-[#3D7690]'
                                            : 'border-transparent text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    <Shuffle size={14} />
                                    Random Paper Generator (Fastest)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setModeTab('pick')}
                                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
                                        modeTab === 'pick'
                                            ? 'border-[#5899B5] text-[#3D7690]'
                                            : 'border-transparent text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    <CheckSquare size={14} />
                                    Pick Manually ({bankQuestions.length} matching)
                                </button>
                            </div>

                            <label className="inline-flex items-center gap-2 pb-2.5 text-xs font-medium text-slate-600 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={replaceExisting}
                                    onChange={(e) => setReplaceExisting(e.target.checked)}
                                    className="w-4 h-4 rounded accent-[#5899B5]"
                                />
                                <span>Replace existing questions</span>
                            </label>
                        </div>

                        <div className="p-6">
                            {loading ? (
                                <div className="py-12 flex flex-col items-center justify-center gap-2">
                                    <Loader2 size={24} className="animate-spin text-[#5899B5]" />
                                    <p className="text-xs text-slate-400">Scanning Question Bank pool...</p>
                                </div>
                            ) : modeTab === 'auto' ? (
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 p-5 rounded-xl bg-slate-50/70 border border-slate-200">
                                    <div className="space-y-1.5">
                                        <p className="text-sm font-bold text-slate-900">
                                            Ready to Randomly Schedule {effectiveMcqPull + effectiveCodePull} Question(s)
                                        </p>
                                        <p className="text-xs text-slate-500 leading-relaxed max-w-xl">
                                            {courseId
                                                ? selectedModules.length > 0
                                                    ? `Pulling randomly from ${selectedModules.map((n) => `Module ${n}`).join(', ')} of your selected course.`
                                                    : 'No specific module checked — pulling randomly across ALL modules of your selected course.'
                                                : 'No specific course chosen — pulling randomly across the ENTIRE Question Bank pool.'}
                                            {' '}All selected questions are tracked cleanly in this exam&apos;s Question Bank blueprint.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        disabled={effectiveMcqPull + effectiveCodePull === 0}
                                        onClick={handleAutoPullRandom}
                                        className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50 shrink-0"
                                    >
                                        <Shuffle size={15} />
                                        Generate Random Paper ({effectiveMcqPull + effectiveCodePull} Qs)
                                    </button>
                                </div>
                            ) : bankQuestions.length === 0 ? (
                                <div className="py-12 text-center space-y-2">
                                    <Database size={28} className="text-slate-300 mx-auto" />
                                    <p className="text-sm font-semibold text-slate-700">
                                        No matching questions found
                                    </p>
                                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                                        Try switching Course Source to &ldquo;All Courses&rdquo; or adjusting Programming / Category filters above.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-3.5">
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                        <button
                                            type="button"
                                            onClick={handleSelectAllVisible}
                                            className="inline-flex items-center gap-1.5 font-semibold text-[#3D7690] cursor-pointer"
                                        >
                                            {selectedIds.length === selectableQuestions.length && selectableQuestions.length > 0 ? (
                                                <CheckSquare size={15} />
                                            ) : (
                                                <Square size={15} />
                                            )}
                                            {selectedIds.length === selectableQuestions.length && selectableQuestions.length > 0
                                                ? 'Deselect All'
                                                : `Select All Available (${selectableQuestions.length})`}
                                        </button>
                                        <span className="text-slate-500">
                                            Didn&apos;t want to hand-pick? Click <b>Random Fallback</b> below to auto-fill!
                                        </span>
                                    </div>

                                    <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-[320px] overflow-y-auto">
                                        {bankQuestions.map((bq) => {
                                            const already = !replaceExisting && isAlreadyInExam(bq);
                                            const checked = selectedIds.includes(bq._id);
                                            const isCoding = bq.type === 'coding';
                                            const pubCount = (bq.codingDetails?.testCases || []).filter((t) => !t.isHidden).length;
                                            const privCount = (bq.codingDetails?.testCases || []).filter((t) => t.isHidden).length;
                                            const displayPts = applyCustomMarks
                                                ? isCoding
                                                    ? codingMarks
                                                    : mcqMarks
                                                : bq.points;

                                            return (
                                                <div
                                                    key={bq._id}
                                                    onClick={() => {
                                                        if (!already) toggleQuestion(bq._id);
                                                    }}
                                                    className={`px-4 py-3.5 flex items-start gap-3.5 transition ${
                                                        already
                                                            ? 'bg-slate-50/70 opacity-65 cursor-not-allowed'
                                                            : checked
                                                            ? 'bg-sky-50/70 cursor-pointer'
                                                            : 'bg-white hover:bg-slate-50 cursor-pointer'
                                                    }`}
                                                >
                                                    <div className="pt-0.5 text-[#5899B5]">
                                                        {already ? (
                                                            <CheckCircle2 size={16} className="text-emerald-600" />
                                                        ) : checked ? (
                                                            <CheckSquare size={16} />
                                                        ) : (
                                                            <Square size={16} className="text-slate-300" />
                                                        )}
                                                    </div>
                                                    <div className="min-w-0 flex-1 space-y-1.5">
                                                        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                                                            <span
                                                                className={`px-2 py-0.5 rounded border font-semibold uppercase ${
                                                                    isCoding
                                                                        ? 'bg-sky-50 border-sky-200 text-[#3D7690]'
                                                                        : 'bg-slate-100 border-slate-200 text-slate-700'
                                                                }`}
                                                            >
                                                                {isCoding ? 'Programming' : bq.type?.replace(/_/g, ' ')}
                                                            </span>
                                                            <span className="px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-700 font-semibold">
                                                                {bq.moduleName || `Module ${bq.moduleNumber || 1}`}
                                                            </span>
                                                            {bq.courseId?.name && (
                                                                <span className="px-2 py-0.5 rounded bg-slate-50 text-slate-600 font-medium">
                                                                    {bq.courseId.name}
                                                                </span>
                                                            )}
                                                            <span className="px-2 py-0.5 rounded bg-slate-50 text-slate-500 uppercase font-semibold">
                                                                {bq.difficulty || 'medium'}
                                                            </span>
                                                            {isCoding && (
                                                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-600 font-medium">
                                                                    <Eye size={10} className="text-emerald-600" /> {pubCount}
                                                                    <Lock size={10} /> {privCount}
                                                                </span>
                                                            )}
                                                            {already && (
                                                                <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold">
                                                                    Already Added
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-xs font-medium text-slate-800 line-clamp-2 leading-relaxed">
                                                            {isCoding && bq.codingDetails?.title
                                                                ? `${bq.codingDetails.title} — ${bq.text}`
                                                                : bq.text}
                                                        </p>
                                                    </div>
                                                    <span className="text-[11px] font-mono font-semibold text-slate-600 shrink-0">
                                                        {displayPts} pts
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Clean Light Footer with Random Fallback */}
                <div className="px-7 py-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
                    <span className="text-xs text-slate-500">
                        {modeTab === 'pick' && selectedIds.length > 0 ? (
                            <>
                                Selected: <b className="text-slate-800">{selectedIds.length}</b> ({selectedObjCount} MCQ · {selectedCodeCount} Coding)
                            </>
                        ) : (
                            <>
                                Random Ready: <b className="text-slate-800">{effectiveMcqPull}</b> MCQ +{' '}
                                <b className="text-slate-800">{effectiveCodePull}</b> Coding ={' '}
                                <b className="text-[#3D7690]">{projectedTotalMarks} Marks</b>
                            </>
                        )}
                    </span>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
                        >
                            Cancel
                        </button>

                        {/* Random Fallback button available even when on Manual Pick tab if user didn't pick specific questions */}
                        {modeTab === 'pick' && selectedIds.length === 0 && (
                            <button
                                type="button"
                                disabled={effectiveMcqPull + effectiveCodePull === 0}
                                onClick={handleAutoPullRandom}
                                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold cursor-pointer disabled:opacity-50 transition"
                            >
                                <Shuffle size={14} />
                                Pick Randomly ({effectiveMcqPull + effectiveCodePull} Qs)
                            </button>
                        )}

                        {modeTab === 'pick' && selectedIds.length > 0 && (
                            <button
                                type="button"
                                onClick={handleImportSelected}
                                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold cursor-pointer transition"
                            >
                                <Plus size={14} />
                                Add Selected ({selectedIds.length})
                            </button>
                        )}

                        {modeTab === 'auto' && (
                            <button
                                type="button"
                                disabled={effectiveMcqPull + effectiveCodePull === 0}
                                onClick={handleAutoPullRandom}
                                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold cursor-pointer disabled:opacity-50 transition"
                            >
                                <Shuffle size={14} />
                                Generate Random Paper
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ExamQuestionBankConnectorModal;
