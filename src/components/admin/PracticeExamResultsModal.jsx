import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
    X,
    Search,
    Download,
    RefreshCw,
    Loader2,
    BarChart3,
    Users,
    CheckCircle2,
    XCircle,
    Eye,
    ArrowLeft,
    Clock,
    ShieldAlert,
    BookOpen,
    Layers
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const formatDuration = (secs = 0) => {
    const s = Math.max(0, Math.round(Number(secs) || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    if (m === 0) return `${rem}s`;
    return `${m}m ${rem}s`;
};

const formatAnswerValue = (val) => {
    if (val === null || val === undefined || val === '') return '—';
    if (Array.isArray(val)) return val.join(', ');
    if (typeof val === 'object') {
        if (val.code !== undefined) {
            return `[${val.language || 'code'}]\n${val.code}`;
        }
        return JSON.stringify(val);
    }
    return String(val);
};

const PracticeExamResultsModal = ({
    isOpen,
    onClose,
    token,
    exam = null,
    category = null,
    collegeId = '',
    isTrainer = false
}) => {
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [error, setError] = useState('');
    const [rows, setRows] = useState([]);
    const [availableBatches, setAvailableBatches] = useState([]);
    const [summary, setSummary] = useState({
        totalAttempts: 0,
        uniqueStudents: 0,
        passedCount: 0,
        failedCount: 0,
        passRate: 0,
        avgPercentage: 0,
        highestPercentage: 0
    });

    const [batchFilter, setBatchFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    // Script Review State
    const [reviewAttempt, setReviewAttempt] = useState(null);
    const [loadingReview, setLoadingReview] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setBatchFilter('all');
            setStatusFilter('all');
            setSearch('');
            setDebouncedSearch('');
            setReviewAttempt(null);
            setError('');
        }
    }, [isOpen, exam?._id, category?._id]);

    useEffect(() => {
        const t = setTimeout(() => setDebouncedSearch(search), 250);
        return () => clearTimeout(t);
    }, [search]);

    const fetchResults = useCallback(async () => {
        if (!isOpen || !token) return;
        try {
            setLoading(true);
            setError('');
            const params = new URLSearchParams();
            if (batchFilter && batchFilter !== 'all') params.set('batchId', batchFilter);
            if (statusFilter && statusFilter !== 'all') params.set('status', statusFilter);
            if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
            if (!exam && category?._id) params.set('categoryId', category._id);
            if (!isTrainer && collegeId) params.set('collegeId', collegeId);

            const endpoint = exam?._id
                ? `${API_BASE}/practice-exams/admin/exams/${exam._id}/results?${params.toString()}`
                : `${API_BASE}/practice-exams/admin/results?${params.toString()}`;

            const res = await axios.get(endpoint, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data?.success) {
                setRows(res.data.data || []);
                setAvailableBatches(res.data.availableBatches || []);
                setSummary(
                    res.data.summary || {
                        totalAttempts: 0,
                        uniqueStudents: 0,
                        passedCount: 0,
                        failedCount: 0,
                        passRate: 0,
                        avgPercentage: 0,
                        highestPercentage: 0
                    }
                );
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load practice exam results.');
        } finally {
            setLoading(false);
        }
    }, [isOpen, token, exam?._id, category?._id, batchFilter, statusFilter, debouncedSearch, collegeId, isTrainer]);

    useEffect(() => {
        fetchResults();
    }, [fetchResults]);

    const handleExportCsv = async () => {
        if (exporting || rows.length === 0) return;
        try {
            setExporting(true);
            const params = new URLSearchParams();
            if (exam?._id) params.set('examId', exam._id);
            if (!exam && category?._id) params.set('categoryId', category._id);
            if (batchFilter && batchFilter !== 'all') params.set('batchId', batchFilter);
            if (statusFilter && statusFilter !== 'all') params.set('status', statusFilter);
            if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
            if (!isTrainer && collegeId) params.set('collegeId', collegeId);

            const res = await axios.get(`${API_BASE}/practice-exams/admin/results/export?${params.toString()}`, {
                headers: { Authorization: `Bearer ${token}` },
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const a = document.createElement('a');
            a.href = url;
            const safeName = (exam?.title || category?.name || 'Practice_Exam_Results')
                .replace(/[^a-zA-Z0-9_-]+/g, '_')
                .slice(0, 60);
            a.download = `${safeName}_Results.csv`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            console.error('Export practice results failed:', err);
        } finally {
            setExporting(false);
        }
    };

    const handleOpenReview = async (attemptId) => {
        try {
            setLoadingReview(true);
            const res = await axios.get(`${API_BASE}/practice-exams/attempts/${attemptId}/review`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data?.success) {
                setReviewAttempt(res.data.attempt);
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Could not load student attempt details.');
        } finally {
            setLoadingReview(false);
        }
    };

    if (!isOpen) return null;

    const modalTitle = exam
        ? `${exam.title} — Results`
        : category
        ? `${category.name} — Batch Practice Results`
        : isTrainer
        ? 'My Batches — Practice Exam Results'
        : 'All Practice Exam Results';

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 sm:p-6">
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={onClose} />
            <div className="relative z-10 bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden">
                {/* Header */}
                <div className="px-6 py-5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-4 shrink-0">
                    <div className="flex items-center gap-3.5 min-w-0">
                        {reviewAttempt ? (
                            <button
                                type="button"
                                onClick={() => setReviewAttempt(null)}
                                className="p-2 rounded-xl border border-slate-200 bg-white hover:border-[#5899B5] text-slate-600 cursor-pointer shrink-0"
                                title="Back to Results Table"
                            >
                                <ArrowLeft size={16} />
                            </button>
                        ) : (
                            <div className="w-11 h-11 rounded-xl bg-sky-50 border border-sky-200 text-[#3D7690] flex items-center justify-center shrink-0">
                                <BarChart3 size={20} />
                            </div>
                        )}
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                                    {reviewAttempt
                                        ? `${reviewAttempt.studentId?.name || 'Student'} — Attempt #${reviewAttempt.attemptNumber || 1} Script`
                                        : modalTitle}
                                </h2>
                                {isTrainer && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-[#3D7690] text-[11px] font-semibold">
                                        <Users size={11} />
                                        Your Assigned Batches Only ({availableBatches.length})
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5 truncate">
                                {reviewAttempt
                                    ? `${reviewAttempt.practiceExamId?.title || 'Practice Exam'} · Roll: ${reviewAttempt.studentId?.rollNumber || '—'} · Batch: ${reviewAttempt.batchId?.batchName || '—'}`
                                    : isTrainer
                                    ? 'Viewing practice exam attempts strictly limited to students in your assigned batches.'
                                    : 'Inspect student scores, pass rates, attempt scripts, and export results to CSV.'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 cursor-pointer shrink-0"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 overflow-y-auto flex-1 space-y-5 bg-white">
                    {error && (
                        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                            <ShieldAlert size={15} className="shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {loadingReview ? (
                        <div className="py-20 flex flex-col items-center justify-center gap-2 text-slate-500">
                            <Loader2 size={24} className="animate-spin text-[#5899B5]" />
                            <span className="text-xs">Loading student answer script...</span>
                        </div>
                    ) : reviewAttempt ? (
                        /* ATTEMPT SCRIPT REVIEW VIEW */
                        <div className="space-y-5">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="text-[11px] font-medium text-slate-500">Score</div>
                                    <div className="text-lg font-bold text-slate-900 mt-1">
                                        {reviewAttempt.score} / {reviewAttempt.totalMarks}
                                    </div>
                                </div>
                                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="text-[11px] font-medium text-slate-500">Percentage</div>
                                    <div className={`text-lg font-bold mt-1 ${reviewAttempt.passed ? 'text-emerald-700' : 'text-rose-600'}`}>
                                        {reviewAttempt.percentage}% · {reviewAttempt.passed ? 'Passed' : 'Needs Improvement'}
                                    </div>
                                </div>
                                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="text-[11px] font-medium text-slate-500">Accuracy Breakdown</div>
                                    <div className="text-xs font-semibold text-slate-700 mt-1.5 flex items-center gap-2.5">
                                        <span className="text-emerald-700">{reviewAttempt.correctCount} Correct</span>
                                        <span className="text-rose-600">{reviewAttempt.wrongCount} Wrong</span>
                                        <span className="text-slate-500">{reviewAttempt.skippedCount} Skipped</span>
                                    </div>
                                </div>
                                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="text-[11px] font-medium text-slate-500">Time &amp; Proctoring</div>
                                    <div className="text-xs font-semibold text-slate-700 mt-1.5 flex items-center gap-2">
                                        <Clock size={13} className="text-[#5899B5]" />
                                        {formatDuration(reviewAttempt.timeTakenSeconds)}
                                        <span className="text-slate-400">·</span>
                                        <span>{reviewAttempt.violations?.totalViolations || 0} flags</span>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-3">
                                {(reviewAttempt.answers || []).map((ans, idx) => (
                                    <div
                                        key={`${ans.questionId}-${idx}`}
                                        className={`p-4 rounded-xl border ${
                                            ans.isCorrect
                                                ? 'border-emerald-200 bg-emerald-50/30'
                                                : ans.isSkipped
                                                ? 'border-slate-200 bg-slate-50/60'
                                                : 'border-rose-200 bg-rose-50/30'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="space-y-1 flex-1 min-w-0">
                                                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                                    <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-semibold text-slate-700">
                                                        Q{idx + 1}
                                                    </span>
                                                    <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-[#3D7690] font-medium uppercase">
                                                        {ans.questionType || 'MCQ'}
                                                    </span>
                                                    <span
                                                        className={`font-semibold ${
                                                            ans.isCorrect
                                                                ? 'text-emerald-700'
                                                                : ans.isSkipped
                                                                ? 'text-slate-500'
                                                                : 'text-rose-600'
                                                        }`}
                                                    >
                                                        {ans.isCorrect ? 'Correct' : ans.isSkipped ? 'Skipped' : 'Incorrect'} ({ans.marksObtained} / {ans.maxPoints} marks)
                                                    </span>
                                                </div>
                                                <p className="text-sm font-medium text-slate-900 whitespace-pre-wrap pt-1">
                                                    {ans.questionText}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 text-xs">
                                            <div className="p-3 rounded-lg bg-white border border-slate-200">
                                                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 mb-1">
                                                    Student Answer
                                                </div>
                                                <pre className="font-mono text-xs text-slate-800 whitespace-pre-wrap break-words">
                                                    {formatAnswerValue(ans.selectedAnswer)}
                                                </pre>
                                            </div>
                                            <div className="p-3 rounded-lg bg-white border border-slate-200">
                                                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 mb-1">
                                                    Correct Answer
                                                </div>
                                                <pre className="font-mono text-xs text-emerald-700 whitespace-pre-wrap break-words">
                                                    {ans.correctAnswerDisplay || '—'}
                                                </pre>
                                            </div>
                                        </div>

                                        {ans.explanation && (
                                            <p className="text-xs text-slate-600 mt-2.5 pt-2.5 border-t border-slate-200/70">
                                                <span className="font-semibold text-slate-700">Explanation: </span>
                                                {ans.explanation}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        /* RESULTS SUMMARY + FILTERS + TABLE */
                        <>
                            {/* KPI Summary Strip */}
                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                        Total Attempts
                                    </div>
                                    <div className="text-2xl font-bold text-slate-900 mt-1">
                                        {summary.totalAttempts}
                                    </div>
                                    <div className="text-[11px] text-slate-500 mt-0.5">
                                        Across {summary.uniqueStudents} unique student{summary.uniqueStudents === 1 ? '' : 's'}
                                    </div>
                                </div>

                                <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200">
                                    <div className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                                        Passed
                                    </div>
                                    <div className="text-2xl font-bold text-emerald-800 mt-1">
                                        {summary.passedCount}
                                        <span className="text-sm font-semibold ml-1.5 text-emerald-600">
                                            ({summary.passRate}%)
                                        </span>
                                    </div>
                                    <div className="text-[11px] text-emerald-700/80 mt-0.5">
                                        {summary.failedCount} need improvement
                                    </div>
                                </div>

                                <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200">
                                    <div className="text-[11px] font-semibold uppercase tracking-wide text-[#3D7690]">
                                        Average Score
                                    </div>
                                    <div className="text-2xl font-bold text-[#3D7690] mt-1">
                                        {summary.avgPercentage}%
                                    </div>
                                    <div className="text-[11px] text-slate-500 mt-0.5">
                                        Highest: {summary.highestPercentage}%
                                    </div>
                                </div>

                                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                        {isTrainer ? 'My Assigned Batches' : 'Batches in Scope'}
                                    </div>
                                    <div className="text-2xl font-bold text-slate-900 mt-1">
                                        {availableBatches.length}
                                    </div>
                                    <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                                        {availableBatches.length > 0
                                            ? availableBatches.map((b) => b.batchName).slice(0, 2).join(', ') +
                                              (availableBatches.length > 2 ? ` +${availableBatches.length - 2}` : '')
                                            : 'No batches assigned'}
                                    </div>
                                </div>
                            </div>

                            {/* Filter Toolbar */}
                            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-2.5 flex-1">
                                    <div className="relative flex-1 min-w-[210px]">
                                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                        <input
                                            type="text"
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                            placeholder="Search student name, roll no, exam, or batch..."
                                            className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:border-[#5899B5] outline-none"
                                        />
                                    </div>

                                    <select
                                        value={batchFilter}
                                        onChange={(e) => setBatchFilter(e.target.value)}
                                        className="h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 focus:border-[#5899B5] outline-none cursor-pointer"
                                    >
                                        <option value="all">
                                            {isTrainer
                                                ? `All My Batches (${availableBatches.length})`
                                                : `All Batches (${availableBatches.length})`}
                                        </option>
                                        {availableBatches.map((b) => (
                                            <option key={b._id} value={b._id}>
                                                {b.batchName}
                                                {b.department ? ` · ${b.department}` : ''}
                                            </option>
                                        ))}
                                    </select>

                                    <select
                                        value={statusFilter}
                                        onChange={(e) => setStatusFilter(e.target.value)}
                                        className="h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 focus:border-[#5899B5] outline-none cursor-pointer"
                                    >
                                        <option value="all">All Status</option>
                                        <option value="passed">Passed Only</option>
                                        <option value="failed">Needs Improvement</option>
                                    </select>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    <button
                                        type="button"
                                        onClick={fetchResults}
                                        className="h-10 inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                                    >
                                        <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
                                        Refresh
                                    </button>
                                    <button
                                        type="button"
                                        disabled={exporting || rows.length === 0}
                                        onClick={handleExportCsv}
                                        className="h-10 inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                                    >
                                        {exporting ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                                        Export CSV
                                    </button>
                                </div>
                            </div>

                            {/* Table */}
                            {loading ? (
                                <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-500">
                                    <Loader2 size={22} className="animate-spin text-[#5899B5]" />
                                    <span className="text-xs">Loading practice exam results...</span>
                                </div>
                            ) : rows.length === 0 ? (
                                <div className="p-12 rounded-xl border border-dashed border-slate-300 bg-slate-50/50 text-center space-y-1.5">
                                    <BookOpen size={24} className="mx-auto text-slate-300" />
                                    <p className="text-sm font-semibold text-slate-700">No practice exam attempts found</p>
                                    <p className="text-xs text-slate-500">
                                        {isTrainer && availableBatches.length === 0
                                            ? 'No batches are currently assigned to your trainer profile.'
                                            : 'Attempts submitted by students in your scoped batches will appear here automatically.'}
                                    </p>
                                </div>
                            ) : (
                                <div className="border border-slate-200 rounded-xl overflow-x-auto">
                                    <table className="w-full text-left text-xs min-w-[760px]">
                                        <thead>
                                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                                                <th className="px-4 py-3 font-semibold">Student</th>
                                                <th className="px-4 py-3 font-semibold">Batch</th>
                                                {!exam && <th className="px-4 py-3 font-semibold">Practice Exam</th>}
                                                <th className="px-4 py-3 font-semibold">Score</th>
                                                <th className="px-4 py-3 font-semibold">Breakdown</th>
                                                <th className="px-4 py-3 font-semibold">Status</th>
                                                <th className="px-4 py-3 font-semibold">Completed</th>
                                                <th className="px-4 py-3 font-semibold text-right">Script</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {rows.map((r) => (
                                                <tr key={r._id} className="hover:bg-slate-50/70">
                                                    <td className="px-4 py-3.5">
                                                        <div className="font-semibold text-slate-900">{r.studentName}</div>
                                                        <div className="text-[11px] font-mono text-slate-400">{r.rollNumber}</div>
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-sky-50 border border-sky-200 text-[#3D7690] font-semibold text-[11px]">
                                                            {r.batchName}
                                                        </span>
                                                    </td>
                                                    {!exam && (
                                                        <td className="px-4 py-3.5">
                                                            <div className="font-medium text-slate-800">{r.examTitle}</div>
                                                            <div className="text-[11px] text-slate-400 flex items-center gap-1">
                                                                <Layers size={10} /> {r.categoryName} · Try #{r.attemptNumber}
                                                            </div>
                                                        </td>
                                                    )}
                                                    <td className="px-4 py-3.5">
                                                        <div className="font-bold text-slate-900">
                                                            {r.score} / {r.totalMarks}
                                                        </div>
                                                        <div className="text-[11px] font-semibold text-[#3D7690]">
                                                            {r.percentage}%
                                                            {exam ? ` · Try #${r.attemptNumber}` : ''}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <div className="flex items-center gap-2 text-[11px] font-medium">
                                                            <span className="text-emerald-700">{r.correctCount}C</span>
                                                            <span className="text-rose-600">{r.wrongCount}W</span>
                                                            <span className="text-slate-400">{r.skippedCount}S</span>
                                                        </div>
                                                        <div className="text-[10px] text-slate-400 mt-0.5">
                                                            {formatDuration(r.timeTakenSeconds)}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        {r.passed ? (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold text-[11px]">
                                                                <CheckCircle2 size={11} /> Passed
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-[11px]">
                                                                <XCircle size={11} /> Needs Work
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3.5 text-[11px] font-mono text-slate-500 whitespace-nowrap">
                                                        {r.completedAt
                                                            ? new Date(r.completedAt).toLocaleString('en-IN', {
                                                                  day: '2-digit',
                                                                  month: 'short',
                                                                  hour: '2-digit',
                                                                  minute: '2-digit'
                                                              })
                                                            : '—'}
                                                    </td>
                                                    <td className="px-4 py-3.5 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleOpenReview(r._id)}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-[#5899B5] text-[#3D7690] hover:text-white border border-sky-200 text-[11px] font-semibold transition cursor-pointer"
                                                        >
                                                            <Eye size={12} /> View
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between shrink-0">
                    <span className="text-xs text-slate-400">
                        {isTrainer
                            ? 'Results are strictly scoped to students enrolled in your assigned batches.'
                            : 'Showing up to 500 most recent practice exam attempts matching your filters.'}
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PracticeExamResultsModal;
