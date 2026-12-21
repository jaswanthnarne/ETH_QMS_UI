import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
    X,
    Download,
    FileCode2,
    CheckCircle2,
    XCircle,
    MinusCircle,
    Loader2,
    Copy,
    Check,
    ShieldAlert,
    Clock,
    Code2,
    FileText,
    ChevronDown,
    ChevronUp,
    FileJson
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const LANG_EXT = {
    python: 'py',
    python3: 'py',
    javascript: 'js',
    js: 'js',
    java: 'java',
    cpp: 'cpp',
    'c++': 'cpp',
    c: 'c'
};

const AttemptScriptModal = ({ isOpen, onClose, attemptId, kind = 'exam', token }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [script, setScript] = useState(null);
    const [filter, setFilter] = useState('all'); // 'all' | 'coding' | 'mcq' | 'wrong'
    const [downloading, setDownloading] = useState('');
    const [copiedId, setCopiedId] = useState(null);
    const [expandedSolutions, setExpandedSolutions] = useState({});

    useEffect(() => {
        if (!isOpen || !attemptId || !token) return;
        let cancelled = false;

        const load = async () => {
            setLoading(true);
            setError('');
            setScript(null);
            setFilter('all');
            setExpandedSolutions({});
            try {
                const res = await axios.get(
                    `${API}/admin/attempts/${attemptId}/script?kind=${encodeURIComponent(kind)}`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                if (!cancelled && res.data?.success) {
                    setScript(res.data.data);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.response?.data?.error || 'Could not load submission script.');
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [isOpen, attemptId, kind, token]);

    if (!isOpen) return null;

    const handleDownload = async (format = 'pdf') => {
        if (!attemptId || !token || downloading) return;
        try {
            setDownloading(format);
            const res = await axios.get(
                `${API}/admin/attempts/${attemptId}/download?kind=${encodeURIComponent(kind)}&format=${format}`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                    responseType: 'blob'
                }
            );
            const safeRoll = String(script?.student?.rollNumber || 'student').replace(/[^a-zA-Z0-9_-]/g, '_');
            const safeExam = String(script?.examTitle || 'exam').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 36);
            const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = blobUrl;
            link.setAttribute('download', `${safeRoll}_${safeExam}_script.${format}`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(blobUrl);
        } catch (err) {
            console.error('Download failed:', err);
        } finally {
            setDownloading('');
        }
    };

    const handleCopyCode = (qId, code) => {
        navigator.clipboard?.writeText(code || '');
        setCopiedId(qId);
        setTimeout(() => setCopiedId(null), 1600);
    };

    const handleDownloadSingleCode = (item) => {
        const ext = LANG_EXT[String(item.language || 'python').toLowerCase()] || 'txt';
        const safeRoll = String(script?.student?.rollNumber || 'student').replace(/[^a-zA-Z0-9_-]/g, '_');
        const safeTitle = String(item.title || `Q${item.index}`).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32);
        const blob = new Blob([item.writtenCode || '// No code submitted'], { type: 'text/plain;charset=utf-8' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${safeRoll}_${safeTitle}.${ext}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
    };

    const filteredItems = (script?.items || []).filter((item) => {
        if (filter === 'coding') return item.type === 'coding';
        if (filter === 'mcq') return item.type !== 'coding';
        if (filter === 'wrong') return !item.isCorrect;
        return true;
    });

    return (
        <div
            className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6 bg-slate-950/65 backdrop-blur-xs"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
                {/* Sticky Top Header */}
                <div className="px-6 py-4 bg-[#0B192C] text-white flex flex-wrap items-center justify-between gap-4 shrink-0">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-white/15 text-sky-200 text-[10.5px] font-semibold uppercase tracking-wider">
                                {script?.examType || (kind === 'practice' ? 'Practice Script' : 'Exam Script')}
                            </span>
                            {script && (
                                <span
                                    className={`px-2 py-0.5 rounded text-[10.5px] font-semibold uppercase ${
                                        script.result === 'pass'
                                            ? 'bg-emerald-500/20 text-emerald-300'
                                            : 'bg-rose-500/20 text-rose-300'
                                    }`}
                                >
                                    {script.result} · {script.percentage}%
                                </span>
                            )}
                        </div>
                        <h3 className="text-base sm:text-lg font-semibold tracking-tight truncate mt-1">
                            {script?.examTitle || 'Loading Submission Script...'}
                        </h3>
                        {script && (
                            <p className="text-xs text-slate-300 mt-0.5">
                                {script.student.name} ({script.student.rollNumber}) • Submitted{' '}
                                {script.completedAt ? new Date(script.completedAt).toLocaleString('en-IN') : '—'}
                            </p>
                        )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        {script && (
                            <>
                                <button
                                    type="button"
                                    disabled={Boolean(downloading)}
                                    onClick={() => handleDownload('pdf')}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#004AAD] hover:bg-[#1460C7] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                                >
                                    {downloading === 'pdf' ? (
                                        <Loader2 size={14} className="animate-spin" />
                                    ) : (
                                        <Download size={14} />
                                    )}
                                    Download PDF
                                </button>
                                <button
                                    type="button"
                                    disabled={Boolean(downloading)}
                                    onClick={() => handleDownload('json')}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                                    title="Download complete JSON with exact source code"
                                >
                                    {downloading === 'json' ? (
                                        <Loader2 size={14} className="animate-spin" />
                                    ) : (
                                        <FileJson size={14} />
                                    )}
                                    JSON
                                </button>
                            </>
                        )}
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-2 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
                            aria-label="Close submission script"
                        >
                            <X size={18} />
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-[#F8FAFC]">
                    {loading ? (
                        <div className="py-20 flex flex-col items-center justify-center gap-2">
                            <Loader2 size={26} className="animate-spin text-[#004AAD]" />
                            <p className="text-xs text-slate-500">Loading student answers and written source code...</p>
                        </div>
                    ) : error ? (
                        <div className="p-6 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm text-center">
                            {error}
                        </div>
                    ) : script ? (
                        <>
                            {/* Score & Proctoring KPI Strip */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                                <div className="bg-white border border-slate-200 rounded-xl p-4">
                                    <p className="text-[11px] font-medium text-slate-500">Final Score</p>
                                    <p className="text-xl font-bold text-slate-950 font-mono mt-1">
                                        {script.score} / {script.totalMarks}
                                    </p>
                                    <p className="text-[11px] text-slate-500 mt-0.5">{script.percentage}% overall</p>
                                </div>

                                <div className="bg-white border border-slate-200 rounded-xl p-4">
                                    <p className="text-[11px] font-medium text-slate-500">MCQ / Objective</p>
                                    <p className="text-xl font-bold text-slate-950 font-mono mt-1">
                                        {script.summary.mcqCount > 0
                                            ? `${script.summary.mcqCorrect}/${script.summary.mcqCount}`
                                            : '—'}
                                    </p>
                                    <p className="text-[11px] text-slate-500 mt-0.5">
                                        {script.summary.mcqCount > 0
                                            ? `${script.summary.mcqScore}/${script.summary.mcqMax} pts`
                                            : 'No MCQ section'}
                                    </p>
                                </div>

                                <div className="bg-white border border-slate-200 rounded-xl p-4">
                                    <p className="text-[11px] font-medium text-slate-500">Coding Problems</p>
                                    <p className="text-xl font-bold text-[#004AAD] font-mono mt-1">
                                        {script.summary.codingCount > 0
                                            ? `${script.summary.codingPassedFull}/${script.summary.codingCount}`
                                            : '—'}
                                    </p>
                                    <p className="text-[11px] text-slate-500 mt-0.5">
                                        {script.summary.codingCount > 0
                                            ? `${script.summary.codingScore}/${script.summary.codingMax} pts`
                                            : 'No coding section'}
                                    </p>
                                </div>

                                <div className="bg-white border border-slate-200 rounded-xl p-4">
                                    <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                                        <ShieldAlert size={12} className={script.violations.total > 0 ? 'text-amber-600' : 'text-slate-400'} />
                                        Integrity &amp; Time
                                    </p>
                                    <p className="text-xl font-bold text-slate-950 font-mono mt-1">
                                        {script.violations.total} flags
                                    </p>
                                    <p className="text-[11px] text-slate-500 mt-0.5">
                                        Duration: {script.durationText}
                                    </p>
                                </div>
                            </div>

                            {/* Detailed Violation Strip (only if flagged) */}
                            {script.violations.total > 0 && (
                                <div className="px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-wrap items-center gap-x-5 gap-y-1">
                                    <span className="font-semibold">Proctoring Breakdown:</span>
                                    <span>Tab Switches: <b>{script.violations.tabSwitches}</b></span>
                                    <span>Fullscreen Exits: <b>{script.violations.fullScreenExits}</b></span>
                                    <span>Copy Attempts: <b>{script.violations.copyAttempts}</b></span>
                                    <span>Window Blurs: <b>{script.violations.windowBlurs}</b></span>
                                    <span>DevTools: <b>{script.violations.devToolsAttempts}</b></span>
                                </div>
                            )}

                            {/* Filter Pills */}
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-2">
                                    {[
                                        { id: 'all', label: `All (${script.items.length})` },
                                        ...(script.summary.codingCount > 0
                                            ? [{ id: 'coding', label: `Coding (${script.summary.codingCount})` }]
                                            : []),
                                        ...(script.summary.mcqCount > 0
                                            ? [{ id: 'mcq', label: `MCQ / Objective (${script.summary.mcqCount})` }]
                                            : []),
                                        {
                                            id: 'wrong',
                                            label: `Wrong / Skipped (${script.items.filter((i) => !i.isCorrect).length})`
                                        }
                                    ].map((tab) => (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => setFilter(tab.id)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                                                filter === tab.id
                                                    ? 'bg-[#0B192C] text-white'
                                                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                                            }`}
                                        >
                                            {tab.label}
                                        </button>
                                    ))}
                                </div>
                                <span className="text-[11px] font-mono text-slate-400">
                                    IP: {script.ipAddress}
                                </span>
                            </div>

                            {/* Question-by-Question Responses */}
                            <div className="space-y-4">
                                {filteredItems.length === 0 ? (
                                    <div className="p-10 rounded-xl bg-white border border-slate-200 text-center text-xs text-slate-400">
                                        No questions match the selected filter.
                                    </div>
                                ) : (
                                    filteredItems.map((item) => {
                                        const isCoding = item.type === 'coding';
                                        const showRef = Boolean(expandedSolutions[item.questionId]);

                                        return (
                                            <div
                                                key={`${item.questionId}-${item.index}`}
                                                className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs"
                                            >
                                                {/* Question Header */}
                                                <div className="px-5 py-3.5 bg-slate-50/90 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[11px] font-mono font-semibold">
                                                            Q{item.index}
                                                        </span>
                                                        <span
                                                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${
                                                                isCoding
                                                                    ? 'bg-[#004AAD]/10 text-[#004AAD]'
                                                                    : 'bg-slate-200/80 text-slate-700'
                                                            }`}
                                                        >
                                                            {isCoding ? <Code2 size={12} /> : <FileText size={12} />}
                                                            {isCoding
                                                                ? `Coding · ${String(item.language || 'code').toUpperCase()}`
                                                                : String(item.type || 'mcq').replace(/_/g, ' ')}
                                                        </span>
                                                        {item.title && (
                                                            <span className="text-sm font-semibold text-slate-900">
                                                                {item.title}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="flex items-center gap-2.5 text-xs">
                                                        {item.timeSpent > 0 && (
                                                            <span className="inline-flex items-center gap-1 text-slate-500 font-mono">
                                                                <Clock size={12} /> {item.timeSpent}s
                                                            </span>
                                                        )}
                                                        <span
                                                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                                                item.isCorrect
                                                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                                    : item.isSkipped
                                                                    ? 'bg-slate-100 text-slate-600 border border-slate-200'
                                                                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                                                            }`}
                                                        >
                                                            {item.isCorrect ? (
                                                                <CheckCircle2 size={12} />
                                                            ) : item.isSkipped ? (
                                                                <MinusCircle size={12} />
                                                            ) : (
                                                                <XCircle size={12} />
                                                            )}
                                                            {isCoding
                                                                ? `${item.codingEvaluation?.status || 'Evaluated'} (${item.codingEvaluation?.passedCount ?? 0}/${item.codingEvaluation?.totalCount ?? 0})`
                                                                : item.isCorrect
                                                                ? 'Correct'
                                                                : item.isSkipped
                                                                ? 'Skipped'
                                                                : 'Wrong'}
                                                        </span>
                                                        <span className="font-mono font-bold text-slate-800">
                                                            {item.marksObtained}/{item.maxPoints} pts
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Question Body */}
                                                <div className="p-5 space-y-4">
                                                    <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                                                        {item.text}
                                                    </p>

                                                    {isCoding ? (
                                                        <div className="space-y-3">
                                                            {/* Student Written Source Code Box */}
                                                            <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#0B1220]">
                                                                <div className="px-4 py-2.5 bg-[#111B2E] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                                                                    <span className="inline-flex items-center gap-2 font-mono text-sky-300 font-semibold">
                                                                        <FileCode2 size={14} />
                                                                        Student Submitted Code ({String(item.language || 'code').toUpperCase()})
                                                                    </span>
                                                                    <div className="flex items-center gap-2">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleCopyCode(item.questionId, item.writtenCode)}
                                                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-slate-200 text-[11px] font-medium transition cursor-pointer"
                                                                        >
                                                                            {copiedId === item.questionId ? (
                                                                                <>
                                                                                    <Check size={12} className="text-emerald-400" />
                                                                                    Copied
                                                                                </>
                                                                            ) : (
                                                                                <>
                                                                                    <Copy size={12} />
                                                                                    Copy Code
                                                                                </>
                                                                            )}
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleDownloadSingleCode(item)}
                                                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#004AAD] hover:bg-[#1460C7] text-white text-[11px] font-medium transition cursor-pointer"
                                                                        >
                                                                            <Download size={12} />
                                                                            .{LANG_EXT[String(item.language || 'py').toLowerCase()] || 'txt'}
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                                <pre className="p-4 text-xs font-mono leading-6 text-slate-100 overflow-x-auto max-h-[380px] overflow-y-auto">
                                                                    {item.writtenCode?.trim()
                                                                        ? item.writtenCode
                                                                        : '// Student did not submit any code for this problem.'}
                                                                </pre>
                                                            </div>

                                                            {/* Optional Reference Solution Toggle */}
                                                            {item.referenceSolution && (
                                                                <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            setExpandedSolutions((prev) => ({
                                                                                ...prev,
                                                                                [item.questionId]: !prev[item.questionId]
                                                                            }))
                                                                        }
                                                                        className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                                                                    >
                                                                        <span>Reference Solution ({String(item.language || '').toUpperCase()})</span>
                                                                        {showRef ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                                                                    </button>
                                                                    {showRef && (
                                                                        <pre className="p-4 border-t border-slate-200 bg-white text-xs font-mono leading-6 text-slate-800 overflow-x-auto">
                                                                            {item.referenceSolution}
                                                                        </pre>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <div className="space-y-3">
                                                            {/* MCQ Options */}
                                                            {Array.isArray(item.options) && item.options.length > 0 && (
                                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                                    {item.options.map((opt, oIdx) => {
                                                                        const letter = String.fromCharCode(65 + oIdx);
                                                                        const isSelected = item.selectedAnswers.some(
                                                                            (s) =>
                                                                                s.trim().toLowerCase() ===
                                                                                String(opt.text).trim().toLowerCase()
                                                                        );
                                                                        let style = 'bg-slate-50 border-slate-200 text-slate-700';
                                                                        if (opt.isCorrect && isSelected) {
                                                                            style = 'bg-emerald-50 border-emerald-400 text-emerald-900 font-medium';
                                                                        } else if (opt.isCorrect) {
                                                                            style = 'bg-emerald-50/70 border-emerald-300 text-emerald-900';
                                                                        } else if (isSelected) {
                                                                            style = 'bg-rose-50 border-rose-300 text-rose-900 font-medium';
                                                                        }
                                                                        return (
                                                                            <div
                                                                                key={`${item.questionId}-opt-${oIdx}`}
                                                                                className={`px-3.5 py-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${style}`}
                                                                            >
                                                                                <span>
                                                                                    <b className="mr-1.5">{letter}.</b>
                                                                                    {opt.text}
                                                                                </span>
                                                                                <div className="flex items-center gap-1 shrink-0">
                                                                                    {isSelected && (
                                                                                        <span className="px-1.5 py-0.5 rounded bg-slate-900/10 text-[10px] font-semibold">
                                                                                            Selected
                                                                                        </span>
                                                                                    )}
                                                                                    {opt.isCorrect && (
                                                                                        <CheckCircle2 size={14} className="text-emerald-600" />
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </div>
                                                            )}

                                                            {/* Explicit Written Answer vs Correct Answer Summary */}
                                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                                                                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                                                                    <span className="block text-[10px] font-semibold uppercase text-slate-400">
                                                                        What Student Wrote / Selected
                                                                    </span>
                                                                    <p className="font-semibold text-slate-900 mt-1">
                                                                        {item.selectedAnswers.length > 0
                                                                            ? item.selectedAnswers.join(', ')
                                                                            : 'No Answer / Skipped'}
                                                                    </p>
                                                                </div>
                                                                <div className="p-3 rounded-lg bg-emerald-50/60 border border-emerald-200">
                                                                    <span className="block text-[10px] font-semibold uppercase text-emerald-700">
                                                                        Correct Answer
                                                                    </span>
                                                                    <p className="font-semibold text-emerald-900 mt-1">
                                                                        {item.correctAnswers.length > 0
                                                                            ? item.correctAnswers.join(', ')
                                                                            : '—'}
                                                                    </p>
                                                                </div>
                                                            </div>

                                                            {item.explanation && (
                                                                <p className="text-xs text-slate-600 bg-sky-50/70 border border-sky-200/80 rounded-lg px-3.5 py-2.5">
                                                                    <b className="text-slate-800">Explanation:</b> {item.explanation}
                                                                </p>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </>
                    ) : null}
                </div>
            </div>
        </div>
    );
};

export default AttemptScriptModal;
