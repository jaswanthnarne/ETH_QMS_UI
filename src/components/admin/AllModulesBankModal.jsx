import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
    X,
    Layers,
    Code2,
    Download,
    Upload,
    Plus,
    Trash2,
    Loader2,
    CheckCircle2,
    AlertTriangle,
    FileSpreadsheet,
    Eye,
    Lock,
    Check
} from 'lucide-react';
import {
    CODING_LANGUAGES,
    ALL_LANGUAGE_IDS,
    createDefaultCodingDetails
} from '../../utils/codingLanguages';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const OBJECTIVE_TYPES = [
    { id: 'single_correct', label: 'SCA / MCQ' },
    { id: 'multiple_correct', label: 'MCA' },
    { id: 'fill_blank', label: 'FIB' },
    { id: 'numeric', label: 'Numeric' },
    { id: 'true_false', label: 'True / False' }
];

const AllModulesBankModal = ({
    isOpen,
    onClose,
    onSaved,
    token,
    colleges = [],
    courses = [],
    defaultCollegeId = '',
    defaultCourseId = '',
    defaultBankName = '',
    isCollegeAdmin = false
}) => {
    const [mode, setMode] = useState('excel'); // 'excel' | 'manual'
    const [moduleScope, setModuleScope] = useState('single'); // 'single' | 'multiple'
    const [selectedModules, setSelectedModules] = useState([1]);
    const [includeProgramming, setIncludeProgramming] = useState(false);

    const [collegeId, setCollegeId] = useState(defaultCollegeId || '');
    const [courseId, setCourseId] = useState(defaultCourseId || '');
    const [bankName, setBankName] = useState(defaultBankName || '');
    const [existingBanks, setExistingBanks] = useState([]);
    const [localCourses, setLocalCourses] = useState(courses);
    const [coursesLoading, setCoursesLoading] = useState(false);
    const [modules, setModules] = useState([]);
    const [modulesLoading, setModulesLoading] = useState(false);

    // Excel state
    const [file, setFile] = useState(null);
    const [downloading, setDownloading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');

    // Manual builder state
    const [activeManualModule, setActiveManualModule] = useState(1);
    const [drafts, setDrafts] = useState([]);
    const [savingBulk, setSavingBulk] = useState(false);

    const [draftType, setDraftType] = useState('single_correct');
    const [draftText, setDraftText] = useState('');
    const [draftOptions, setDraftOptions] = useState(['', '', '', '']);
    const [draftCorrect, setDraftCorrect] = useState('');
    const [draftCorrectMulti, setDraftCorrectMulti] = useState([]);
    const [draftPoints, setDraftPoints] = useState(1);
    const [draftDifficulty, setDraftDifficulty] = useState('medium');
    const [draftTopic, setDraftTopic] = useState('');
    const [draftExplanation, setDraftExplanation] = useState('');
    const [draftCoding, setDraftCoding] = useState(() => createDefaultCodingDetails());
    const [activeLang, setActiveLang] = useState('python');

    useEffect(() => {
        if (!isOpen) return;
        setCollegeId(defaultCollegeId || colleges[0]?._id || '');
        setCourseId(defaultCourseId || courses[0]?._id || '');
        setBankName(defaultBankName || '');
        setModuleScope('single');
        setSelectedModules([1]);
        setActiveManualModule(1);
        setIncludeProgramming(false);
        setMode('excel');
        setFile(null);
        setResult(null);
        setError('');
        setDrafts([]);
        setDraftType('single_correct');
    }, [isOpen, defaultCollegeId, defaultCourseId, defaultBankName, colleges, courses]);

    // Dynamically fetch courses for the chosen Target College so the Course dropdown always stays accurate
    useEffect(() => {
        if (!isOpen || !token) return;
        let cancelled = false;
        const url = collegeId
            ? `${API}/admin/colleges/${collegeId}/courses`
            : `${API}/admin/courses`;
        setCoursesLoading(true);
        axios
            .get(url, { headers: { Authorization: `Bearer ${token}` } })
            .then((res) => {
                if (cancelled) return;
                const list = res.data?.data || [];
                setLocalCourses(list);
                setCourseId((prev) => {
                    if (prev && list.some((c) => c._id === prev)) return prev;
                    return list[0]?._id || '';
                });
            })
            .catch(() => {
                if (!cancelled) setLocalCourses(courses);
            })
            .finally(() => {
                if (!cancelled) setCoursesLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [isOpen, collegeId, token]);

    // Auto-fetch all modules for the selected course
    useEffect(() => {
        if (!isOpen || !courseId || !token) {
            setModules([]);
            return;
        }
        let cancelled = false;
        setModulesLoading(true);
        axios
            .get(`${API}/question-bank/course-modules/${courseId}${collegeId ? `?collegeId=${collegeId}` : ''}`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then((res) => {
                if (!cancelled && res.data?.success) {
                    const list = res.data.data?.modules || [];
                    setModules(list);
                    setExistingBanks(res.data.data?.availableBanks || []);
                    if (list.length > 0) {
                        const first = list[0].moduleNumber;
                        setSelectedModules((prev) => {
                            const valid = prev.filter((n) => list.some((m) => m.moduleNumber === n));
                            if (valid.length > 0) return moduleScope === 'single' ? [valid[0]] : valid;
                            return [first];
                        });
                        setActiveManualModule(first);
                    }
                }
            })
            .catch(() => {
                if (!cancelled) setModules([]);
            })
            .finally(() => {
                if (!cancelled) setModulesLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [isOpen, courseId, collegeId, token]);

    if (!isOpen) return null;

    const handleScopeChange = (nextScope) => {
        setModuleScope(nextScope);
        if (nextScope === 'single') {
            const first = selectedModules[0] || modules[0]?.moduleNumber || 1;
            setSelectedModules([first]);
            setActiveManualModule(first);
        } else {
            const allNums = modules.map((m) => m.moduleNumber);
            const next = selectedModules.length > 1 ? selectedModules : allNums.length > 0 ? allNums : [1];
            setSelectedModules(next);
            if (!next.includes(activeManualModule)) setActiveManualModule(next[0] || 1);
        }
    };

    const handleModuleClick = (modNum) => {
        if (moduleScope === 'single') {
            // Allow deselecting the active module by clicking it again
            if (selectedModules.length === 1 && selectedModules[0] === modNum) {
                setSelectedModules([]);
                return;
            }
            setSelectedModules([modNum]);
            setActiveManualModule(modNum);
            return;
        }
        setSelectedModules((prev) => {
            const next = prev.includes(modNum)
                ? prev.filter((n) => n !== modNum)
                : [...prev, modNum].sort((a, b) => a - b);
            if (next.length > 0 && !next.includes(activeManualModule)) {
                setActiveManualModule(next[0]);
            }
            return next;
        });
    };

    const handleSelectAllModules = () => {
        const allNums = modules.map((m) => m.moduleNumber);
        if (allNums.length === 0) return;
        setModuleScope('multiple');
        setSelectedModules(allNums);
        if (!allNums.includes(activeManualModule)) setActiveManualModule(allNums[0]);
    };

    const handleClearModules = () => {
        setSelectedModules([]);
    };

    const handleToggleProgramming = () => {
        setIncludeProgramming((prev) => {
            const next = !prev;
            if (!next && draftType === 'coding') {
                setDraftType('single_correct');
                setDraftPoints(1);
            }
            return next;
        });
    };

    const handleDownloadTemplate = async () => {
        if (!courseId) {
            setError('Please select a course first.');
            return;
        }
        if (selectedModules.length === 0) {
            setError('Please select at least 1 module before downloading the template.');
            return;
        }
        setError('');
        setDownloading(true);
        try {
            const params = new URLSearchParams();
            params.set('courseId', courseId);
            params.set('includeProgramming', includeProgramming ? 'true' : 'false');
            if (selectedModules.length > 0) {
                params.set('modules', selectedModules.join(','));
            }
            const res = await axios.get(`${API}/question-bank/template/unified?${params.toString()}`, {
                headers: { Authorization: `Bearer ${token}` },
                responseType: 'blob'
            });
            const selectedCourse = localCourses.find((c) => c._id === courseId);
            const safeCode = String(selectedCourse?.code || 'Course').replace(/[^a-zA-Z0-9_-]/g, '_');
            const modTag =
                selectedModules.length === 1
                    ? `Module${selectedModules[0]}`
                    : selectedModules.length === modules.length
                    ? 'AllModules'
                    : `Modules_${selectedModules.join('-')}`;
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const a = document.createElement('a');
            a.href = url;
            a.download = includeProgramming
                ? `QuestionBank_${safeCode}_${modTag}_WithProgramming.xlsx`
                : `QuestionBank_${safeCode}_${modTag}_Template.xlsx`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        } catch {
            setError('Failed to download Excel template.');
        } finally {
            setDownloading(false);
        }
    };

    const handleExcelUpload = async (e) => {
        e.preventDefault();
        setError('');
        setResult(null);

        if (!collegeId && !isCollegeAdmin) {
            setError('Please select a target college.');
            return;
        }
        if (!courseId) {
            setError('Please select a course.');
            return;
        }
        if (!bankName.trim()) {
            setError('Please enter a Question Bank Name (e.g. 2026 Mid-Sem Bank, Version 1, Placement Set A).');
            return;
        }
        if (selectedModules.length === 0) {
            setError('Please select at least 1 module before uploading.');
            return;
        }
        if (!file) {
            setError('Please select your filled .xlsx Excel file.');
            return;
        }

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('courseId', courseId);
            formData.append('bankName', bankName.trim());
            formData.append('defaultModuleNumber', String(selectedModules[0] || 1));
            if (collegeId) formData.append('collegeId', collegeId);

            const res = await axios.post(`${API}/question-bank/import-excel`, formData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            setResult(res.data);
            setFile(null);
            onSaved?.();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to upload Excel file.');
            if (err.response?.data?.errors) {
                setResult({ insertedCount: 0, errors: err.response.data.errors });
            }
        } finally {
            setUploading(false);
        }
    };

    const handleQueueDraft = () => {
        setError('');
        if (selectedModules.length === 0) {
            setError('Please select at least 1 module first.');
            return;
        }
        const targetMod = selectedModules.includes(activeManualModule)
            ? activeManualModule
            : selectedModules[0] || 1;
        const modObj = modules.find((m) => m.moduleNumber === targetMod);
        const modLabel = modObj?.label || `Module ${targetMod}`;

        if (draftType === 'coding') {
            if (!draftCoding.title.trim() || !draftText.trim()) {
                setError('Please enter both Problem Title and Description.');
                return;
            }
            const validCases = (draftCoding.testCases || []).filter(
                (tc) => tc.input.trim() !== '' || tc.expectedOutput.trim() !== ''
            );
            if (validCases.length === 0) {
                setError('Please add at least one Public or Private test case.');
                return;
            }
            setDrafts((prev) => [
                ...prev,
                {
                    _localId: Date.now() + Math.random(),
                    moduleNumber: targetMod,
                    moduleName: modLabel,
                    type: 'coding',
                    text: draftText.trim(),
                    explanation: draftCoding.explanation,
                    points: Number(draftPoints) || 10,
                    difficulty: draftDifficulty,
                    topic: draftTopic.trim(),
                    codingDetails: { ...draftCoding, testCases: validCases }
                }
            ]);
            setDraftText('');
            setDraftTopic('');
            setDraftCoding(createDefaultCodingDetails());
            return;
        }

        if (!draftText.trim()) {
            setError('Please enter the question text.');
            return;
        }
        const filledOpts = draftOptions.map((o) => o.trim()).filter(Boolean);
        if (draftType === 'single_correct') {
            if (filledOpts.length < 2 || !filledOpts.includes(draftCorrect.trim())) {
                setError('Please enter at least 2 options and mark 1 correct answer.');
                return;
            }
        }
        if (draftType === 'multiple_correct') {
            if (filledOpts.length < 2 || draftCorrectMulti.filter((c) => filledOpts.includes(c.trim())).length === 0) {
                setError('Please enter at least 2 options and mark at least 1 correct answer.');
                return;
            }
        }
        if ((draftType === 'fill_blank' || draftType === 'numeric') && !String(draftCorrect).trim()) {
            setError('Please enter the correct answer.');
            return;
        }

        setDrafts((prev) => [
            ...prev,
            {
                _localId: Date.now() + Math.random(),
                moduleNumber: targetMod,
                moduleName: modLabel,
                type: draftType,
                text: draftText.trim(),
                explanation: draftExplanation.trim(),
                points: Number(draftPoints) || 1,
                difficulty: draftDifficulty,
                topic: draftTopic.trim(),
                options: draftType === 'single_correct' || draftType === 'multiple_correct' ? filledOpts : [],
                correctAnswer:
                    draftType === 'single_correct' || draftType === 'true_false' || draftType === 'fill_blank' || draftType === 'numeric'
                        ? String(draftCorrect || 'True').trim()
                        : '',
                correctAnswers: draftType === 'multiple_correct' ? draftCorrectMulti : []
            }
        ]);

        setDraftText('');
        setDraftOptions(['', '', '', '']);
        setDraftCorrect(draftType === 'true_false' ? 'True' : '');
        setDraftCorrectMulti([]);
        setDraftExplanation('');
        setDraftTopic('');
    };

    const handleSaveAllDrafts = async () => {
        setError('');
        setResult(null);
        if (!collegeId && !isCollegeAdmin) {
            setError('Please select a target college.');
            return;
        }
        if (!courseId) {
            setError('Please select a course.');
            return;
        }
        if (!bankName.trim()) {
            setError('Please enter a Question Bank Name (e.g. 2026 Mid-Sem Bank, Version 1, Placement Set A).');
            return;
        }
        if (selectedModules.length === 0) {
            setError('Please select at least 1 module before uploading.');
            return;
        }
        if (drafts.length === 0) {
            setError('Add at least one question to save.');
            return;
        }

        setSavingBulk(true);
        try {
            const res = await axios.post(
                `${API}/question-bank/bulk-create`,
                { collegeId, courseId, bankName: bankName.trim(), questions: drafts },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setResult(res.data);
            setDrafts([]);
            onSaved?.();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to save questions.');
        } finally {
            setSavingBulk(false);
        }
    };

    const toggleAllowedLang = (langId) => {
        const curr = draftCoding.allowedLanguages || ALL_LANGUAGE_IDS;
        let next = curr.includes(langId) ? curr.filter((l) => l !== langId) : [...curr, langId];
        if (next.length === 0) next = [langId];
        setDraftCoding({
            ...draftCoding,
            languageMode: next.length === ALL_LANGUAGE_IDS.length ? 'all' : 'specific',
            allowedLanguages: next,
            defaultLanguage: next.includes(draftCoding.defaultLanguage) ? draftCoding.defaultLanguage : next[0]
        });
        if (!next.includes(activeLang)) setActiveLang(next[0]);
    };

    const selectedSummaryText =
        selectedModules.length === 0
            ? 'No module selected'
            : selectedModules.length === 1
            ? `Module ${selectedModules[0]}`
            : selectedModules.length === modules.length && modules.length > 0
            ? `All ${modules.length} Modules`
            : `${selectedModules.length} Selected Modules (${selectedModules.map((n) => `M${n}`).join(', ')})`;

    const activeLanguages =
        draftCoding.languageMode === 'all' ? ALL_LANGUAGE_IDS : draftCoding.allowedLanguages || ['python'];

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/45 backdrop-blur-xs"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
                {/* Clean Light Header */}
                <div className="px-7 py-5 bg-white border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
                    <div>
                        <h3 className="text-lg font-bold text-slate-900">Create Question Bank</h3>
                        <p className="text-xs text-slate-500 mt-1">
                            Pick a course, choose Single or Multiple modules, optionally include Programming, then upload via Excel or add manually.
                        </p>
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
                    {/* ── STEP 1: COURSE & MODULE SELECTION ── */}
                    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            {!isCollegeAdmin && (
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-2">
                                        Target College *
                                    </label>
                                    <select
                                        value={collegeId}
                                        onChange={(e) => {
                                            setCollegeId(e.target.value);
                                            setCourseId('');
                                            setModules([]);
                                            setResult(null);
                                            setError('');
                                        }}
                                        className="w-full h-11 px-4 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#5899B5]"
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

                            <div className={isCollegeAdmin ? 'sm:col-span-2' : ''}>
                                <label className="block text-xs font-semibold text-slate-700 mb-2">
                                    1. Select Course *
                                </label>
                                <select
                                    value={courseId}
                                    disabled={coursesLoading}
                                    onChange={(e) => {
                                        setCourseId(e.target.value);
                                        setResult(null);
                                        setError('');
                                    }}
                                    className="w-full h-11 px-4 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#5899B5] disabled:opacity-60"
                                >
                                    <option value="">
                                        {coursesLoading ? 'Loading courses...' : localCourses.length === 0 ? 'No courses in this college' : 'Select Course...'}
                                    </option>
                                    {localCourses.map((c) => (
                                        <option key={c._id} value={c._id}>
                                            {c.name} {c.code ? `(${c.code})` : ''} — {c.modulesCount || 5} Modules
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Question Bank Name / Version (supports multiple banks per course) */}
                        <div className="pt-4 border-t border-slate-100 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <label className="text-xs font-semibold text-slate-700">
                                    Question Bank Name / Version *
                                </label>
                                <span className="text-[11px] text-slate-400">
                                    Create a new version name or click an existing bank below to add to it
                                </span>
                            </div>
                            <input
                                type="text"
                                value={bankName}
                                onChange={(e) => {
                                    setBankName(e.target.value);
                                    setError('');
                                }}
                                placeholder="e.g. 2026 Mid-Sem Bank, Placement Set A, Final Assessment v2..."
                                className="w-full h-11 px-4 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:bg-white focus:border-[#5899B5] outline-none"
                            />
                            {existingBanks.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                    <span className="text-[11px] font-medium text-slate-500 mr-1">
                                        Existing in this course:
                                    </span>
                                    {existingBanks.map((b) => {
                                        const active = bankName.trim() === b.bankName;
                                        return (
                                            <button
                                                key={b.bankName}
                                                type="button"
                                                onClick={() => setBankName(b.bankName)}
                                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition cursor-pointer ${
                                                    active
                                                        ? 'bg-[#5899B5] text-white border-[#3D7690]'
                                                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#5899B5]'
                                                }`}
                                            >
                                                <span>{b.bankName}</span>
                                                <span className={`font-mono text-[10px] ${active ? 'text-white/85' : 'text-slate-400'}`}>
                                                    ({b.totalQuestions})
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Step 2: Single Module vs Multiple Modules (with Deselect support) */}
                        {courseId && (
                            <div className="pt-5 border-t border-slate-100 space-y-3.5">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-slate-700">
                                            2. Select Module(s)
                                        </span>
                                        <span className="text-[11px] font-medium text-slate-500">
                                            {modulesLoading
                                                ? 'Fetching...'
                                                : `(${selectedModules.length} of ${modules.length} selected — click any module to toggle)`}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-3">
                                        <div className="inline-flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
                                            <button
                                                type="button"
                                                onClick={() => handleScopeChange('single')}
                                                className={`px-3 py-1.5 rounded-md font-semibold transition cursor-pointer ${
                                                    moduleScope === 'single'
                                                        ? 'bg-white text-[#3D7690] shadow-2xs'
                                                        : 'text-slate-600 hover:text-slate-900'
                                                }`}
                                            >
                                                Single Module
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleScopeChange('multiple')}
                                                className={`px-3 py-1.5 rounded-md font-semibold transition cursor-pointer ${
                                                    moduleScope === 'multiple'
                                                        ? 'bg-white text-[#3D7690] shadow-2xs'
                                                        : 'text-slate-600 hover:text-slate-900'
                                                }`}
                                            >
                                                Multiple Modules
                                            </button>
                                        </div>

                                        {modules.length > 0 && (
                                            <div className="flex items-center gap-2.5 text-xs">
                                                {moduleScope === 'multiple' && selectedModules.length < modules.length && (
                                                    <button
                                                        type="button"
                                                        onClick={handleSelectAllModules}
                                                        className="font-semibold text-[#3D7690] hover:underline cursor-pointer"
                                                    >
                                                        Select All
                                                    </button>
                                                )}
                                                {selectedModules.length > 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={handleClearModules}
                                                        className="font-semibold text-slate-500 hover:text-rose-600 hover:underline cursor-pointer"
                                                    >
                                                        {moduleScope === 'single' ? 'Deselect' : 'Deselect All'}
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
                                                title={isSelected ? 'Click to deselect module' : 'Click to select module'}
                                                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                                                    isSelected
                                                        ? 'bg-[#5899B5] text-white border-[#5899B5] hover:bg-[#4987A2]'
                                                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#5899B5] hover:text-slate-900'
                                                }`}
                                            >
                                                {isSelected && <Check size={13} />}
                                                <span>{m.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>

                                {selectedModules.length === 0 && (
                                    <p className="text-[11.5px] font-medium text-amber-700">
                                        No module selected. Click any module above to include it in your Question Bank.
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Step 3: Optional Include Programming Toggle Switch (Clean Normal Palette) */}
                        <div className="pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-start gap-3.5">
                                <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 flex items-center justify-center shrink-0">
                                    <Code2 size={17} />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-slate-800">
                                        3. Include Programming Questions (Optional)
                                    </p>
                                    <p className="text-[11.5px] text-slate-500 mt-1">
                                        {includeProgramming
                                            ? 'Enabled — Programming columns are included in the same Excel sheet, and Manual Add unlocks Programming.'
                                            : 'Turn on if this question bank needs Programming questions alongside SCA / MCA / FIB / Numeric.'}
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                role="switch"
                                aria-checked={includeProgramming}
                                onClick={handleToggleProgramming}
                                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                                    includeProgramming ? 'bg-[#5899B5]' : 'bg-slate-300'
                                }`}
                            >
                                <span
                                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                                        includeProgramming ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                                />
                            </button>
                        </div>
                    </div>

                    {/* Alerts */}
                    {error && (
                        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-start gap-2">
                            <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                            <span>{error}</span>
                        </div>
                    )}
                    {result && (
                        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-2">
                            <div className="flex items-center gap-2 font-bold text-emerald-800">
                                <CheckCircle2 size={16} />
                                <span>{result.message}</span>
                            </div>
                            {result.moduleBreakdown && (
                                <div className="flex flex-wrap gap-1.5">
                                    {Object.entries(result.moduleBreakdown).map(([mod, cnt]) => (
                                        <span
                                            key={mod}
                                            className="px-2.5 py-0.5 rounded-md bg-white border border-emerald-200 text-emerald-800 font-semibold"
                                        >
                                            {mod}: +{cnt}
                                        </span>
                                    ))}
                                </div>
                            )}
                            {Array.isArray(result.errors) && result.errors.length > 0 && (
                                <ul className="list-disc pl-5 text-amber-800 space-y-0.5">
                                    {result.errors.map((errMsg, idx) => (
                                        <li key={idx}>{errMsg}</li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}

                    {/* ── STEP 4: METHOD SWITCHER (EXCEL UPLOAD vs MANUAL ADD) ── */}
                    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                        <div className="px-6 pt-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => setMode('excel')}
                                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
                                    mode === 'excel'
                                        ? 'border-[#5899B5] text-[#3D7690]'
                                        : 'border-transparent text-slate-500 hover:text-slate-800'
                                }`}
                            >
                                <FileSpreadsheet size={14} />
                                Excel Template &amp; Upload
                            </button>
                            <button
                                type="button"
                                onClick={() => setMode('manual')}
                                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
                                    mode === 'manual'
                                        ? 'border-[#5899B5] text-[#3D7690]'
                                        : 'border-transparent text-slate-500 hover:text-slate-800'
                                }`}
                            >
                                <Plus size={14} />
                                Manual Add {drafts.length > 0 ? `(${drafts.length} Ready)` : ''}
                            </button>
                        </div>

                        <div className="p-6">
                            {mode === 'excel' ? (
                                <form onSubmit={handleExcelUpload} className="space-y-6">
                                    {/* Download Template Card */}
                                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                            <div className="space-y-1">
                                                <p className="text-xs font-bold text-slate-800">
                                                    Download Template for {selectedSummaryText}
                                                </p>
                                                <p className="text-[11.5px] text-slate-500 leading-relaxed">
                                                    {includeProgramming
                                                        ? 'Single "Questions" sheet with Objective + Programming columns together in the same sheet.'
                                                        : 'Single "Questions" sheet with Objective columns (SCA, MCA, FIB, Numeric, True/False) for your selected module(s).'}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                disabled={downloading || !courseId || selectedModules.length === 0}
                                                onClick={handleDownloadTemplate}
                                                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50 shrink-0"
                                            >
                                                {downloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                                                Download Excel Template
                                            </button>
                                        </div>

                                        {/* Clean Normal Light Column Tags (No dark colors) */}
                                        <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-200/80">
                                            {[
                                                'Module',
                                                'Category',
                                                'Question / Description',
                                                'Options A-D',
                                                'Correct Answer',
                                                'Marks',
                                                'Difficulty',
                                                'Explanation'
                                            ].map((col) => (
                                                <span
                                                    key={col}
                                                    className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-medium text-slate-600"
                                                >
                                                    {col}
                                                </span>
                                            ))}
                                            {includeProgramming &&
                                                [
                                                    'Problem Title',
                                                    'Input Format',
                                                    'Output Format',
                                                    'Constraints',
                                                    'Example',
                                                    'Public Test Cases',
                                                    'Private Test Cases',
                                                    'Languages',
                                                    'Sample Code'
                                                ].map((col) => (
                                                    <span
                                                        key={col}
                                                        className="px-2.5 py-1 rounded-md bg-sky-50 border border-sky-200 text-[11px] font-medium text-[#3D7690]"
                                                    >
                                                        + {col}
                                                    </span>
                                                ))}
                                        </div>
                                    </div>

                                    {/* Upload Filled Excel */}
                                    <div className="space-y-2.5">
                                        <label className="block text-xs font-semibold text-slate-700">
                                            Upload Filled Excel Workbook (.xlsx)
                                        </label>
                                        <label className="flex flex-col items-center justify-center p-7 rounded-xl border-2 border-dashed border-slate-300 hover:border-[#5899B5] bg-slate-50/50 cursor-pointer transition">
                                            <Upload size={22} className="text-[#5899B5] mb-2" />
                                            <span className="text-xs font-semibold text-slate-800">
                                                {file ? file.name : 'Click to choose your .xlsx file'}
                                            </span>
                                            <span className="text-[11px] text-slate-400 mt-1">
                                                Supports both Objective and Programming rows in the same sheet
                                            </span>
                                            <input
                                                type="file"
                                                accept=".xlsx,.xls"
                                                onChange={(e) => setFile(e.target.files?.[0] || null)}
                                                className="hidden"
                                            />
                                        </label>
                                    </div>

                                    <div className="flex justify-end">
                                        <button
                                            type="submit"
                                            disabled={uploading || !file || !courseId || selectedModules.length === 0}
                                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold cursor-pointer disabled:opacity-50 transition"
                                        >
                                            {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                                            {uploading ? 'Uploading...' : 'Upload & Import Questions'}
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                /* ── MANUAL ADD BUILDER ── */
                                <div className="space-y-4">
                                    {/* Target Module + Category Row */}
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex flex-wrap items-center gap-2">
                                            {selectedModules.length > 1 && (
                                                <select
                                                    value={activeManualModule}
                                                    onChange={(e) => setActiveManualModule(Number(e.target.value))}
                                                    className="h-8 px-2.5 rounded-lg bg-sky-50 border border-sky-200 text-xs font-semibold text-[#3D7690]"
                                                >
                                                    {selectedModules.map((num) => (
                                                        <option key={num} value={num}>
                                                            Module {num}
                                                        </option>
                                                    ))}
                                                </select>
                                            )}

                                            {OBJECTIVE_TYPES.map((t) => (
                                                <button
                                                    key={t.id}
                                                    type="button"
                                                    onClick={() => {
                                                        setDraftType(t.id);
                                                        setDraftPoints(1);
                                                        if (t.id === 'true_false') setDraftCorrect('True');
                                                    }}
                                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                                                        draftType === t.id
                                                            ? 'bg-[#5899B5] text-white border-[#5899B5]'
                                                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                                    }`}
                                                >
                                                    {t.label}
                                                </button>
                                            ))}

                                            {includeProgramming && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setDraftType('coding');
                                                        setDraftPoints(10);
                                                    }}
                                                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                                                        draftType === 'coding'
                                                            ? 'bg-[#5899B5] text-white border-[#5899B5]'
                                                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                                    }`}
                                                >
                                                    <Code2 size={12} /> Programming
                                                </button>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <select
                                                value={draftDifficulty}
                                                onChange={(e) => setDraftDifficulty(e.target.value)}
                                                className="h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700"
                                            >
                                                <option value="easy">Easy</option>
                                                <option value="medium">Medium</option>
                                                <option value="hard">Hard</option>
                                            </select>
                                            <input
                                                type="number"
                                                min={1}
                                                max={100}
                                                value={draftPoints}
                                                onChange={(e) => setDraftPoints(Number(e.target.value))}
                                                className="w-16 h-8 px-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono text-slate-800"
                                                title="Marks"
                                            />
                                        </div>
                                    </div>

                                    {draftType === 'coding' ? (
                                        <div className="space-y-3">
                                            <input
                                                type="text"
                                                value={draftCoding.title}
                                                onChange={(e) => setDraftCoding({ ...draftCoding, title: e.target.value })}
                                                placeholder="Problem Title *"
                                                className="w-full h-10 px-3 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold focus:bg-white focus:border-[#5899B5] outline-none"
                                            />
                                            <textarea
                                                rows={2}
                                                value={draftText}
                                                onChange={(e) => setDraftText(e.target.value)}
                                                placeholder="Problem Description *"
                                                className="w-full p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs focus:bg-white focus:border-[#5899B5] outline-none"
                                            />
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <input
                                                    type="text"
                                                    value={draftCoding.inputFormat}
                                                    onChange={(e) => setDraftCoding({ ...draftCoding, inputFormat: e.target.value })}
                                                    placeholder="Input Format"
                                                    className="h-9 px-3 rounded-lg bg-slate-50 border border-slate-200 text-xs focus:bg-white focus:border-[#5899B5] outline-none"
                                                />
                                                <input
                                                    type="text"
                                                    value={draftCoding.outputFormat}
                                                    onChange={(e) => setDraftCoding({ ...draftCoding, outputFormat: e.target.value })}
                                                    placeholder="Output Format"
                                                    className="h-9 px-3 rounded-lg bg-slate-50 border border-slate-200 text-xs focus:bg-white focus:border-[#5899B5] outline-none"
                                                />
                                                <input
                                                    type="text"
                                                    value={draftCoding.constraints}
                                                    onChange={(e) => setDraftCoding({ ...draftCoding, constraints: e.target.value })}
                                                    placeholder="Constraints (e.g. 1 <= N <= 10^5)"
                                                    className="h-9 px-3 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono focus:bg-white focus:border-[#5899B5] outline-none"
                                                />
                                                <input
                                                    type="text"
                                                    value={draftCoding.example}
                                                    onChange={(e) => setDraftCoding({ ...draftCoding, example: e.target.value })}
                                                    placeholder="Example (e.g. Input: 5 7 | Output: 12)"
                                                    className="h-9 px-3 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono focus:bg-white focus:border-[#5899B5] outline-none"
                                                />
                                            </div>
                                            <input
                                                type="text"
                                                value={draftCoding.explanation}
                                                onChange={(e) => setDraftCoding({ ...draftCoding, explanation: e.target.value })}
                                                placeholder="Explanation"
                                                className="w-full h-9 px-3 rounded-lg bg-slate-50 border border-slate-200 text-xs focus:bg-white focus:border-[#5899B5] outline-none"
                                            />

                                            {/* Languages Selector */}
                                            <div className="flex flex-wrap items-center gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200">
                                                <span className="text-[11px] font-semibold text-slate-600 mr-1">Languages:</span>
                                                {CODING_LANGUAGES.map((l) => {
                                                    const picked = activeLanguages.includes(l.id);
                                                    return (
                                                        <button
                                                            key={l.id}
                                                            type="button"
                                                            onClick={() => toggleAllowedLang(l.id)}
                                                            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                                                                picked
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
                                                    const list = (draftCoding.testCases || [])
                                                        .map((tc, idx) => ({ ...tc, _idx: idx }))
                                                        .filter((tc) => tc.isHidden === isHidden);
                                                    return (
                                                        <div key={String(isHidden)} className="bg-slate-50 rounded-lg border border-slate-200 p-3 space-y-2">
                                                            <div className="flex items-center justify-between text-[11px] font-bold">
                                                                <span className="inline-flex items-center gap-1 text-slate-700">
                                                                    {isHidden ? <Lock size={12} /> : <Eye size={12} className="text-emerald-600" />}
                                                                    {isHidden ? 'Private Test Cases' : 'Public Test Cases'}
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setDraftCoding((prev) => ({
                                                                            ...prev,
                                                                            testCases: [
                                                                                ...prev.testCases,
                                                                                { input: '', expectedOutput: '', isHidden, explanation: '' }
                                                                            ]
                                                                        }))
                                                                    }
                                                                    className="text-[#3D7690] hover:underline cursor-pointer"
                                                                >
                                                                    + Add Case
                                                                </button>
                                                            </div>
                                                            {list.map((tc) => (
                                                                <div key={tc._idx} className="grid grid-cols-2 gap-1.5">
                                                                    <input
                                                                        type="text"
                                                                        value={tc.input}
                                                                        onChange={(e) =>
                                                                            setDraftCoding((prev) => ({
                                                                                ...prev,
                                                                                testCases: prev.testCases.map((c, i) =>
                                                                                    i === tc._idx ? { ...c, input: e.target.value } : c
                                                                                )
                                                                            }))
                                                                        }
                                                                        placeholder="Input"
                                                                        className="h-8 px-2 rounded bg-white border border-slate-200 text-[11px] font-mono"
                                                                    />
                                                                    <input
                                                                        type="text"
                                                                        value={tc.expectedOutput}
                                                                        onChange={(e) =>
                                                                            setDraftCoding((prev) => ({
                                                                                ...prev,
                                                                                testCases: prev.testCases.map((c, i) =>
                                                                                    i === tc._idx ? { ...c, expectedOutput: e.target.value } : c
                                                                                )
                                                                            }))
                                                                        }
                                                                        placeholder="Expected Output"
                                                                        className="h-8 px-2 rounded bg-white border border-slate-200 text-[11px] font-mono"
                                                                    />
                                                                </div>
                                                            ))}
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            {/* Sample Code Editor (Clean Light Code Surface) */}
                                            <div className="rounded-lg border border-slate-200 overflow-hidden bg-slate-50">
                                                <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center gap-1.5">
                                                    <span className="text-[11px] font-semibold text-slate-600 mr-1">Sample Code:</span>
                                                    {activeLanguages.map((langId) => (
                                                        <button
                                                            key={langId}
                                                            type="button"
                                                            onClick={() => setActiveLang(langId)}
                                                            className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                                                                activeLang === langId
                                                                    ? 'bg-[#5899B5] text-white'
                                                                    : 'bg-white text-slate-600 border border-slate-200'
                                                            }`}
                                                        >
                                                            {CODING_LANGUAGES.find((l) => l.id === langId)?.short || langId}
                                                        </button>
                                                    ))}
                                                </div>
                                                <textarea
                                                    rows={4}
                                                    value={draftCoding.starterCodes?.[activeLang] || ''}
                                                    onChange={(e) =>
                                                        setDraftCoding((prev) => ({
                                                            ...prev,
                                                            starterCodes: { ...(prev.starterCodes || {}), [activeLang]: e.target.value }
                                                        }))
                                                    }
                                                    className="w-full p-3 bg-white text-slate-800 font-mono text-xs outline-none"
                                                />
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            <textarea
                                                rows={2}
                                                value={draftText}
                                                onChange={(e) => setDraftText(e.target.value)}
                                                placeholder={`Enter ${draftType.replace(/_/g, ' ')} question...`}
                                                className="w-full p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs focus:bg-white focus:border-[#5899B5] outline-none"
                                            />

                                            {(draftType === 'single_correct' || draftType === 'multiple_correct') && (
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                    {draftOptions.map((opt, idx) => {
                                                        const checked =
                                                            draftType === 'single_correct'
                                                                ? Boolean(opt.trim()) && draftCorrect === opt
                                                                : Boolean(opt.trim()) && draftCorrectMulti.includes(opt);
                                                        return (
                                                            <div key={idx} className="flex items-center gap-2">
                                                                <button
                                                                    type="button"
                                                                    disabled={!opt.trim()}
                                                                    onClick={() => {
                                                                        if (draftType === 'single_correct') setDraftCorrect(opt);
                                                                        else {
                                                                            setDraftCorrectMulti((prev) =>
                                                                                prev.includes(opt)
                                                                                    ? prev.filter((x) => x !== opt)
                                                                                    : [...prev, opt]
                                                                            );
                                                                        }
                                                                    }}
                                                                    className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${
                                                                        checked
                                                                            ? 'bg-emerald-600 border-emerald-600 text-white'
                                                                            : 'bg-white border-slate-300 text-slate-400'
                                                                    }`}
                                                                >
                                                                    <CheckCircle2 size={13} />
                                                                </button>
                                                                <input
                                                                    type="text"
                                                                    value={opt}
                                                                    onChange={(e) => {
                                                                        const prevVal = draftOptions[idx];
                                                                        const next = [...draftOptions];
                                                                        next[idx] = e.target.value;
                                                                        setDraftOptions(next);
                                                                        if (draftType === 'single_correct' && draftCorrect === prevVal) {
                                                                            setDraftCorrect(e.target.value);
                                                                        }
                                                                    }}
                                                                    placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                                                                    className="flex-1 h-9 px-3 rounded-lg bg-slate-50 border border-slate-200 text-xs focus:bg-white focus:border-[#5899B5] outline-none"
                                                                />
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}

                                            {draftType === 'true_false' && (
                                                <div className="flex gap-2">
                                                    {['True', 'False'].map((v) => (
                                                        <button
                                                            key={v}
                                                            type="button"
                                                            onClick={() => setDraftCorrect(v)}
                                                            className={`flex-1 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                                                                draftCorrect === v
                                                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                                                    : 'bg-slate-50 text-slate-700 border-slate-200'
                                                            }`}
                                                        >
                                                            {v}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}

                                            {(draftType === 'fill_blank' || draftType === 'numeric') && (
                                                <input
                                                    type={draftType === 'numeric' ? 'number' : 'text'}
                                                    step="any"
                                                    value={draftCorrect}
                                                    onChange={(e) => setDraftCorrect(e.target.value)}
                                                    placeholder={draftType === 'numeric' ? 'Exact Numeric Answer' : 'Exact Fill-in-the-Blank Answer'}
                                                    className="w-full h-9 px-3 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono focus:bg-white focus:border-[#5899B5] outline-none"
                                                />
                                            )}
                                        </div>
                                    )}

                                    <div className="flex justify-end">
                                        <button
                                            type="button"
                                            disabled={selectedModules.length === 0}
                                            onClick={handleQueueDraft}
                                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-[#5899B5] text-[#3D7690] hover:bg-sky-50 text-xs font-semibold cursor-pointer disabled:opacity-50"
                                        >
                                            <Plus size={14} />
                                            {selectedModules.length === 0
                                                ? 'Select a Module First'
                                                : `Add to List (Module ${selectedModules.includes(activeManualModule) ? activeManualModule : selectedModules[0]})`}
                                        </button>
                                    </div>

                                    {/* Queued Drafts */}
                                    {drafts.length > 0 && (
                                        <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
                                            <div className="px-4 py-2 bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-between">
                                                <span>Ready to Save ({drafts.length})</span>
                                                <button
                                                    type="button"
                                                    onClick={() => setDrafts([])}
                                                    className="text-rose-600 hover:underline cursor-pointer"
                                                >
                                                    Clear
                                                </button>
                                            </div>
                                            {drafts.map((d) => (
                                                <div key={d._localId} className="px-4 py-2.5 bg-white flex items-center justify-between gap-3 text-xs">
                                                    <div className="min-w-0 flex items-center gap-2">
                                                        <span className="px-2 py-0.5 rounded bg-sky-50 text-[#3D7690] font-semibold shrink-0">
                                                            {d.moduleName}
                                                        </span>
                                                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold uppercase text-[10px] shrink-0">
                                                            {d.type === 'coding' ? 'Programming' : d.type.replace(/_/g, ' ')}
                                                        </span>
                                                        <span className="truncate text-slate-800">
                                                            {d.type === 'coding' ? d.codingDetails?.title : d.text}
                                                        </span>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => setDrafts((prev) => prev.filter((x) => x._localId !== d._localId))}
                                                        className="text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Clean Light Footer */}
                <div className="px-7 py-4 bg-white border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
                    <span className="text-xs text-slate-500">
                        Scope: <b className="text-slate-700">{selectedSummaryText}</b>
                        {includeProgramming ? ' • Programming Enabled' : ''}
                    </span>
                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
                        >
                            Close
                        </button>
                        {mode === 'manual' && (
                            <button
                                type="button"
                                disabled={savingBulk || drafts.length === 0}
                                onClick={handleSaveAllDrafts}
                                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                                {savingBulk && <Loader2 size={14} className="animate-spin" />}
                                Save {drafts.length} Question(s)
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AllModulesBankModal;
