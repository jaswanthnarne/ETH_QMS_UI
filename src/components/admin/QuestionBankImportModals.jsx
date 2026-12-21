import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
    X,
    Upload,
    Download,
    FileSpreadsheet,
    Loader2,
    CheckCircle2,
    AlertTriangle,
    Building2,
    Search,
    CheckSquare,
    Square,
    Code2,
    Layers
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/* ───────────────────────── 1. Excel Upload & Template Modal ───────────────────────── */

export const QuestionBankExcelModal = ({
    isOpen,
    onClose,
    onImported,
    token,
    colleges = [],
    courses = [],
    defaultCollegeId = '',
    defaultCourseId = '',
    isCollegeAdmin = false
}) => {
    const [includeProgramming, setIncludeProgramming] = useState(false);
    const [collegeId, setCollegeId] = useState(defaultCollegeId || '');
    const [courseId, setCourseId] = useState(defaultCourseId || '');
    const [defaultModuleNumber, setDefaultModuleNumber] = useState(1);
    const [modules, setModules] = useState([]);
    const [file, setFile] = useState(null);
    const [downloading, setDownloading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!isOpen) return;
        setCollegeId(defaultCollegeId || colleges[0]?._id || '');
        setCourseId(defaultCourseId || courses[0]?._id || '');
        setFile(null);
        setResult(null);
        setError('');
    }, [isOpen, defaultCollegeId, defaultCourseId, colleges, courses]);

    useEffect(() => {
        if (!isOpen || !courseId || !token) {
            setModules([]);
            return;
        }
        axios
            .get(`${API}/question-bank/course-modules/${courseId}`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then((res) => {
                const list = res.data?.data?.modules || [];
                setModules(list);
                setDefaultModuleNumber(1);
            })
            .catch(() => setModules([]));
    }, [isOpen, courseId, token]);

    if (!isOpen) return null;

    const handleDownloadTemplate = async () => {
        setDownloading(true);
        try {
            const params = new URLSearchParams();
            if (courseId) params.set('courseId', courseId);
            params.set('includeProgramming', includeProgramming ? 'true' : 'false');
            const res = await axios.get(`${API}/question-bank/template/unified?${params.toString()}`, {
                headers: { Authorization: `Bearer ${token}` },
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const a = document.createElement('a');
            a.href = url;
            a.download = includeProgramming
                ? 'QuestionBank_AllModules_WithProgramming.xlsx'
                : 'QuestionBank_AllModules_Template.xlsx';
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

    const handleUpload = async (e) => {
        e.preventDefault();
        setError('');
        setResult(null);

        if (!collegeId && !isCollegeAdmin) {
            setError('Please select a target college.');
            return;
        }
        if (!courseId) {
            setError('Please select a target course.');
            return;
        }
        if (!file) {
            setError('Please select an .xlsx Excel file to upload.');
            return;
        }

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('courseId', courseId);
            formData.append('defaultModuleNumber', String(defaultModuleNumber));
            if (collegeId) formData.append('collegeId', collegeId);

            const res = await axios.post(`${API}/question-bank/import-excel`, formData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            setResult(res.data);
            setFile(null);
            onImported?.();
        } catch (err) {
            setError(err.response?.data?.error || 'Excel import failed.');
            if (err.response?.data?.errors) {
                setResult({ insertedCount: 0, errors: err.response.data.errors });
            }
        } finally {
            setUploading(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <form
                onSubmit={handleUpload}
                className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                            <FileSpreadsheet size={18} />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-slate-900">Excel Bulk Upload &amp; Templates</h3>
                            <p className="text-xs text-slate-500">
                                Download the official template and bulk upload Objective or Programming questions.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="p-6 space-y-5 overflow-y-auto">
                    {/* Unified All-Modules Single-Sheet Toggle for Programming */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="max-w-md">
                            <p className="text-xs font-bold text-slate-900">
                                Single-Sheet All-Modules Template ({modules.length || 1} Modules)
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                                {includeProgramming
                                    ? 'Programming columns (Description, Input/Output Format, Constraints, Example, Public & Private Test Cases, Languages, Sample Code) are included in the SAME sheet.'
                                    : 'Click "+ Add Programming" to include Programming questions right inside the same Excel sheet.'}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                setIncludeProgramming((p) => !p);
                                setResult(null);
                                setError('');
                            }}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                                includeProgramming
                                    ? 'bg-[#5899B5] text-white border-[#5899B5]'
                                    : 'bg-white text-slate-700 border-slate-300 hover:border-[#5899B5] hover:text-[#3D7690]'
                            }`}
                        >
                            <Code2 size={14} />
                            {includeProgramming ? 'Programming Added (Same Sheet)' : '+ Add Programming'}
                        </button>
                    </div>

                    {/* College, Course, Default Module */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                        {!isCollegeAdmin && (
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1.5">College *</label>
                                <select
                                    value={collegeId}
                                    onChange={(e) => setCollegeId(e.target.value)}
                                    className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium"
                                >
                                    <option value="">Select College...</option>
                                    {colleges.map((c) => (
                                        <option key={c._id} value={c._id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Course *</label>
                            <select
                                value={courseId}
                                onChange={(e) => setCourseId(e.target.value)}
                                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium"
                            >
                                <option value="">Select Course...</option>
                                {courses.map((c) => (
                                    <option key={c._id} value={c._id}>
                                        {c.name} ({c.code})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                Default Module ({modules.length || 0})
                            </label>
                            <select
                                value={defaultModuleNumber}
                                onChange={(e) => setDefaultModuleNumber(Number(e.target.value))}
                                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium"
                            >
                                {(modules.length > 0 ? modules : [{ moduleNumber: 1, label: 'Module 1' }]).map((m) => (
                                    <option key={m.moduleNumber} value={m.moduleNumber}>
                                        {m.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Step 1: Download Template */}
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <p className="text-xs font-bold text-slate-900">
                                Step 1: Download {includeProgramming ? 'All-Modules + Programming' : 'All-Modules'} Template
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                                Single &ldquo;Questions&rdquo; sheet pre-populated for all modules of your selected course.
                            </p>
                        </div>
                        <button
                            type="button"
                            disabled={downloading}
                            onClick={handleDownloadTemplate}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-300 hover:border-[#5899B5] text-xs font-semibold text-slate-700 hover:text-[#3D7690] cursor-pointer"
                        >
                            {downloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                            Download .xlsx Template
                        </button>
                    </div>

                    {/* Step 2: File Picker */}
                    <div className="space-y-2">
                        <label className="block text-xs font-bold text-slate-800">
                            Step 2: Upload Filled Excel File (.xlsx)
                        </label>
                        <label className="flex flex-col items-center justify-center p-6 rounded-xl border-2 border-dashed border-slate-300 hover:border-[#5899B5] bg-slate-50/70 cursor-pointer transition">
                            <Upload size={22} className="text-[#5899B5] mb-2" />
                            <span className="text-xs font-semibold text-slate-800">
                                {file ? file.name : 'Click to choose an .xlsx Excel workbook'}
                            </span>
                            <span className="text-[11px] text-slate-400 mt-0.5">
                                Maximum file size: 15 MB
                            </span>
                            <input
                                type="file"
                                accept=".xlsx,.xls"
                                onChange={(e) => setFile(e.target.files?.[0] || null)}
                                className="hidden"
                            />
                        </label>
                    </div>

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
                                <span>{result.message || `Imported ${result.insertedCount} question(s).`}</span>
                            </div>
                            {Array.isArray(result.errors) && result.errors.length > 0 && (
                                <ul className="list-disc pl-5 text-amber-800 space-y-0.5">
                                    {result.errors.map((errMsg, idx) => (
                                        <li key={idx}>{errMsg}</li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 cursor-pointer"
                    >
                        Close
                    </button>
                    <button
                        type="submit"
                        disabled={uploading || !file}
                        className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                        {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                        {uploading ? 'Importing...' : 'Upload & Import'}
                    </button>
                </div>
            </form>
        </div>
    );
};

/* ───────────────────────── 2. Cross-College Import Modal (OPS Admin & Admin) ───────────────────────── */

export const CrossCollegeImportModal = ({
    isOpen,
    onClose,
    onImported,
    token,
    colleges = [],
    courses = [],
    defaultTargetCollegeId = '',
    isCollegeAdmin = false
}) => {
    const [sourceColleges, setSourceColleges] = useState([]);
    const [sourceCollegeId, setSourceCollegeId] = useState('');
    const [targetCollegeId, setTargetCollegeId] = useState(defaultTargetCollegeId || '');
    const [filterCourseId, setFilterCourseId] = useState('');
    const [filterCategory, setFilterCategory] = useState('all');
    const [search, setSearch] = useState('');
    const [targetCourseId, setTargetCourseId] = useState('');

    const [previewQuestions, setPreviewQuestions] = useState([]);
    const [totalAvailable, setTotalAvailable] = useState(0);
    const [selectedIds, setSelectedIds] = useState([]);
    const [loading, setLoading] = useState(false);
    const [importing, setImporting] = useState(false);
    const [feedback, setFeedback] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!isOpen) return;
        setTargetCollegeId(defaultTargetCollegeId || colleges[0]?._id || '');
        setSourceCollegeId('');
        setSelectedIds([]);
        setFeedback(null);
        setError('');
    }, [isOpen, defaultTargetCollegeId, colleges]);

    const loadPreview = useCallback(async () => {
        if (!isOpen || !token) return;
        setLoading(true);
        setError('');
        try {
            const params = new URLSearchParams();
            if (sourceCollegeId) params.set('sourceCollegeId', sourceCollegeId);
            if (targetCollegeId) params.set('excludeCollegeId', targetCollegeId);
            if (filterCourseId) params.set('courseId', filterCourseId);
            if (filterCategory !== 'all') params.set('category', filterCategory);
            if (search.trim()) params.set('search', search.trim());

            const res = await axios.get(`${API}/question-bank/cross-college/preview?${params.toString()}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data?.success) {
                setSourceColleges(res.data.colleges || []);
                setPreviewQuestions(res.data.data || []);
                setTotalAvailable(res.data.totalCount || 0);
                setSelectedIds([]);
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Could not load source college bank.');
        } finally {
            setLoading(false);
        }
    }, [isOpen, token, sourceCollegeId, targetCollegeId, filterCourseId, filterCategory, search]);

    useEffect(() => {
        const t = setTimeout(() => {
            loadPreview();
        }, 200);
        return () => clearTimeout(t);
    }, [loadPreview]);

    if (!isOpen) return null;

    const toggleSelectAll = () => {
        if (selectedIds.length === previewQuestions.length) {
            setSelectedIds([]);
        } else {
            setSelectedIds(previewQuestions.map((q) => q._id));
        }
    };

    const toggleOne = (id) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const handleImport = async (importAllMatching = false) => {
        setError('');
        setFeedback(null);
        if (!sourceCollegeId) {
            setError('Please select a Source College first.');
            return;
        }
        if (!targetCollegeId && !isCollegeAdmin) {
            setError('Please select a Target College.');
            return;
        }
        if (!importAllMatching && selectedIds.length === 0) {
            setError('Select at least one question or click "Import All Matching".');
            return;
        }

        setImporting(true);
        try {
            const res = await axios.post(
                `${API}/question-bank/cross-college/import`,
                {
                    sourceCollegeId,
                    targetCollegeId,
                    targetCourseId: targetCourseId || undefined,
                    questionIds: selectedIds,
                    importAllMatching,
                    courseId: filterCourseId || undefined,
                    category: filterCategory
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setFeedback(res.data?.message || 'Questions imported successfully.');
            setSelectedIds([]);
            onImported?.();
        } catch (err) {
            setError(err.response?.data?.error || 'Import from college failed.');
        } finally {
            setImporting(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/60 backdrop-blur-xs"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-[#5899B5]/10 border border-[#5899B5]/30 text-[#3D7690] flex items-center justify-center">
                            <Building2 size={18} />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-slate-900">Import Question Bank from Another College</h3>
                            <p className="text-xs text-slate-500">
                                Clone MCQ, MCA, FIB, Numeric, and Programming questions from any partner college into your bank.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="p-6 space-y-4 overflow-y-auto flex-1">
                    {/* Source -> Target Selection */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 p-4 rounded-xl bg-slate-50 border border-slate-200">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Source College (Import From) *
                            </label>
                            <select
                                value={sourceCollegeId}
                                onChange={(e) => setSourceCollegeId(e.target.value)}
                                className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-medium"
                            >
                                <option value="">Choose source college...</option>
                                {sourceColleges.map((c) => (
                                    <option key={c._id} value={c._id}>
                                        {c.name} ({c.code}) — {c.questionCount} Qs
                                    </option>
                                ))}
                            </select>
                        </div>

                        {!isCollegeAdmin && (
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                    Target College (Import Into) *
                                </label>
                                <select
                                    value={targetCollegeId}
                                    onChange={(e) => setTargetCollegeId(e.target.value)}
                                    className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-medium"
                                >
                                    <option value="">Choose target college...</option>
                                    {colleges.map((c) => (
                                        <option key={c._id} value={c._id}>
                                            {c.name} ({c.code})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                Target Course Override (Optional)
                            </label>
                            <select
                                value={targetCourseId}
                                onChange={(e) => setTargetCourseId(e.target.value)}
                                className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-medium"
                            >
                                <option value="">Keep original course</option>
                                {courses.map((c) => (
                                    <option key={c._id} value={c._id}>
                                        {c.name} ({c.code})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Source Filters */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="relative">
                            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search questions in source college..."
                                className="w-full h-9 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs outline-none focus:bg-white focus:border-[#5899B5]"
                            />
                        </div>
                        <select
                            value={filterCourseId}
                            onChange={(e) => setFilterCourseId(e.target.value)}
                            className="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium"
                        >
                            <option value="">All Courses in Source</option>
                            {courses.map((c) => (
                                <option key={c._id} value={c._id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                        <select
                            value={filterCategory}
                            onChange={(e) => setFilterCategory(e.target.value)}
                            className="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium"
                        >
                            <option value="all">All Categories</option>
                            <option value="sca">SCA / MCQ</option>
                            <option value="mca">MCA (Multiple Correct)</option>
                            <option value="fib">FIB (Fill in the Blank)</option>
                            <option value="numeric">Numeric</option>
                            <option value="true_false">True / False</option>
                            <option value="coding">Programming</option>
                        </select>
                    </div>

                    {error && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                            {error}
                        </div>
                    )}
                    {feedback && (
                        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
                            <CheckCircle2 size={15} />
                            {feedback}
                        </div>
                    )}

                    {/* Preview Table */}
                    {!sourceCollegeId ? (
                        <div className="p-12 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center text-xs text-slate-500">
                            Select a <b>Source College</b> above to browse its Question Bank and choose questions to import.
                        </div>
                    ) : loading ? (
                        <div className="py-12 flex justify-center">
                            <Loader2 size={24} className="animate-spin text-[#5899B5]" />
                        </div>
                    ) : previewQuestions.length === 0 ? (
                        <div className="p-10 rounded-xl border border-slate-200 bg-slate-50 text-center text-xs text-slate-500">
                            No questions found in the selected college for these filters.
                        </div>
                    ) : (
                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between text-xs">
                                <button
                                    type="button"
                                    onClick={toggleSelectAll}
                                    className="inline-flex items-center gap-1.5 font-semibold text-[#3D7690] cursor-pointer"
                                >
                                    {selectedIds.length === previewQuestions.length ? (
                                        <CheckSquare size={15} />
                                    ) : (
                                        <Square size={15} />
                                    )}
                                    {selectedIds.length === previewQuestions.length
                                        ? 'Deselect All'
                                        : `Select All (${previewQuestions.length})`}
                                </button>
                                <span className="text-slate-500">
                                    Showing {previewQuestions.length} of {totalAvailable} matching question(s)
                                </span>
                            </div>

                            <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-[320px] overflow-y-auto">
                                {previewQuestions.map((q) => {
                                    const checked = selectedIds.includes(q._id);
                                    return (
                                        <div
                                            key={q._id}
                                            onClick={() => toggleOne(q._id)}
                                            className={`px-4 py-3 flex items-start gap-3 cursor-pointer transition ${
                                                checked ? 'bg-[#5899B5]/10' : 'bg-white hover:bg-slate-50'
                                            }`}
                                        >
                                            <div className="pt-0.5 text-[#5899B5]">
                                                {checked ? <CheckSquare size={16} /> : <Square size={16} className="text-slate-300" />}
                                            </div>
                                            <div className="min-w-0 flex-1 space-y-1">
                                                <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                                                    <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 font-semibold uppercase">
                                                        {q.type === 'coding' ? 'Programming' : q.type.replace(/_/g, ' ')}
                                                    </span>
                                                    <span className="px-2 py-0.5 rounded bg-[#5899B5]/10 text-[#2F637A] font-semibold inline-flex items-center gap-1">
                                                        <Layers size={10} /> {q.moduleName || `Module ${q.moduleNumber || 1}`}
                                                    </span>
                                                    {q.courseId?.name && (
                                                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                                                            {q.courseId.name}
                                                        </span>
                                                    )}
                                                    {q.type === 'coding' && (
                                                        <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold inline-flex items-center gap-1">
                                                            <Code2 size={10} /> {(q.codingDetails?.testCases || []).length} tests
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs font-medium text-slate-800 line-clamp-2">
                                                    {q.type === 'coding' && q.codingDetails?.title
                                                        ? `${q.codingDetails.title} — ${q.text}`
                                                        : q.text}
                                                </p>
                                            </div>
                                            <span className="text-[11px] font-mono text-slate-500 shrink-0">
                                                {q.points} pts
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">
                        {selectedIds.length} question(s) selected
                    </span>
                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 cursor-pointer"
                        >
                            Close
                        </button>
                        {totalAvailable > 0 && (
                            <button
                                type="button"
                                disabled={importing}
                                onClick={() => handleImport(true)}
                                className="px-4 py-2 rounded-xl border border-[#5899B5] bg-[#5899B5]/10 hover:bg-[#5899B5]/20 text-[#2F637A] text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                                Import All Matching ({totalAvailable})
                            </button>
                        )}
                        <button
                            type="button"
                            disabled={importing || selectedIds.length === 0}
                            onClick={() => handleImport(false)}
                            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                            {importing && <Loader2 size={14} className="animate-spin" />}
                            Import Selected ({selectedIds.length})
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
