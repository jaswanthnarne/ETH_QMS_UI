import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
    X,
    Plus,
    Trash2,
    Loader2,
    Code2,
    Eye,
    Lock,
    CheckCircle2,
    Layers
} from 'lucide-react';
import {
    CODING_LANGUAGES,
    ALL_LANGUAGE_IDS,
    DEFAULT_STARTER_CODES,
    createDefaultCodingDetails
} from '../../utils/codingLanguages';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const CATEGORIES = [
    { id: 'single_correct', label: 'SCA / MCQ' },
    { id: 'multiple_correct', label: 'MCA (Multi)' },
    { id: 'fill_blank', label: 'FIB (Fill Blank)' },
    { id: 'numeric', label: 'Numeric' },
    { id: 'true_false', label: 'True / False' },
    { id: 'coding', label: 'Programming' }
];

const QuestionBankFormModal = ({
    isOpen,
    onClose,
    onSaved,
    token,
    colleges = [],
    courses = [],
    defaultCollegeId = '',
    defaultCourseId = '',
    defaultBankName = '',
    defaultModuleNumber = 1,
    editingQuestion = null,
    isCollegeAdmin = false
}) => {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    // Auto-fetched courses & course modules
    const [localCourses, setLocalCourses] = useState(courses);
    const [modules, setModules] = useState([]);
    const [modulesLoading, setModulesLoading] = useState(false);

    // Form state
    const [collegeId, setCollegeId] = useState(defaultCollegeId || '');
    const [courseId, setCourseId] = useState(defaultCourseId || '');
    const [bankName, setBankName] = useState(defaultBankName || 'Default Question Bank');
    const [moduleNumber, setModuleNumber] = useState(defaultModuleNumber || 1);
    const [type, setType] = useState('single_correct');
    const [difficulty, setDifficulty] = useState('medium');
    const [points, setPoints] = useState(1);
    const [topic, setTopic] = useState('');
    const [text, setText] = useState('');
    const [explanation, setExplanation] = useState('');
    const [options, setOptions] = useState(['', '', '', '']);
    const [correctAnswer, setCorrectAnswer] = useState('');
    const [correctAnswers, setCorrectAnswers] = useState([]);

    // Programming state
    const [coding, setCoding] = useState(() => createDefaultCodingDetails());
    const [activeCodeLang, setActiveCodeLang] = useState('python');
    const [codeTab, setCodeTab] = useState('starter'); // 'starter' | 'solution'

    // Hydrate on open
    useEffect(() => {
        if (!isOpen) return;
        setError('');
        if (editingQuestion) {
            const q = editingQuestion;
            setCollegeId(q.collegeId?._id || q.collegeId || defaultCollegeId || '');
            setCourseId(q.courseId?._id || q.courseId || defaultCourseId || '');
            setBankName(q.bankName || defaultBankName || 'Default Question Bank');
            setModuleNumber(q.moduleNumber || 1);
            const normType =
                q.type === 'mcq'
                    ? 'single_correct'
                    : q.type === 'multiple'
                    ? 'multiple_correct'
                    : q.type === 'fill_blanks'
                    ? 'fill_blank'
                    : q.type || 'single_correct';
            setType(normType);
            setDifficulty(q.difficulty || 'medium');
            setPoints(q.points || (normType === 'coding' ? 10 : 1));
            setTopic(q.topic || '');
            setText(q.text || '');
            setExplanation(q.explanation || q.codingDetails?.explanation || '');

            const ch = q.options?.choices || [];
            if (normType === 'single_correct') {
                setOptions(ch.length >= 2 ? ch.map((c) => c.text) : ['', '', '', '']);
                setCorrectAnswer(ch.find((c) => c.isCorrect)?.text || '');
                setCorrectAnswers([]);
            } else if (normType === 'multiple_correct') {
                setOptions(ch.length >= 2 ? ch.map((c) => c.text) : ['', '', '', '']);
                setCorrectAnswers(ch.filter((c) => c.isCorrect).map((c) => c.text));
                setCorrectAnswer('');
            } else if (normType === 'true_false') {
                setCorrectAnswer(ch.find((c) => c.isCorrect)?.text || 'True');
                setOptions(['True', 'False']);
                setCorrectAnswers([]);
            } else if (normType === 'fill_blank' || normType === 'numeric') {
                setCorrectAnswer(q.correctAnswerText || '');
                setOptions(['', '', '', '']);
                setCorrectAnswers([]);
            } else if (normType === 'coding') {
                const cd = q.codingDetails || {};
                const rawAllowed =
                    Array.isArray(cd.allowedLanguages) && cd.allowedLanguages.length > 0
                        ? cd.allowedLanguages.filter((l) => ALL_LANGUAGE_IDS.includes(l))
                        : [...ALL_LANGUAGE_IDS];
                const allowed = rawAllowed.length > 0 ? rawAllowed : [...ALL_LANGUAGE_IDS];
                setCoding({
                    title: cd.title || '',
                    languageMode: cd.languageMode || 'all',
                    allowedLanguages: allowed,
                    defaultLanguage: allowed.includes(cd.defaultLanguage) ? cd.defaultLanguage : allowed[0],
                    inputFormat: cd.inputFormat || '',
                    outputFormat: cd.outputFormat || '',
                    constraints: cd.constraints || '',
                    example: cd.example || '',
                    explanation: cd.explanation || '',
                    starterCodes: { ...DEFAULT_STARTER_CODES, ...(cd.starterCodes || {}) },
                    solutionCodes: {
                        python: '',
                        javascript: '',
                        ...(cd.solutionCodes || {})
                    },
                    testCases:
                        Array.isArray(cd.testCases) && cd.testCases.length > 0
                            ? cd.testCases
                            : [
                                  { input: '', expectedOutput: '', isHidden: false, explanation: '' },
                                  { input: '', expectedOutput: '', isHidden: true, explanation: '' }
                              ]
                });
                setActiveCodeLang(cd.defaultLanguage || allowed[0] || 'python');
            }
        } else {
            setCollegeId(defaultCollegeId || (colleges[0]?._id || ''));
            setCourseId(defaultCourseId || (courses[0]?._id || ''));
            setModuleNumber(defaultModuleNumber || 1);
            setType('single_correct');
            setDifficulty('medium');
            setPoints(1);
            setTopic('');
            setText('');
            setExplanation('');
            setOptions(['', '', '', '']);
            setCorrectAnswer('');
            setCorrectAnswers([]);
            setCoding(createDefaultCodingDetails());
            setActiveCodeLang('python');
            setCodeTab('starter');
        }
    }, [isOpen, editingQuestion, defaultCollegeId, defaultCourseId, defaultModuleNumber, colleges, courses]);

    // Keep Course dropdown synced with the selected Target College
    useEffect(() => {
        if (!isOpen || !token) return;
        let cancelled = false;
        const url = collegeId ? `${API}/admin/colleges/${collegeId}/courses` : `${API}/admin/courses`;
        axios
            .get(url, { headers: { Authorization: `Bearer ${token}` } })
            .then((res) => {
                if (cancelled) return;
                const list = res.data?.data || [];
                setLocalCourses(list);
                setCourseId((prev) => (prev && list.some((c) => c._id === prev) ? prev : list[0]?._id || ''));
            })
            .catch(() => {
                if (!cancelled) setLocalCourses(courses);
            });
        return () => {
            cancelled = true;
        };
    }, [isOpen, collegeId, token]);

    // Automatically fetch number of modules when courseId changes
    useEffect(() => {
        if (!isOpen || !courseId || !token) {
            setModules([]);
            return;
        }
        let cancelled = false;
        const loadModules = async () => {
            setModulesLoading(true);
            try {
                const params = collegeId ? `?collegeId=${collegeId}` : '';
                const res = await axios.get(`${API}/question-bank/course-modules/${courseId}${params}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (!cancelled && res.data?.success) {
                    const list = res.data.data?.modules || [];
                    setModules(list);
                    setModuleNumber((prev) => (prev >= 1 && prev <= list.length ? prev : 1));
                }
            } catch {
                if (!cancelled) setModules([]);
            } finally {
                if (!cancelled) setModulesLoading(false);
            }
        };
        loadModules();
        return () => {
            cancelled = true;
        };
    }, [isOpen, courseId, collegeId, token]);

    if (!isOpen) return null;

    const handleTypeSwitch = (nextType) => {
        setType(nextType);
        if (nextType === 'coding' && points < 5) setPoints(10);
        if (nextType !== 'coding' && points === 10 && !editingQuestion) setPoints(1);
        if (nextType === 'true_false') setCorrectAnswer('True');
    };

    const toggleAllowedLang = (langId) => {
        const curr = coding.allowedLanguages || [];
        let next = curr.includes(langId) ? curr.filter((l) => l !== langId) : [...curr, langId];
        if (next.length === 0) next = [langId];
        const nextDefault = next.includes(coding.defaultLanguage) ? coding.defaultLanguage : next[0];
        setCoding({ ...coding, languageMode: 'specific', allowedLanguages: next, defaultLanguage: nextDefault });
        if (!next.includes(activeCodeLang)) setActiveCodeLang(next[0]);
    };

    const addTestCase = (isHidden) => {
        setCoding((prev) => ({
            ...prev,
            testCases: [...(prev.testCases || []), { input: '', expectedOutput: '', isHidden, explanation: '' }]
        }));
    };

    const updateTestCase = (idx, field, val) => {
        setCoding((prev) => ({
            ...prev,
            testCases: prev.testCases.map((tc, i) => (i === idx ? { ...tc, [field]: val } : tc))
        }));
    };

    const removeTestCase = (idx) => {
        setCoding((prev) => ({
            ...prev,
            testCases: prev.testCases.filter((_, i) => i !== idx)
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!collegeId && !isCollegeAdmin) {
            setError('Please select a target college.');
            return;
        }
        if (!courseId) {
            setError('Please select a course.');
            return;
        }

        if (type === 'coding') {
            if (!coding.title.trim()) {
                setError('Programming question title is required.');
                return;
            }
            if (!text.trim()) {
                setError('Problem description is required.');
                return;
            }
            const validCases = (coding.testCases || []).filter(
                (tc) => tc.input.trim() !== '' || tc.expectedOutput.trim() !== ''
            );
            if (validCases.length === 0) {
                setError('Please add at least one Public or Private test case.');
                return;
            }
        } else {
            if (!text.trim()) {
                setError('Question text is required.');
                return;
            }
            const filledOpts = options.map((o) => o.trim()).filter(Boolean);
            if (type === 'single_correct') {
                if (filledOpts.length < 2) {
                    setError('Please enter at least 2 options.');
                    return;
                }
                if (!correctAnswer || !filledOpts.includes(correctAnswer.trim())) {
                    setError('Please mark one option as the correct answer.');
                    return;
                }
            }
            if (type === 'multiple_correct') {
                if (filledOpts.length < 2) {
                    setError('Please enter at least 2 options.');
                    return;
                }
                const validSelected = correctAnswers.filter((a) => filledOpts.includes(a.trim()));
                if (validSelected.length === 0) {
                    setError('Please select at least one correct option.');
                    return;
                }
            }
            if ((type === 'fill_blank' || type === 'numeric') && !String(correctAnswer).trim()) {
                setError('Please enter the correct answer.');
                return;
            }
        }

        setSaving(true);
        try {
            const selectedMod = modules.find((m) => m.moduleNumber === Number(moduleNumber));
            const payload = {
                collegeId,
                courseId,
                bankName: bankName.trim() || 'Default Question Bank',
                moduleNumber: Number(moduleNumber) || 1,
                moduleName: selectedMod?.label || `Module ${Number(moduleNumber) || 1}`,
                topic: topic.trim(),
                difficulty,
                points: Number(points) || 1,
                type,
                text: text.trim(),
                explanation: type === 'coding' ? coding.explanation : explanation.trim(),
                options: type === 'single_correct' || type === 'multiple_correct' ? options.map((o) => o.trim()).filter(Boolean) : [],
                correctAnswer: type === 'single_correct' || type === 'true_false' || type === 'fill_blank' || type === 'numeric' ? String(correctAnswer).trim() : '',
                correctAnswers: type === 'multiple_correct' ? correctAnswers.map((a) => a.trim()).filter(Boolean) : [],
                codingDetails: type === 'coding' ? coding : undefined
            };

            if (editingQuestion?._id) {
                await axios.put(`${API}/question-bank/${editingQuestion._id}`, payload, {
                    headers: { Authorization: `Bearer ${token}` }
                });
            } else {
                await axios.post(`${API}/question-bank`, payload, {
                    headers: { Authorization: `Bearer ${token}` }
                });
            }

            onSaved(editingQuestion ? 'Question updated successfully.' : 'Question added to Question Bank.');
            onClose();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to save question.');
        } finally {
            setSaving(false);
        }
    };

    const publicCases = (coding.testCases || [])
        .map((tc, idx) => ({ ...tc, _idx: idx }))
        .filter((tc) => !tc.isHidden);
    const privateCases = (coding.testCases || [])
        .map((tc, idx) => ({ ...tc, _idx: idx }))
        .filter((tc) => tc.isHidden);

    const activeLanguages =
        coding.languageMode === 'all' ? ALL_LANGUAGE_IDS : coding.allowedLanguages || ['python'];

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/60 backdrop-blur-xs"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <form
                onSubmit={handleSubmit}
                className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden"
            >
                {/* Header */}
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
                    <div>
                        <h3 className="text-base font-bold text-slate-900">
                            {editingQuestion ? 'Edit Question' : 'Add Question to Question Bank'}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Select Course to auto-fetch Modules, pick category (SCA, MCA, FIB, Numeric, or Programming), and save.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-5">
                    {error && (
                        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                            {error}
                        </div>
                    )}

                    {/* Row 1: College (if global admin) + Course + Auto-Fetched Module */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {!isCollegeAdmin && (
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                    Target College *
                                </label>
                                <select
                                    value={collegeId}
                                    onChange={(e) => setCollegeId(e.target.value)}
                                    className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#5899B5] outline-none"
                                >
                                    <option value="">Select College...</option>
                                    {colleges.map((c) => (
                                        <option key={c._id} value={c._id}>
                                            {c.name} ({c.code})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                Question Bank Name *
                            </label>
                            <input
                                type="text"
                                value={bankName}
                                onChange={(e) => setBankName(e.target.value)}
                                placeholder="e.g. 2026 Mid-Sem Bank, Version 1..."
                                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#5899B5] outline-none"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                Course *
                            </label>
                            <select
                                value={courseId}
                                onChange={(e) => setCourseId(e.target.value)}
                                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#5899B5] outline-none"
                            >
                                <option value="">Select Course...</option>
                                {localCourses.map((c) => (
                                    <option key={c._id} value={c._id}>
                                        {c.name} ({c.code})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label className="text-xs font-semibold text-slate-600">Module *</label>
                                {courseId && (
                                    <span className="text-[10.5px] font-semibold text-[#3D7690] inline-flex items-center gap-1">
                                        {modulesLoading ? (
                                            <Loader2 size={11} className="animate-spin" />
                                        ) : (
                                            <Layers size={11} />
                                        )}
                                        {modulesLoading ? 'Fetching...' : `${modules.length} Modules`}
                                    </span>
                                )}
                            </div>
                            <select
                                value={moduleNumber}
                                onChange={(e) => setModuleNumber(Number(e.target.value))}
                                disabled={!courseId || modulesLoading}
                                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#5899B5] outline-none disabled:opacity-60"
                            >
                                {modules.length === 0 ? (
                                    <option value={1}>Select a course first...</option>
                                ) : (
                                    modules.map((m) => (
                                        <option key={m.moduleNumber} value={m.moduleNumber}>
                                            {m.label} ({m.questionCount} Qs)
                                        </option>
                                    ))
                                )}
                            </select>
                        </div>
                    </div>

                    {/* Row 2: Question Category Tabs */}
                    <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-2">
                            Question Category *
                        </label>
                        <div className="flex flex-wrap gap-2">
                            {CATEGORIES.map((cat) => {
                                const active = type === cat.id;
                                return (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        onClick={() => handleTypeSwitch(cat.id)}
                                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                                            active
                                                ? 'bg-[#5899B5] text-white border-[#5899B5] shadow-xs'
                                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                        }`}
                                    >
                                        {cat.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Row 3: Difficulty, Marks, Topic */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Difficulty</label>
                            <select
                                value={difficulty}
                                onChange={(e) => setDifficulty(e.target.value)}
                                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#5899B5] outline-none"
                            >
                                <option value="easy">Easy</option>
                                <option value="medium">Medium</option>
                                <option value="hard">Hard</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Marks / Points</label>
                            <input
                                type="number"
                                min={1}
                                max={100}
                                value={points}
                                onChange={(e) => setPoints(Number(e.target.value))}
                                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#5899B5] outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Topic (Optional)</label>
                            <input
                                type="text"
                                value={topic}
                                onChange={(e) => setTopic(e.target.value)}
                                placeholder="e.g. Arrays, Trees, Normalization"
                                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:border-[#5899B5] outline-none"
                            />
                        </div>
                    </div>

                    {/* ══════════ PROGRAMMING QUESTION STUDIO ══════════ */}
                    {type === 'coding' ? (
                        <div className="space-y-5 pt-2 border-t border-slate-200">
                            <div className="grid grid-cols-1 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                        Problem Title *
                                    </label>
                                    <input
                                        type="text"
                                        value={coding.title}
                                        onChange={(e) => setCoding({ ...coding, title: e.target.value })}
                                        placeholder="e.g. Subarray Sum Equals Target"
                                        className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:bg-white focus:border-[#5899B5] outline-none"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                        Description *
                                    </label>
                                    <textarea
                                        rows={3}
                                        value={text}
                                        onChange={(e) => setText(e.target.value)}
                                        placeholder="Describe the programming problem clearly..."
                                        className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:border-[#5899B5] outline-none"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                            Input Format
                                        </label>
                                        <textarea
                                            rows={2}
                                            value={coding.inputFormat}
                                            onChange={(e) => setCoding({ ...coding, inputFormat: e.target.value })}
                                            placeholder="First line contains integer N..."
                                            className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:border-[#5899B5] outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                            Output Format
                                        </label>
                                        <textarea
                                            rows={2}
                                            value={coding.outputFormat}
                                            onChange={(e) => setCoding({ ...coding, outputFormat: e.target.value })}
                                            placeholder="Print a single integer representing..."
                                            className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:border-[#5899B5] outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                            Constraints
                                        </label>
                                        <textarea
                                            rows={2}
                                            value={coding.constraints}
                                            onChange={(e) => setCoding({ ...coding, constraints: e.target.value })}
                                            placeholder="1 <= N <= 10^5"
                                            className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:bg-white focus:border-[#5899B5] outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                            Example (Sample Input / Output)
                                        </label>
                                        <textarea
                                            rows={2}
                                            value={coding.example}
                                            onChange={(e) => setCoding({ ...coding, example: e.target.value })}
                                            placeholder={'Input: 5 7\nOutput: 12'}
                                            className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:bg-white focus:border-[#5899B5] outline-none"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                        Explanation
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={coding.explanation}
                                        onChange={(e) => setCoding({ ...coding, explanation: e.target.value })}
                                        placeholder="Explain the example output or logic..."
                                        className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:border-[#5899B5] outline-none"
                                    />
                                </div>
                            </div>

                            {/* Languages to be used */}
                            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                        <Code2 size={14} className="text-[#3D7690]" />
                                        Languages to be Used
                                    </span>
                                    <div className="inline-flex bg-white p-1 rounded-lg border border-slate-200 text-xs">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setCoding({
                                                    ...coding,
                                                    languageMode: 'all',
                                                    allowedLanguages: [...ALL_LANGUAGE_IDS]
                                                })
                                            }
                                            className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                                                coding.languageMode === 'all'
                                                    ? 'bg-[#5899B5] text-white'
                                                    : 'text-slate-600'
                                            }`}
                                        >
                                            All Languages
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setCoding({ ...coding, languageMode: 'specific' })}
                                            className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                                                coding.languageMode === 'specific'
                                                    ? 'bg-[#5899B5] text-white'
                                                    : 'text-slate-600'
                                            }`}
                                        >
                                            Specific Languages
                                        </button>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    {CODING_LANGUAGES.map((lang) => {
                                        const selected = activeLanguages.includes(lang.id);
                                        return (
                                            <button
                                                key={lang.id}
                                                type="button"
                                                onClick={() => toggleAllowedLang(lang.id)}
                                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                                                    selected
                                                        ? 'bg-[#5899B5]/10 border-[#5899B5] text-[#2F637A]'
                                                        : 'bg-white border-slate-200 text-slate-400'
                                                }`}
                                            >
                                                {lang.label}
                                            </button>
                                        );
                                    })}
                                    <div className="ml-auto flex items-center gap-2">
                                        <span className="text-[11px] font-semibold text-slate-500">Default:</span>
                                        <select
                                            value={coding.defaultLanguage}
                                            onChange={(e) => {
                                                setCoding({ ...coding, defaultLanguage: e.target.value });
                                                setActiveCodeLang(e.target.value);
                                            }}
                                            className="h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800"
                                        >
                                            {activeLanguages.map((id) => (
                                                <option key={id} value={id}>
                                                    {CODING_LANGUAGES.find((l) => l.id === id)?.label || id}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {/* Test Cases: Public & Private */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                {/* Public Test Cases */}
                                <div className="rounded-xl border border-emerald-200 bg-emerald-50/30 p-4 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                                            <Eye size={14} /> Public Test Cases ({publicCases.length})
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => addTestCase(false)}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer"
                                        >
                                            <Plus size={12} /> Add Public
                                        </button>
                                    </div>
                                    <div className="space-y-2.5">
                                        {publicCases.map((tc, i) => (
                                            <div key={tc._idx} className="bg-white rounded-lg border border-emerald-200/80 p-3 space-y-2">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[10.5px] font-bold text-emerald-700">
                                                        Public Case #{i + 1}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeTestCase(tc._idx)}
                                                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                                    >
                                                        <Trash2 size={13} />
                                                    </button>
                                                </div>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <textarea
                                                        rows={2}
                                                        value={tc.input}
                                                        onChange={(e) => updateTestCase(tc._idx, 'input', e.target.value)}
                                                        placeholder="Input"
                                                        className="p-2 rounded bg-slate-50 border border-slate-200 text-xs font-mono"
                                                    />
                                                    <textarea
                                                        rows={2}
                                                        value={tc.expectedOutput}
                                                        onChange={(e) => updateTestCase(tc._idx, 'expectedOutput', e.target.value)}
                                                        placeholder="Expected Output"
                                                        className="p-2 rounded bg-slate-50 border border-slate-200 text-xs font-mono"
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Private Test Cases */}
                                <div className="rounded-xl border border-slate-300 bg-slate-50 p-4 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                            <Lock size={14} /> Private (Hidden) Test Cases ({privateCases.length})
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => addTestCase(true)}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5899B5] hover:bg-[#3D7690] text-white text-[11px] font-semibold cursor-pointer"
                                        >
                                            <Plus size={12} /> Add Private
                                        </button>
                                    </div>
                                    <div className="space-y-2.5">
                                        {privateCases.map((tc, i) => (
                                            <div key={tc._idx} className="bg-white rounded-lg border border-slate-200 p-3 space-y-2">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[10.5px] font-bold text-slate-600">
                                                        Private Case #{i + 1}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeTestCase(tc._idx)}
                                                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                                    >
                                                        <Trash2 size={13} />
                                                    </button>
                                                </div>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <textarea
                                                        rows={2}
                                                        value={tc.input}
                                                        onChange={(e) => updateTestCase(tc._idx, 'input', e.target.value)}
                                                        placeholder="Hidden Input"
                                                        className="p-2 rounded bg-slate-50 border border-slate-200 text-xs font-mono"
                                                    />
                                                    <textarea
                                                        rows={2}
                                                        value={tc.expectedOutput}
                                                        onChange={(e) => updateTestCase(tc._idx, 'expectedOutput', e.target.value)}
                                                        placeholder="Expected Output"
                                                        className="p-2 rounded bg-slate-50 border border-slate-200 text-xs font-mono"
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Sample Code & Reference Solution Editor (Clean Light Theme) */}
                            <div className="rounded-xl overflow-hidden border border-slate-200 bg-white">
                                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {activeLanguages.map((langId) => (
                                            <button
                                                key={langId}
                                                type="button"
                                                onClick={() => setActiveCodeLang(langId)}
                                                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                                                    activeCodeLang === langId
                                                        ? 'bg-[#5899B5] text-white'
                                                        : 'text-slate-600 hover:bg-slate-200/60'
                                                }`}
                                            >
                                                {CODING_LANGUAGES.find((l) => l.id === langId)?.short || langId}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="inline-flex bg-white p-0.5 rounded-lg border border-slate-200 text-[11px]">
                                        <button
                                            type="button"
                                            onClick={() => setCodeTab('starter')}
                                            className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                                                codeTab === 'starter' ? 'bg-[#5899B5] text-white' : 'text-slate-600'
                                            }`}
                                        >
                                            Sample Code
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setCodeTab('solution')}
                                            className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                                                codeTab === 'solution' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                                            }`}
                                        >
                                            Correct Code (Optional)
                                        </button>
                                    </div>
                                </div>
                                <textarea
                                    rows={7}
                                    value={
                                        codeTab === 'starter'
                                            ? coding.starterCodes?.[activeCodeLang] || ''
                                            : coding.solutionCodes?.[activeCodeLang] || ''
                                    }
                                    onChange={(e) => {
                                        const field = codeTab === 'starter' ? 'starterCodes' : 'solutionCodes';
                                        setCoding((prev) => ({
                                            ...prev,
                                            [field]: { ...(prev[field] || {}), [activeCodeLang]: e.target.value }
                                        }));
                                    }}
                                    placeholder={
                                        codeTab === 'starter'
                                            ? `Write starter sample code for ${activeCodeLang}...`
                                            : `Write reference correct solution for ${activeCodeLang}...`
                                    }
                                    className="w-full p-4 bg-slate-50/70 text-slate-800 font-mono text-xs leading-6 outline-none resize-y focus:bg-white"
                                />
                            </div>
                        </div>
                    ) : (
                        /* ══════════ OBJECTIVE QUESTION FORM (SCA, MCA, FIB, NUMERIC, TRUE_FALSE) ══════════ */
                        <div className="space-y-4 pt-2 border-t border-slate-200">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                    Question Text *
                                </label>
                                <textarea
                                    rows={3}
                                    value={text}
                                    onChange={(e) => setText(e.target.value)}
                                    placeholder="Enter your question prompt..."
                                    className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:bg-white focus:border-[#5899B5] outline-none"
                                />
                            </div>

                            {(type === 'single_correct' || type === 'multiple_correct') && (
                                <div className="space-y-2.5">
                                    <div className="flex items-center justify-between">
                                        <label className="text-xs font-semibold text-slate-700">
                                            Options ({type === 'single_correct' ? 'Select 1 correct' : 'Select all correct'})
                                        </label>
                                        {options.length < 6 && (
                                            <button
                                                type="button"
                                                onClick={() => setOptions([...options, ''])}
                                                className="text-xs font-semibold text-[#3D7690] hover:underline cursor-pointer"
                                            >
                                                + Add Option
                                            </button>
                                        )}
                                    </div>

                                    {options.map((opt, idx) => {
                                        const isChecked =
                                            type === 'single_correct'
                                                ? Boolean(opt.trim()) && correctAnswer === opt
                                                : Boolean(opt.trim()) && correctAnswers.includes(opt);
                                        return (
                                            <div key={idx} className="flex items-center gap-2.5">
                                                <button
                                                    type="button"
                                                    disabled={!opt.trim()}
                                                    onClick={() => {
                                                        if (type === 'single_correct') {
                                                            setCorrectAnswer(opt);
                                                        } else {
                                                            setCorrectAnswers((prev) =>
                                                                prev.includes(opt)
                                                                    ? prev.filter((a) => a !== opt)
                                                                    : [...prev, opt]
                                                            );
                                                        }
                                                    }}
                                                    className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer transition ${
                                                        isChecked
                                                            ? 'bg-emerald-600 border-emerald-600 text-white'
                                                            : 'bg-slate-50 border-slate-300 text-slate-400 hover:border-emerald-500'
                                                    }`}
                                                    title="Mark as correct"
                                                >
                                                    <CheckCircle2 size={15} />
                                                </button>
                                                <input
                                                    type="text"
                                                    value={opt}
                                                    onChange={(e) => {
                                                        const prevVal = options[idx];
                                                        const nextVal = e.target.value;
                                                        const nextOpts = [...options];
                                                        nextOpts[idx] = nextVal;
                                                        setOptions(nextOpts);
                                                        if (type === 'single_correct' && correctAnswer === prevVal) {
                                                            setCorrectAnswer(nextVal);
                                                        }
                                                        if (type === 'multiple_correct' && correctAnswers.includes(prevVal)) {
                                                            setCorrectAnswers(
                                                                correctAnswers.map((a) => (a === prevVal ? nextVal : a))
                                                            );
                                                        }
                                                    }}
                                                    placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                                                    className="flex-1 h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:border-[#5899B5] outline-none"
                                                />
                                                {options.length > 2 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setOptions(options.filter((_, i) => i !== idx))}
                                                        className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {type === 'true_false' && (
                                <div className="flex items-center gap-3">
                                    {['True', 'False'].map((val) => (
                                        <button
                                            key={val}
                                            type="button"
                                            onClick={() => setCorrectAnswer(val)}
                                            className={`flex-1 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                                                correctAnswer === val
                                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                                    : 'bg-slate-50 text-slate-700 border-slate-200'
                                            }`}
                                        >
                                            {val}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {(type === 'fill_blank' || type === 'numeric') && (
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                        {type === 'numeric' ? 'Exact Numeric Answer *' : 'Correct Fill-in-the-Blank Answer *'}
                                    </label>
                                    <input
                                        type={type === 'numeric' ? 'number' : 'text'}
                                        step="any"
                                        value={correctAnswer}
                                        onChange={(e) => setCorrectAnswer(e.target.value)}
                                        placeholder={type === 'numeric' ? 'e.g. 42 or 3.14' : 'e.g. LIFO'}
                                        className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono text-slate-900 focus:bg-white focus:border-[#5899B5] outline-none"
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                    Explanation (Optional)
                                </label>
                                <textarea
                                    rows={2}
                                    value={explanation}
                                    onChange={(e) => setExplanation(e.target.value)}
                                    placeholder="Short explanation shown during answer review..."
                                    className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:border-[#5899B5] outline-none"
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                        {saving && <Loader2 size={14} className="animate-spin" />}
                        {editingQuestion ? 'Save Changes' : 'Add to Question Bank'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default QuestionBankFormModal;
