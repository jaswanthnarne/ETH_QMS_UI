import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Code2,
    Plus,
    Trash2,
    Copy,
    Download,
    Upload,
    FileSpreadsheet,
    Eye,
    EyeOff,
    Play,
    RotateCcw,
    CheckCircle2,
    XCircle,
    Loader2,
    Globe,
    SlidersHorizontal,
    BookOpen,
    Database,
    X,
    AlertCircle,
    ArrowLeft
} from 'lucide-react';
import {
    CODING_LANGUAGES,
    ALL_LANGUAGE_IDS,
    DEFAULT_STARTER_CODES,
    CODING_PROBLEM_PRESETS,
    createDefaultCodingDetails
} from '../../utils/codingLanguages';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const SMOOTH_EASE = [0.22, 1, 0.36, 1];

const CodingSectionStudio = ({
    codingQuestions,
    defaultCodingPolicy,
    setDefaultCodingPolicy,
    onAddCodingQuestion,
    onUpdateCodingQuestion,
    onRemoveCodingQuestion,
    onDuplicateCodingQuestion,
    onApplyPolicyToAll,
    onImportCodingQuestions,
    onOpenQuestionBank,
    onBackToMcq,
    token
}) => {
    const [selectedId, setSelectedId] = useState(codingQuestions[0]?.id || null);
    const [activeLangTab, setActiveLangTab] = useState('python');
    const [codeEditorMode, setCodeEditorMode] = useState('sample'); // 'sample' | 'correct'
    const [tcFilter, setTcFilter] = useState('all'); // 'all' | 'public' | 'private'
    const [runningTest, setRunningTest] = useState(false);
    const [testResult, setTestResult] = useState(null);

    // Excel Import Modal State
    const [importOpen, setImportOpen] = useState(false);
    const [importFile, setImportFile] = useState(null);
    const [importReplace, setImportReplace] = useState(false);
    const [importing, setImporting] = useState(false);
    const [importFeedback, setImportFeedback] = useState(null);
    const fileInputRef = useRef(null);

    // Keep selectedId valid when list changes
    useEffect(() => {
        if (codingQuestions.length === 0) {
            setSelectedId(null);
        } else if (!codingQuestions.some((q) => q.id === selectedId)) {
            setSelectedId(codingQuestions[codingQuestions.length - 1].id);
        }
    }, [codingQuestions, selectedId]);

    const activeQ = codingQuestions.find((q) => q.id === selectedId) || codingQuestions[0] || null;
    const cd = activeQ?.codingDetails || createDefaultCodingDetails(defaultCodingPolicy);

    const languageMode = cd.languageMode === 'specific' ? 'specific' : 'all';
    const allowedLanguages =
        languageMode === 'all'
            ? ALL_LANGUAGE_IDS
            : Array.isArray(cd.allowedLanguages) && cd.allowedLanguages.length > 0
              ? cd.allowedLanguages
              : ['python'];
    const defaultLanguage = allowedLanguages.includes(cd.defaultLanguage)
        ? cd.defaultLanguage
        : allowedLanguages[0];
    const effectiveLangTab = allowedLanguages.includes(activeLangTab) ? activeLangTab : defaultLanguage;

    const starterCodes = { ...DEFAULT_STARTER_CODES, ...(cd.starterCodes || {}) };
    const solutionCodes = { ...(cd.solutionCodes || {}) };
    const testCases = Array.isArray(cd.testCases) ? cd.testCases : [];
    const publicCases = testCases.filter((tc) => !tc.isHidden);
    const privateCases = testCases.filter((tc) => tc.isHidden);

    const updateCoding = (patch) => {
        if (!activeQ) return;
        const next = { ...cd, ...patch };
        const nextAllowed =
            next.languageMode === 'all'
                ? [...ALL_LANGUAGE_IDS]
                : Array.isArray(next.allowedLanguages) && next.allowedLanguages.length > 0
                  ? next.allowedLanguages
                  : ['python'];
        const nextDefault = nextAllowed.includes(next.defaultLanguage)
            ? next.defaultLanguage
            : nextAllowed[0];

        onUpdateCodingQuestion(activeQ.id, 'codingDetails', {
            ...next,
            allowedLanguages: nextAllowed,
            defaultLanguage: nextDefault,
            language: nextDefault
        });
    };

    const handleDownloadTemplate = async () => {
        try {
            const res = await axios.get(`${API_BASE}/admin/exams/coding-template`, {
                headers: { Authorization: `Bearer ${token}` },
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const a = document.createElement('a');
            a.href = url;
            a.setAttribute('download', 'coding_questions_template.xlsx');
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            setImportFeedback({
                type: 'error',
                message: err?.response?.data?.error || 'Failed to download coding template.'
            });
        }
    };

    const handleExcelImportSubmit = async () => {
        if (!importFile) return;
        setImporting(true);
        setImportFeedback(null);
        try {
            const fd = new FormData();
            fd.append('file', importFile);
            const res = await axios.post(`${API_BASE}/admin/exams/coding-import/parse`, fd, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            if (res.data?.success && Array.isArray(res.data.data)) {
                onImportCodingQuestions(res.data.data, importReplace);
                setImportFeedback({
                    type: 'success',
                    message: `Imported ${res.data.summary.imported} coding question(s) (${res.data.summary.totalPublic} Public, ${res.data.summary.totalPrivate} Private test cases).`,
                    warnings: res.data.warnings || []
                });
                if (!res.data.warnings || res.data.warnings.length === 0) {
                    setTimeout(() => {
                        setImportOpen(false);
                        setImportFile(null);
                        setImportFeedback(null);
                    }, 1200);
                }
            }
        } catch (err) {
            setImportFeedback({
                type: 'error',
                message: err?.response?.data?.error || 'Could not parse coding Excel file.'
            });
        } finally {
            setImporting(false);
        }
    };

    const handleAddNew = (preset = null) => {
        const created = onAddCodingQuestion(preset);
        if (created?.id) {
            setSelectedId(created.id);
            setTestResult(null);
        }
    };

    const handleLoadPresetIntoActive = (presetId) => {
        const preset = CODING_PROBLEM_PRESETS.find((p) => p.id === presetId);
        if (!preset || !activeQ) return;
        onUpdateCodingQuestion(activeQ.id, null, {
            ...activeQ,
            text: preset.text,
            marks: activeQ.marks || 10,
            codingDetails: {
                ...cd,
                title: preset.title,
                languageMode,
                allowedLanguages,
                defaultLanguage,
                constraints: preset.constraints,
                inputFormat: preset.inputFormat,
                outputFormat: preset.outputFormat,
                example: preset.example,
                explanation: preset.explanation,
                starterCodes: { ...DEFAULT_STARTER_CODES, ...preset.starterCodes },
                solutionCodes: { ...preset.solutionCodes },
                testCases: preset.testCases.map((tc) => ({ ...tc }))
            }
        });
        setTestResult(null);
    };

    const handleVerifyCode = async (whichMode) => {
        if (!activeQ) return;
        const codeToRun =
            whichMode === 'correct'
                ? solutionCodes[effectiveLangTab] || ''
                : starterCodes[effectiveLangTab] || '';
        const validCases = testCases.filter(
            (tc) => String(tc.input ?? '').trim() !== '' || String(tc.expectedOutput ?? '').trim() !== ''
        );
        if (!codeToRun.trim()) {
            setTestResult({
                status: 'Empty Code',
                compileError: `Please enter ${whichMode === 'correct' ? 'Correct Code (Reference Solution)' : 'Sample Code'} for ${effectiveLangTab} first.`,
                results: []
            });
            return;
        }
        if (validCases.length === 0) {
            setTestResult({
                status: 'No Test Cases',
                compileError: 'Add at least one Public or Private test case with expected output before verifying.',
                results: []
            });
            return;
        }
        setRunningTest(true);
        setTestResult(null);
        try {
            const res = await axios.post(`${API_BASE}/exam/run-code`, {
                language: effectiveLangTab,
                code: codeToRun,
                testCases: validCases
            });
            if (res.data?.success) {
                setTestResult({ ...res.data.data, verifiedTarget: whichMode });
            }
        } catch (err) {
            setTestResult({
                status: 'Run Failed',
                compileError: err?.response?.data?.error || err.message || 'Execution failed',
                results: []
            });
        } finally {
            setRunningTest(false);
        }
    };

    const handleCodeEdit = (value) => {
        if (codeEditorMode === 'sample') {
            updateCoding({ starterCodes: { ...starterCodes, [effectiveLangTab]: value } });
        } else {
            updateCoding({ solutionCodes: { ...solutionCodes, [effectiveLangTab]: value } });
        }
    };

    const activeCodeValue =
        codeEditorMode === 'sample'
            ? starterCodes[effectiveLangTab] || ''
            : solutionCodes[effectiveLangTab] || '';

    const visibleTestCases = testCases
        .map((tc, originalIdx) => ({ tc, originalIdx }))
        .filter(({ tc }) =>
            tcFilter === 'all' ? true : tcFilter === 'public' ? !tc.isHidden : Boolean(tc.isHidden)
        );

    return (
        <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: SMOOTH_EASE }}
            className="space-y-5"
        >
            {/* Dedicated Coding Section Studio Header */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#5899B5]/10 border border-[#5899B5]/25 text-[#3D7690] text-[11px] font-medium">
                        <Code2 size={13} /> Separate Coding Section Studio
                    </div>
                    <h2 className="text-xl font-semibold text-slate-900">
                        Coding Questions ({codingQuestions.length})
                    </h2>
                    <p className="text-xs text-slate-500">
                        Author full coding problems with Description, Constraints, Example, Explanation, Public &amp; Private Test Cases, and Sample + Correct Codes per selected language — or import via Excel template.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        onClick={onBackToMcq}
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:border-[#5899B5] text-slate-700 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                        <ArrowLeft size={14} /> MCQ Section
                    </button>
                    {onOpenQuestionBank && (
                        <button
                            type="button"
                            onClick={onOpenQuestionBank}
                            className="px-3.5 py-2.5 rounded-xl border border-[#5899B5]/40 bg-sky-50 hover:bg-sky-100 text-[#3D7690] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                            <Database size={14} /> From Question Bank
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={handleDownloadTemplate}
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:border-[#5899B5] text-slate-700 hover:text-[#3D7690] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                        <Download size={14} /> Coding Template (.xlsx)
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setImportFile(null);
                            setImportFeedback(null);
                            setImportOpen(true);
                        }}
                        className="px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                        <FileSpreadsheet size={14} /> Import Coding Excel
                    </button>
                    <button
                        type="button"
                        onClick={() => handleAddNew(null)}
                        className="px-4 py-2.5 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                        <Plus size={15} /> Add Coding Problem
                    </button>
                </div>
            </div>

            {/* Exam-Wide Default Coding Language Policy Bar */}
            <div className="bg-white rounded-2xl border border-[#5899B5]/30 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#3D7690] flex items-center gap-1.5">
                            <Globe size={13} /> Default Language Policy for Coding Section
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                            Choose All Languages (default) or restrict to Specific Languages for new coding problems. You can still customize each individual coding problem below.
                        </p>
                    </div>
                    <div className="inline-flex rounded-xl bg-slate-50 p-1 border border-slate-200 self-start">
                        <button
                            type="button"
                            onClick={() =>
                                setDefaultCodingPolicy({
                                    languageMode: 'all',
                                    allowedLanguages: [...ALL_LANGUAGE_IDS],
                                    defaultLanguage: defaultCodingPolicy.defaultLanguage || 'python'
                                })
                            }
                            className={`px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer ${
                                defaultCodingPolicy.languageMode === 'all'
                                    ? 'bg-[#5899B5] text-white'
                                    : 'text-slate-600'
                            }`}
                        >
                            <Globe size={12} /> All Languages (Default)
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                setDefaultCodingPolicy((prev) => ({
                                    languageMode: 'specific',
                                    allowedLanguages:
                                        prev.languageMode === 'specific' && prev.allowedLanguages.length
                                            ? prev.allowedLanguages
                                            : ['python'],
                                    defaultLanguage:
                                        prev.languageMode === 'specific' && prev.allowedLanguages.length
                                            ? prev.allowedLanguages[0]
                                            : 'python'
                                }))
                            }
                            className={`px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer ${
                                defaultCodingPolicy.languageMode === 'specific'
                                    ? 'bg-[#5899B5] text-white'
                                    : 'text-slate-600'
                            }`}
                        >
                            <SlidersHorizontal size={12} /> Specific Languages
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        {CODING_LANGUAGES.map((lang) => {
                            const checked =
                                defaultCodingPolicy.languageMode === 'all' ||
                                defaultCodingPolicy.allowedLanguages.includes(lang.id);
                            return (
                                <button
                                    key={lang.id}
                                    type="button"
                                    disabled={defaultCodingPolicy.languageMode === 'all'}
                                    onClick={() => {
                                        const curr = new Set(defaultCodingPolicy.allowedLanguages);
                                        if (curr.has(lang.id)) {
                                            if (curr.size === 1) return;
                                            curr.delete(lang.id);
                                        } else {
                                            curr.add(lang.id);
                                        }
                                        const ordered = ALL_LANGUAGE_IDS.filter((id) => curr.has(id));
                                        setDefaultCodingPolicy({
                                            languageMode: 'specific',
                                            allowedLanguages: ordered,
                                            defaultLanguage: ordered.includes(defaultCodingPolicy.defaultLanguage)
                                                ? defaultCodingPolicy.defaultLanguage
                                                : ordered[0]
                                        });
                                    }}
                                    className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition ${
                                        defaultCodingPolicy.languageMode === 'all'
                                            ? 'bg-slate-50 border-[#5899B5]/30 text-[#3D7690] cursor-default'
                                            : checked
                                              ? 'bg-[#5899B5] border-[#3D7690] text-white cursor-pointer'
                                              : 'bg-white border-slate-200 text-slate-400 cursor-pointer'
                                    }`}
                                >
                                    {lang.label}
                                </button>
                            );
                        })}
                    </div>

                    {codingQuestions.length > 0 && (
                        <button
                            type="button"
                            onClick={() => onApplyPolicyToAll(defaultCodingPolicy)}
                            className="px-3 py-1.5 rounded-lg bg-[#5899B5]/10 hover:bg-[#5899B5]/20 border border-[#5899B5]/30 text-[#3D7690] text-xs font-semibold cursor-pointer"
                        >
                            Apply to All {codingQuestions.length} Coding Problem{codingQuestions.length > 1 ? 's' : ''}
                        </button>
                    )}
                </div>
            </div>

            {/* EMPTY STATE vs MASTER-DETAIL STUDIO */}
            {codingQuestions.length === 0 ? (
                <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-10 text-center space-y-5">
                    <div className="w-14 h-14 rounded-2xl bg-[#5899B5]/10 border border-[#5899B5]/25 text-[#3D7690] flex items-center justify-center mx-auto">
                        <Code2 size={26} />
                    </div>
                    <div className="max-w-md mx-auto space-y-1.5">
                        <h3 className="text-base font-semibold text-slate-900">
                            No Coding Questions in This Exam Yet
                        </h3>
                        <p className="text-xs text-slate-500 leading-relaxed">
                            Coding is optional — if this is an MCQ-only exam, click Next to publish. Otherwise, create coding problems manually, load a ready-made template below, or import an Excel sheet.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                        <button
                            type="button"
                            onClick={() => handleAddNew(null)}
                            className="px-5 py-2.5 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                            <Plus size={15} /> Create Blank Coding Problem
                        </button>
                        <button
                            type="button"
                            onClick={() => setImportOpen(true)}
                            className="px-4 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                            <Upload size={14} /> Import From Excel
                        </button>
                    </div>
                    <div className="pt-4 border-t border-slate-100">
                        <p className="text-[11px] font-medium text-slate-400 mb-2.5">
                            Or start immediately with a complete Sample Problem (Title + Example + Explanation + Public/Private Cases + Sample &amp; Correct Codes):
                        </p>
                        <div className="flex flex-wrap justify-center gap-2">
                            {CODING_PROBLEM_PRESETS.map((preset) => (
                                <button
                                    key={preset.id}
                                    type="button"
                                    onClick={() => handleAddNew(preset)}
                                    className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-[#5899B5]/10 border border-slate-200 hover:border-[#5899B5] text-xs font-medium text-slate-700 hover:text-[#3D7690] cursor-pointer transition"
                                >
                                    + {preset.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    {/* LEFT 3 COLS: CODING PROBLEMS LIST */}
                    <div className="lg:col-span-3 space-y-2.5">
                        <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2">
                            <div className="flex items-center justify-between px-1 pb-1 border-b border-slate-100">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                    Coding Problems ({codingQuestions.length})
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleAddNew(null)}
                                    className="p-1 rounded-lg bg-[#5899B5]/10 text-[#3D7690] hover:bg-[#5899B5] hover:text-white cursor-pointer transition"
                                    title="Add Coding Problem"
                                >
                                    <Plus size={14} />
                                </button>
                            </div>

                            <div className="space-y-2 max-h-[680px] overflow-y-auto pr-0.5">
                                {codingQuestions.map((cq, idx) => {
                                    const qcd = cq.codingDetails || {};
                                    const isSel = activeQ?.id === cq.id;
                                    const pubCnt = (qcd.testCases || []).filter((t) => !t.isHidden).length;
                                    const privCnt = (qcd.testCases || []).filter((t) => t.isHidden).length;
                                    const langCount =
                                        qcd.languageMode === 'specific'
                                            ? (qcd.allowedLanguages || []).length
                                            : ALL_LANGUAGE_IDS.length;

                                    return (
                                        <div
                                            key={cq.id}
                                            onClick={() => {
                                                setSelectedId(cq.id);
                                                setTestResult(null);
                                            }}
                                            className={`p-3 rounded-xl border cursor-pointer transition ${
                                                isSel
                                                    ? 'bg-[#5899B5]/10 border-[#5899B5]'
                                                    : 'bg-white border-slate-200 hover:border-[#5899B5]/50'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <span className="text-[10px] font-mono font-semibold text-[#3D7690]">
                                                        Code Q{idx + 1} • {cq.marks || 10} pts
                                                    </span>
                                                    <p className="text-xs font-semibold text-slate-900 truncate mt-0.5">
                                                        {qcd.title?.trim() || cq.text?.slice(0, 32) || 'Untitled Coding Problem'}
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-0.5 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onDuplicateCodingQuestion(cq.id);
                                                        }}
                                                        className="p-1 text-slate-400 hover:text-[#3D7690] cursor-pointer"
                                                        title="Duplicate"
                                                    >
                                                        <Copy size={12} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onRemoveCodingQuestion(cq.id);
                                                        }}
                                                        className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                                                        title="Delete"
                                                    >
                                                        <Trash2 size={12} />
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap gap-1 mt-2 text-[10px]">
                                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">
                                                    {qcd.languageMode === 'specific'
                                                        ? `${langCount} Lang${langCount > 1 ? 's' : ''}`
                                                        : 'All 5 Langs'}
                                                </span>
                                                <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono">
                                                    {pubCnt} Pub
                                                </span>
                                                <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-mono">
                                                    {privCnt} Priv
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* RIGHT 9 COLS: FULL CODING PROBLEM AUTHORING CANVAS */}
                    {activeQ && (
                        <div className="lg:col-span-9 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-6">
                            {/* Quick Preset Fill Bar */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
                                <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                                    <BookOpen size={14} className="text-[#5899B5]" />
                                    Load Complete Preset into This Problem:
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {CODING_PROBLEM_PRESETS.map((preset) => (
                                        <button
                                            key={preset.id}
                                            type="button"
                                            onClick={() => handleLoadPresetIntoActive(preset.id)}
                                            className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-[#5899B5]/10 border border-slate-200 hover:border-[#5899B5] text-[11px] font-medium text-slate-600 hover:text-[#3D7690] cursor-pointer transition"
                                        >
                                            {preset.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* 1. QUESTION TITLE, MARKS, DIFFICULTY */}
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 text-xs">
                                <div className="sm:col-span-7">
                                    <label className="block font-semibold text-slate-700 mb-1">
                                        Question Title *
                                    </label>
                                    <input
                                        type="text"
                                        value={cd.title || ''}
                                        onChange={(e) => updateCoding({ title: e.target.value })}
                                        placeholder="e.g. Two Sum / Reverse a String / Balanced Brackets"
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5899B5] text-sm font-medium outline-none"
                                    />
                                </div>
                                <div className="sm:col-span-3">
                                    <label className="block font-semibold text-slate-700 mb-1">
                                        Difficulty
                                    </label>
                                    <select
                                        value={activeQ.difficulty || 'medium'}
                                        onChange={(e) =>
                                            onUpdateCodingQuestion(activeQ.id, 'difficulty', e.target.value)
                                        }
                                        className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5899B5] text-sm outline-none"
                                    >
                                        <option value="easy">Easy</option>
                                        <option value="medium">Medium</option>
                                        <option value="hard">Hard</option>
                                    </select>
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block font-semibold text-slate-700 mb-1">
                                        Marks *
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={activeQ.marks || 10}
                                        onChange={(e) =>
                                            onUpdateCodingQuestion(
                                                activeQ.id,
                                                'marks',
                                                Math.max(1, parseInt(e.target.value, 10) || 1)
                                            )
                                        }
                                        className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5899B5] text-sm font-mono font-semibold text-center outline-none"
                                    />
                                </div>
                            </div>

                            {/* 2. DESCRIPTION */}
                            <div className="text-xs">
                                <label className="block font-semibold text-slate-700 mb-1">
                                    Description (Problem Statement) *
                                </label>
                                <textarea
                                    rows={4}
                                    value={activeQ.text || ''}
                                    onChange={(e) =>
                                        onUpdateCodingQuestion(activeQ.id, 'text', e.target.value)
                                    }
                                    placeholder="Explain the coding problem clearly, including what to read from stdin and what to print to stdout..."
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5899B5] text-sm outline-none resize-y leading-relaxed"
                                />
                            </div>

                            {/* 3. CONSTRAINTS, INPUT FORMAT, OUTPUT FORMAT */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">
                                        Constraints
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={cd.constraints || ''}
                                        onChange={(e) => updateCoding({ constraints: e.target.value })}
                                        placeholder="e.g. 1 <= N <= 10^5"
                                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5899B5] font-mono outline-none resize-y"
                                    />
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">
                                        Input Format
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={cd.inputFormat || ''}
                                        onChange={(e) => updateCoding({ inputFormat: e.target.value })}
                                        placeholder="e.g. Line 1: Integer N..."
                                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5899B5] outline-none resize-y"
                                    />
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">
                                        Output Format
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={cd.outputFormat || ''}
                                        onChange={(e) => updateCoding({ outputFormat: e.target.value })}
                                        placeholder="e.g. Print a single integer..."
                                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5899B5] outline-none resize-y"
                                    />
                                </div>
                            </div>

                            {/* 4. EXAMPLE & EXPLANATION */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">
                                        Example (Shown to Students During Exam)
                                    </label>
                                    <textarea
                                        rows={4}
                                        value={cd.example || ''}
                                        onChange={(e) => updateCoding({ example: e.target.value })}
                                        placeholder={'Input:\n12 8\n\nOutput:\n20'}
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5899B5] font-mono outline-none resize-y"
                                    />
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">
                                        Explanation (Shown in Post-Exam Solution Review)
                                    </label>
                                    <textarea
                                        rows={4}
                                        value={cd.explanation || ''}
                                        onChange={(e) => updateCoding({ explanation: e.target.value })}
                                        placeholder="Explain the optimal approach, time/space complexity, and key edge cases..."
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5899B5] outline-none resize-y leading-relaxed"
                                    />
                                </div>
                            </div>

                            {/* 5. PER-QUESTION PROGRAMMING LANGUAGES POLICY */}
                            <div className="p-4 rounded-xl bg-[#5899B5]/5 border border-[#5899B5]/25 space-y-3">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                                    <div>
                                        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#3D7690]">
                                            Allowed Programming Languages (This Question)
                                        </h4>
                                        <p className="text-[11px] text-slate-500">
                                            Select All Languages or pick only specific language(s) for this coding problem.
                                        </p>
                                    </div>
                                    <div className="inline-flex rounded-xl bg-white p-1 border border-slate-200 self-start">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                updateCoding({
                                                    languageMode: 'all',
                                                    allowedLanguages: [...ALL_LANGUAGE_IDS],
                                                    defaultLanguage: defaultLanguage || 'python'
                                                })
                                            }
                                            className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                                                languageMode === 'all'
                                                    ? 'bg-[#5899B5] text-white'
                                                    : 'text-slate-600'
                                            }`}
                                        >
                                            All Languages
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                updateCoding({
                                                    languageMode: 'specific',
                                                    allowedLanguages:
                                                        languageMode === 'specific' && allowedLanguages.length
                                                            ? allowedLanguages
                                                            : [defaultLanguage || 'python'],
                                                    defaultLanguage: defaultLanguage || 'python'
                                                })
                                            }
                                            className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                                                languageMode === 'specific'
                                                    ? 'bg-[#5899B5] text-white'
                                                    : 'text-slate-600'
                                            }`}
                                        >
                                            Specific Only
                                        </button>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    {CODING_LANGUAGES.map((lang) => {
                                        const isAllowed = allowedLanguages.includes(lang.id);
                                        return (
                                            <button
                                                key={lang.id}
                                                type="button"
                                                disabled={languageMode === 'all'}
                                                onClick={() => {
                                                    const curr = new Set(allowedLanguages);
                                                    if (curr.has(lang.id)) {
                                                        if (curr.size === 1) return;
                                                        curr.delete(lang.id);
                                                    } else {
                                                        curr.add(lang.id);
                                                    }
                                                    const ordered = ALL_LANGUAGE_IDS.filter((id) => curr.has(id));
                                                    updateCoding({
                                                        languageMode: 'specific',
                                                        allowedLanguages: ordered,
                                                        defaultLanguage: ordered.includes(defaultLanguage)
                                                            ? defaultLanguage
                                                            : ordered[0]
                                                    });
                                                }}
                                                className={`px-3 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition ${
                                                    languageMode === 'all'
                                                        ? 'bg-white border-[#5899B5]/30 text-[#3D7690] cursor-default'
                                                        : isAllowed
                                                          ? 'bg-[#5899B5] border-[#3D7690] text-white cursor-pointer'
                                                          : 'bg-white border-slate-200 text-slate-400 cursor-pointer'
                                                }`}
                                            >
                                                <span
                                                    className={`w-2 h-2 rounded-full ${
                                                        isAllowed
                                                            ? languageMode === 'all'
                                                                ? 'bg-emerald-500'
                                                                : 'bg-white'
                                                            : 'bg-slate-300'
                                                    }`}
                                                />
                                                {lang.label}
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#5899B5]/15 text-xs">
                                    <span className="font-medium text-slate-600">Default Language:</span>
                                    <select
                                        value={defaultLanguage}
                                        onChange={(e) => {
                                            updateCoding({ defaultLanguage: e.target.value });
                                            setActiveLangTab(e.target.value);
                                        }}
                                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium outline-none focus:border-[#5899B5]"
                                    >
                                        {CODING_LANGUAGES.filter((l) => allowedLanguages.includes(l.id)).map(
                                            (l) => (
                                                <option key={l.id} value={l.id}>
                                                    {l.label}
                                                </option>
                                            )
                                        )}
                                    </select>
                                </div>
                            </div>

                            {/* 6. SAMPLE CODES & CORRECT CODES PER SELECTED LANGUAGE */}
                            <div className="rounded-xl border border-slate-200 overflow-hidden">
                                <div className="bg-slate-900 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                                    {/* Selected Language Tabs */}
                                    <div className="flex flex-wrap items-center gap-1">
                                        {CODING_LANGUAGES.filter((l) => allowedLanguages.includes(l.id)).map(
                                            (l) => {
                                                const hasSol = Boolean((solutionCodes[l.id] || '').trim());
                                                return (
                                                    <button
                                                        key={l.id}
                                                        type="button"
                                                        onClick={() => setActiveLangTab(l.id)}
                                                        className={`px-2.5 py-1 rounded-lg text-[11px] font-mono flex items-center gap-1.5 cursor-pointer transition ${
                                                            effectiveLangTab === l.id
                                                                ? 'bg-[#5899B5] text-white'
                                                                : 'text-slate-400 hover:text-white hover:bg-slate-800'
                                                        }`}
                                                    >
                                                        {l.short}
                                                        {hasSol && (
                                                            <span
                                                                className="w-1.5 h-1.5 rounded-full bg-emerald-400"
                                                                title="Correct reference code saved"
                                                            />
                                                        )}
                                                    </button>
                                                );
                                            }
                                        )}
                                    </div>

                                    {/* Sample Code vs Correct Code Mode Switcher */}
                                    <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700">
                                        <button
                                            type="button"
                                            onClick={() => setCodeEditorMode('sample')}
                                            className={`px-3 py-1 rounded-md text-[11px] font-medium cursor-pointer transition ${
                                                codeEditorMode === 'sample'
                                                    ? 'bg-[#5899B5] text-white'
                                                    : 'text-slate-300 hover:text-white'
                                            }`}
                                        >
                                            Sample Code (Starter)
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setCodeEditorMode('correct')}
                                            className={`px-3 py-1 rounded-md text-[11px] font-medium cursor-pointer transition ${
                                                codeEditorMode === 'correct'
                                                    ? 'bg-emerald-600 text-white'
                                                    : 'text-slate-300 hover:text-white'
                                            }`}
                                        >
                                            Correct Code (Solution)
                                        </button>
                                    </div>
                                </div>

                                <div className="bg-[#252526] px-3.5 py-2 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                    <span className="text-slate-300">
                                        {codeEditorMode === 'sample'
                                            ? 'Starter boilerplate shown to students when they open this language.'
                                            : 'Hidden reference solution (never shown during exam) — click Verify to prove all Public & Private test cases pass.'}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        {codeEditorMode === 'sample' && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleCodeEdit(DEFAULT_STARTER_CODES[effectiveLangTab])
                                                }
                                                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1 cursor-pointer"
                                            >
                                                <RotateCcw size={11} /> Reset Boilerplate
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            disabled={runningTest}
                                            onClick={() => handleVerifyCode(codeEditorMode)}
                                            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold flex items-center gap-1 cursor-pointer"
                                        >
                                            {runningTest ? (
                                                <Loader2 size={11} className="animate-spin" />
                                            ) : (
                                                <Play size={11} />
                                            )}
                                            Verify {codeEditorMode === 'correct' ? 'Correct Code' : 'Sample Code'} vs All Cases
                                        </button>
                                    </div>
                                </div>

                                <textarea
                                    rows={9}
                                    spellCheck={false}
                                    value={activeCodeValue}
                                    onChange={(e) => handleCodeEdit(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Tab') {
                                            e.preventDefault();
                                            const el = e.target;
                                            const start = el.selectionStart;
                                            const end = el.selectionEnd;
                                            const updated =
                                                activeCodeValue.substring(0, start) +
                                                '    ' +
                                                activeCodeValue.substring(end);
                                            handleCodeEdit(updated);
                                            requestAnimationFrame(() => {
                                                el.selectionStart = el.selectionEnd = start + 4;
                                            });
                                        }
                                    }}
                                    className="w-full bg-[#1e1e1e] text-slate-100 font-mono text-xs p-4 outline-none resize-y leading-relaxed"
                                    placeholder={
                                        codeEditorMode === 'sample'
                                            ? '// Starter boilerplate shown to students...'
                                            : '// Paste your verified Correct Solution code here...'
                                    }
                                />

                                {/* Verification Terminal Output */}
                                {testResult && (
                                    <div className="bg-slate-950 border-t border-slate-800 p-3.5 text-xs space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span
                                                className={`font-mono font-semibold ${
                                                    testResult.status === 'Accepted'
                                                        ? 'text-emerald-400'
                                                        : 'text-rose-400'
                                                }`}
                                            >
                                                {testResult.status}
                                                {testResult.totalCount > 0
                                                    ? ` (${testResult.passedCount}/${testResult.totalCount} Public + Private Cases Passed)`
                                                    : ''}
                                            </span>
                                            <span className="text-[11px] text-slate-400 font-mono">
                                                {testResult.executionTimeMs || 0} ms
                                            </span>
                                        </div>
                                        {testResult.compileError && (
                                            <pre className="text-[11px] text-rose-300 bg-rose-950/50 border border-rose-900 rounded-lg p-2.5 whitespace-pre-wrap font-mono">
                                                {testResult.compileError}
                                            </pre>
                                        )}
                                        {Array.isArray(testResult.results) && testResult.results.length > 0 && (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                {testResult.results.map((r) => (
                                                    <div
                                                        key={r.index}
                                                        className={`p-2 rounded-lg border font-mono text-[11px] ${
                                                            r.pass
                                                                ? 'bg-emerald-950/30 border-emerald-800/60 text-emerald-200'
                                                                : 'bg-rose-950/30 border-rose-800/60 text-rose-200'
                                                        }`}
                                                    >
                                                        <div className="flex items-center justify-between">
                                                            <span className="flex items-center gap-1 font-semibold">
                                                                {r.pass ? (
                                                                    <CheckCircle2 size={12} />
                                                                ) : (
                                                                    <XCircle size={12} />
                                                                )}
                                                                Case #{r.index}
                                                            </span>
                                                            <span className="opacity-75">{r.timeMs}ms</span>
                                                        </div>
                                                        {!r.pass && (
                                                            <div className="mt-1 space-y-0.5 text-[10px]">
                                                                <div>Expected: {r.expectedOutput}</div>
                                                                <div>Actual: {r.actualOutput || '(empty)'}</div>
                                                                {r.stderr && (
                                                                    <div className="text-rose-300">Err: {r.stderr}</div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* 7. TEST CASES: PUBLIC AND PRIVATE */}
                            <div className="space-y-3.5 pt-2 border-t border-slate-100">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h4 className="text-sm font-semibold text-slate-800">
                                            Test Cases
                                        </h4>
                                        <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200 text-[11px]">
                                            {[
                                                { id: 'all', label: `All (${testCases.length})` },
                                                { id: 'public', label: `Public (${publicCases.length})` },
                                                { id: 'private', label: `Private (${privateCases.length})` }
                                            ].map((tab) => (
                                                <button
                                                    key={tab.id}
                                                    type="button"
                                                    onClick={() => setTcFilter(tab.id)}
                                                    className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer transition ${
                                                        tcFilter === tab.id
                                                            ? 'bg-[#5899B5] text-white'
                                                            : 'text-slate-600'
                                                    }`}
                                                >
                                                    {tab.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                updateCoding({
                                                    testCases: [
                                                        ...testCases,
                                                        { input: '', expectedOutput: '', isHidden: false, explanation: '' }
                                                    ]
                                                })
                                            }
                                            className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                                        >
                                            <Eye size={12} /> + Public Case
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                updateCoding({
                                                    testCases: [
                                                        ...testCases,
                                                        { input: '', expectedOutput: '', isHidden: true, explanation: '' }
                                                    ]
                                                })
                                            }
                                            className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                                        >
                                            <EyeOff size={12} /> + Private Case
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    {visibleTestCases.map(({ tc, originalIdx }) => (
                                        <div
                                            key={originalIdx}
                                            className={`p-4 rounded-xl border space-y-3 ${
                                                tc.isHidden
                                                    ? 'bg-amber-50/25 border-amber-200/80'
                                                    : 'bg-white border-[#5899B5]/30'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-xs font-mono font-semibold text-slate-700">
                                                    Test Case #{originalIdx + 1}
                                                </span>
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const next = testCases.map((item, i) =>
                                                                i === originalIdx
                                                                    ? { ...item, isHidden: !item.isHidden }
                                                                    : item
                                                            );
                                                            updateCoding({ testCases: next });
                                                        }}
                                                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                                                            tc.isHidden
                                                                ? 'bg-amber-50 border-amber-300 text-amber-800'
                                                                : 'bg-emerald-50 border-emerald-300 text-emerald-700'
                                                        }`}
                                                    >
                                                        {tc.isHidden ? <EyeOff size={11} /> : <Eye size={11} />}
                                                        {tc.isHidden ? 'Private (Hidden Evaluation)' : 'Public (Visible Sample)'}
                                                    </button>
                                                    {testCases.length > 1 && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                updateCoding({
                                                                    testCases: testCases.filter((_, i) => i !== originalIdx)
                                                                })
                                                            }
                                                            className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                                                            title="Delete Test Case"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                                <div>
                                                    <label className="text-[11px] font-medium text-slate-500 block mb-1">
                                                        Input (stdin)
                                                    </label>
                                                    <textarea
                                                        rows={2}
                                                        value={tc.input || ''}
                                                        onChange={(e) => {
                                                            const next = testCases.map((item, i) =>
                                                                i === originalIdx ? { ...item, input: e.target.value } : item
                                                            );
                                                            updateCoding({ testCases: next });
                                                        }}
                                                        placeholder="e.g. 12 8"
                                                        className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5899B5] font-mono outline-none resize-y"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="text-[11px] font-medium text-slate-500 block mb-1">
                                                        Expected Output (stdout) *
                                                    </label>
                                                    <textarea
                                                        rows={2}
                                                        value={tc.expectedOutput || ''}
                                                        onChange={(e) => {
                                                            const next = testCases.map((item, i) =>
                                                                i === originalIdx
                                                                    ? { ...item, expectedOutput: e.target.value }
                                                                    : item
                                                            );
                                                            updateCoding({ testCases: next });
                                                        }}
                                                        placeholder="e.g. 20"
                                                        className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5899B5] font-mono outline-none resize-y"
                                                    />
                                                </div>
                                            </div>

                                            <input
                                                type="text"
                                                value={tc.explanation || ''}
                                                onChange={(e) => {
                                                    const next = testCases.map((item, i) =>
                                                        i === originalIdx
                                                            ? { ...item, explanation: e.target.value }
                                                            : item
                                                    );
                                                    updateCoding({ testCases: next });
                                                }}
                                                placeholder="Optional test case note (e.g. Edge case with negative values)"
                                                className="w-full px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5899B5] text-[11px] outline-none"
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* CODING EXCEL IMPORT MODAL */}
            <AnimatePresence>
                {importOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[210] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.96, y: 12 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: 12 }}
                            transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4 shadow-2xl relative"
                        >
                            <button
                                type="button"
                                onClick={() => setImportOpen(false)}
                                className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
                            >
                                <X size={16} />
                            </button>

                            <div className="flex items-center gap-3">
                                <div className="w-11 h-11 rounded-xl bg-[#5899B5]/10 text-[#3D7690] flex items-center justify-center">
                                    <FileSpreadsheet size={22} />
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-slate-900">
                                        Import Coding Questions (.xlsx)
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        Imports Title, Description, Constraints, Example, Explanation, Public/Private Test Cases, and Sample + Correct Codes.
                                    </p>
                                </div>
                            </div>

                            <div
                                onClick={() => fileInputRef.current?.click()}
                                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition ${
                                    importFile
                                        ? 'border-emerald-400 bg-emerald-50/50'
                                        : 'border-slate-200 hover:border-[#5899B5] hover:bg-slate-50'
                                }`}
                            >
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".xlsx"
                                    className="hidden"
                                    onChange={(e) => {
                                        setImportFile(e.target.files?.[0] || null);
                                        setImportFeedback(null);
                                    }}
                                />
                                <Upload
                                    size={24}
                                    className={`mx-auto mb-2 ${importFile ? 'text-emerald-600' : 'text-slate-400'}`}
                                />
                                {importFile ? (
                                    <p className="text-xs font-semibold text-emerald-700">{importFile.name}</p>
                                ) : (
                                    <p className="text-xs font-medium text-slate-600">
                                        Click to choose a filled Coding Questions Excel (.xlsx) file
                                    </p>
                                )}
                            </div>

                            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={importReplace}
                                    onChange={(e) => setImportReplace(e.target.checked)}
                                    className="accent-[#5899B5]"
                                />
                                Replace existing coding questions (MCQ questions remain untouched)
                            </label>

                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center justify-between gap-2">
                                <span>Need the official 3-sheet Excel format?</span>
                                <button
                                    type="button"
                                    onClick={handleDownloadTemplate}
                                    className="text-[#3D7690] font-semibold hover:underline flex items-center gap-1 cursor-pointer shrink-0"
                                >
                                    <Download size={12} /> Download Template
                                </button>
                            </div>

                            {importFeedback && (
                                <div
                                    className={`p-3 rounded-xl border text-xs space-y-1 ${
                                        importFeedback.type === 'error'
                                            ? 'bg-rose-50 border-rose-200 text-rose-700'
                                            : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                    }`}
                                >
                                    <p className="font-semibold flex items-center gap-1.5">
                                        {importFeedback.type === 'error' ? (
                                            <AlertCircle size={14} />
                                        ) : (
                                            <CheckCircle2 size={14} />
                                        )}
                                        {importFeedback.message}
                                    </p>
                                    {importFeedback.warnings?.length > 0 && (
                                        <ul className="text-[11px] text-amber-700 space-y-0.5 pl-4 list-disc">
                                            {importFeedback.warnings.map((w, i) => (
                                                <li key={i}>{w}</li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            )}

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setImportOpen(false)}
                                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={!importFile || importing}
                                    onClick={handleExcelImportSubmit}
                                    className="px-5 py-2 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                                >
                                    {importing ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                                    {importing ? 'Parsing...' : 'Import Coding Questions'}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

export default CodingSectionStudio;
