import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Shuffle, Lock, Code2, Layers, Check, SlidersHorizontal } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const OBJ_CATEGORIES = [
    { id: 'sca', label: 'SCA / MCQ' },
    { id: 'mca', label: 'MCA' },
    { id: 'fib', label: 'FIB' },
    { id: 'numeric', label: 'Numeric' },
    { id: 'true_false', label: 'True / False' }
];

const PRESETS = [
    { id: 'both_fixed', label: 'Both Fixed', mcqMode: 'fixed', codingMode: 'fixed' },
    { id: 'mcq_random_code_fixed', label: 'Random MCQs + Fixed Coding', mcqMode: 'random', codingMode: 'fixed' },
    { id: 'mcq_fixed_code_random', label: 'Fixed MCQs + Random Coding', mcqMode: 'fixed', codingMode: 'random' },
    { id: 'both_random', label: 'Both Random (Per Student)', mcqMode: 'random', codingMode: 'random' }
];

const PaperSectionModeCard = ({
    value = {},
    onChange,
    token,
    colleges = [],
    lockCollege = false,
    defaultCollegeId = '',
    defaultCourseId = '',
    fixedMcqCount = 0,
    fixedMcqMarks = 0,
    fixedCodingCount = 0,
    fixedCodingMarks = 0,
    allowHalfMcqMarks = false
}) => {
    const mcqMode = value.mcqMode || 'fixed';
    const codingMode = value.codingMode || 'fixed';
    const hasRandom = mcqMode === 'random' || codingMode === 'random';

    const [bankCatalog, setBankCatalog] = useState([]);
    const [scopedCollegeInfo, setScopedCollegeInfo] = useState(null);
    const [catalogTotals, setCatalogTotals] = useState({ totalQuestions: 0, objectiveCount: 0, codingCount: 0 });
    const [modules, setModules] = useState([]);
    const [courseBanks, setCourseBanks] = useState([]);

    const effectiveCollegeId = lockCollege ? (defaultCollegeId || value.sourceCollegeId || '') : (value.sourceCollegeId || defaultCollegeId || '');
    const effectiveCourseId = value.sourceCourseId || '';
    const effectiveBankName = value.sourceBankName || '';

    // Directly fetch Question Bank catalog (Course Name + College Code + Live Question & Coding Counts)
    useEffect(() => {
        if (!hasRandom || !token) return;
        let cancelled = false;
        const params = effectiveCollegeId ? `?collegeId=${effectiveCollegeId}` : '';
        axios
            .get(`${API}/question-bank/catalog${params}`, { headers: { Authorization: `Bearer ${token}` } })
            .then((res) => {
                if (!cancelled && res.data?.success) {
                    setBankCatalog(res.data.data || []);
                    setScopedCollegeInfo(res.data.college || null);
                    setCatalogTotals(res.data.totals || { totalQuestions: 0, objectiveCount: 0, codingCount: 0 });
                }
            })
            .catch(() => {
                if (!cancelled) setBankCatalog([]);
            });
        return () => {
            cancelled = true;
        };
    }, [hasRandom, token, effectiveCollegeId]);

    // Load modules & named banks for sourceCourseId
    useEffect(() => {
        if (!hasRandom || !token || !effectiveCourseId) {
            setModules([]);
            setCourseBanks([]);
            return;
        }
        let cancelled = false;
        const params = new URLSearchParams();
        if (effectiveCollegeId) params.set('collegeId', effectiveCollegeId);
        if (effectiveBankName) params.set('bankName', effectiveBankName);
        const qs = params.toString() ? `?${params.toString()}` : '';
        axios
            .get(`${API}/question-bank/course-modules/${effectiveCourseId}${qs}`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then((res) => {
                if (!cancelled && res.data?.success) {
                    setModules(res.data.data?.modules || []);
                    setCourseBanks(res.data.data?.availableBanks || []);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setModules([]);
                    setCourseBanks([]);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [hasRandom, token, effectiveCourseId, effectiveCollegeId, effectiveBankName]);

    const patch = (nextPartial) => {
        const merged = {
            mcqMode,
            codingMode,
            sourceCollegeId: value.sourceCollegeId || defaultCollegeId || '',
            sourceCourseId: value.sourceCourseId !== undefined ? value.sourceCourseId : defaultCourseId || '',
            sourceCourseName: value.sourceCourseName || '',
            sourceBankName: value.sourceBankName || '',
            selectedModules: Array.isArray(value.selectedModules) ? value.selectedModules : [],
            objectiveCategories:
                Array.isArray(value.objectiveCategories) && value.objectiveCategories.length > 0
                    ? value.objectiveCategories
                    : OBJ_CATEGORIES.map((c) => c.id),
            difficulty: value.difficulty || '',
            mcqCount: value.mcqCount ?? 10,
            mcqMarks: value.mcqMarks ?? (allowHalfMcqMarks ? 1 : 2),
            codingCount: value.codingCount ?? 1,
            codingMarks: value.codingMarks ?? 10,
            ...nextPartial
        };
        merged.enabled = merged.mcqMode === 'random' || merged.codingMode === 'random';
        // Keep legacy programmingMode synced
        merged.programmingMode =
            merged.mcqMode === 'none'
                ? 'only'
                : merged.codingMode === 'none'
                ? 'exclude'
                : 'include';
        onChange(merged);
    };

    const toggleCategory = (catId) => {
        const curr =
            Array.isArray(value.objectiveCategories) && value.objectiveCategories.length > 0
                ? value.objectiveCategories
                : OBJ_CATEGORIES.map((c) => c.id);
        let next = curr.includes(catId) ? curr.filter((c) => c !== catId) : [...curr, catId];
        if (next.length === 0) next = [catId];
        patch({ objectiveCategories: next });
    };

    const toggleModule = (modNum) => {
        const curr = Array.isArray(value.selectedModules) ? value.selectedModules : [];
        const next = curr.includes(modNum)
            ? curr.filter((n) => n !== modNum)
            : [...curr, modNum].sort((a, b) => a - b);
        patch({ selectedModules: next });
    };

    // Live paper totals projection
    const mcqDisplayCount = mcqMode === 'random' ? Math.max(0, Number(value.mcqCount) || 0) : mcqMode === 'fixed' ? fixedMcqCount : 0;
    const mcqDisplayMarks =
        mcqMode === 'random'
            ? mcqDisplayCount * Math.max(0.25, Number(value.mcqMarks) || 1)
            : mcqMode === 'fixed'
            ? fixedMcqMarks
            : 0;

    const codeDisplayCount = codingMode === 'random' ? Math.max(0, Number(value.codingCount) || 0) : codingMode === 'fixed' ? fixedCodingCount : 0;
    const codeDisplayMarks =
        codingMode === 'random'
            ? codeDisplayCount * Math.max(1, Number(value.codingMarks) || 10)
            : codingMode === 'fixed'
            ? fixedCodingMarks
            : 0;

    const totalProjectedMarks = Number((mcqDisplayMarks + codeDisplayMarks).toFixed(2));
    const activeObjCats =
        Array.isArray(value.objectiveCategories) && value.objectiveCategories.length > 0
            ? value.objectiveCategories
            : OBJ_CATEGORIES.map((c) => c.id);

    return (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 space-y-6">
            {/* Header */}
            <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 text-[#3D7690] flex items-center justify-center shrink-0">
                    <SlidersHorizontal size={18} />
                </div>
                <div className="space-y-1">
                    <h3 className="text-base font-bold text-slate-900">
                        Paper Mode: Fixed vs Per-Student Random (from Question Bank)
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                        Choose independently whether MCQs and Coding questions are Fixed (same for every student) or Randomly drawn per student from the Question Bank — you control exact counts, marks, and source.
                    </p>
                </div>
            </div>

            {/* 4 Quick Combination Presets (Clean Single Row on Desktop) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {PRESETS.map((p) => {
                    const active = mcqMode === p.mcqMode && codingMode === p.codingMode;
                    return (
                        <button
                            key={p.id}
                            type="button"
                            onClick={() => patch({ mcqMode: p.mcqMode, codingMode: p.codingMode })}
                            className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer text-center whitespace-nowrap ${
                                active
                                    ? 'bg-[#5899B5] text-white border-[#5899B5] shadow-2xs'
                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#5899B5] hover:bg-white'
                            }`}
                        >
                            {p.label}
                        </button>
                    );
                })}
            </div>

            {/* Independent Section Mode Selectors */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
                {/* MCQ Section Mode */}
                <div className="p-5 rounded-xl bg-slate-50/70 border border-slate-200 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900">Section A: MCQ &amp; Objective</span>
                        <span className="px-2.5 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-mono font-semibold text-slate-600">
                            {mcqMode === 'fixed'
                                ? `${fixedMcqCount} Fixed · ${fixedMcqMarks}m`
                                : mcqMode === 'random'
                                ? `${mcqDisplayCount} Random · ${mcqDisplayMarks}m`
                                : 'Excluded'}
                        </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200">
                        {[
                            { id: 'fixed', label: 'Fixed' },
                            { id: 'random', label: 'Random' },
                            { id: 'none', label: 'None' }
                        ].map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                onClick={() => patch({ mcqMode: m.id })}
                                className={`py-2 px-3 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                                    mcqMode === m.id
                                        ? 'bg-[#5899B5] text-white shadow-2xs'
                                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                                }`}
                            >
                                {m.label}
                            </button>
                        ))}
                    </div>

                    {mcqMode === 'fixed' && (
                        <p className="text-xs text-slate-500 flex items-center gap-2 pt-0.5">
                            <Lock size={13} className="text-[#5899B5] shrink-0" />
                            All students get the exact {fixedMcqCount} MCQ(s) authored/imported in the MCQ Section.
                        </p>
                    )}

                    {mcqMode === 'random' && (
                        <div className="grid grid-cols-2 gap-4 pt-1">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-2">
                                    No. of MCQs *
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    value={value.mcqCount ?? 10}
                                    onChange={(e) => patch({ mcqCount: Math.max(0, Number(e.target.value)) })}
                                    className="w-full h-11 px-4 rounded-lg bg-white border border-slate-200 text-sm font-semibold text-slate-900 focus:border-[#5899B5]"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-2">
                                    Marks per MCQ *
                                </label>
                                <input
                                    type="number"
                                    min={allowHalfMcqMarks ? '0.5' : '1'}
                                    step={allowHalfMcqMarks ? '0.5' : '1'}
                                    value={value.mcqMarks ?? (allowHalfMcqMarks ? 1 : 2)}
                                    onChange={(e) =>
                                        patch({
                                            mcqMarks: Math.max(allowHalfMcqMarks ? 0.5 : 1, Number(e.target.value) || 1)
                                        })
                                    }
                                    className="w-full h-11 px-4 rounded-lg bg-white border border-slate-200 text-sm font-semibold text-slate-900 focus:border-[#5899B5]"
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Coding Section Mode */}
                <div className="p-5 rounded-xl bg-slate-50/70 border border-slate-200 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900 inline-flex items-center gap-1.5">
                            <Code2 size={15} className="text-[#3D7690]" />
                            Section B: Coding
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-mono font-semibold text-slate-600">
                            {codingMode === 'fixed'
                                ? `${fixedCodingCount} Fixed · ${fixedCodingMarks}m`
                                : codingMode === 'random'
                                ? `${codeDisplayCount} Random · ${codeDisplayMarks}m`
                                : 'Excluded'}
                        </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200">
                        {[
                            { id: 'fixed', label: 'Fixed' },
                            { id: 'random', label: 'Random' },
                            { id: 'none', label: 'None' }
                        ].map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                onClick={() => patch({ codingMode: m.id })}
                                className={`py-2 px-3 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                                    codingMode === m.id
                                        ? 'bg-[#5899B5] text-white shadow-2xs'
                                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                                }`}
                            >
                                {m.label}
                            </button>
                        ))}
                    </div>

                    {codingMode === 'fixed' && (
                        <p className="text-xs text-slate-500 flex items-center gap-2 pt-0.5">
                            <Lock size={13} className="text-[#5899B5] shrink-0" />
                            All students get the exact {fixedCodingCount} Coding problem(s) in the Coding Section.
                        </p>
                    )}

                    {codingMode === 'random' && (
                        <div className="grid grid-cols-2 gap-4 pt-1">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-2">
                                    No. of Coding Qs *
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    value={value.codingCount ?? 1}
                                    onChange={(e) => patch({ codingCount: Math.max(0, Number(e.target.value)) })}
                                    className="w-full h-11 px-4 rounded-lg bg-white border border-slate-200 text-sm font-semibold text-slate-900 focus:border-[#5899B5]"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-2">
                                    Marks per Coding Q *
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={value.codingMarks ?? 10}
                                    onChange={(e) => patch({ codingMarks: Math.max(1, Number(e.target.value) || 10) })}
                                    className="w-full h-11 px-4 rounded-lg bg-white border border-slate-200 text-sm font-semibold text-slate-900 focus:border-[#5899B5]"
                                />
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Question Bank Source & Filters (shown whenever EITHER section is Random) */}
            {hasRandom && (
                <div className="pt-5 border-t border-slate-100 space-y-5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-slate-800 font-semibold">
                            <Shuffle size={14} className="text-[#5899B5]" />
                            <span>Question Bank Source for Random Section(s)</span>
                            {lockCollege && scopedCollegeInfo && (
                                <span className="px-2.5 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-[#3D7690] text-[11px] font-bold">
                                    {scopedCollegeInfo.name} ({scopedCollegeInfo.code})
                                </span>
                            )}
                        </div>
                        <span className="text-[11px] font-mono text-slate-500">
                            Available Bank Pool: <b>{catalogTotals.totalQuestions} Qs</b> ({catalogTotals.objectiveCount} MCQ · {catalogTotals.codingCount} Code)
                        </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-2">
                                Course (College Code)
                            </label>
                            <select
                                value={effectiveCourseId}
                                onChange={(e) => {
                                    const found = bankCatalog.find((b) => b.courseId === e.target.value);
                                    patch({
                                        sourceCollegeId: lockCollege
                                            ? defaultCollegeId || found?.collegeId || ''
                                            : found?.collegeId || value.sourceCollegeId || '',
                                        sourceCourseId: e.target.value,
                                        sourceCourseName: found?.label || found?.courseName || '',
                                        sourceBankName: '',
                                        selectedModules: []
                                    });
                                }}
                                className="w-full h-11 px-4 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#5899B5]"
                            >
                                <option value="">
                                    {scopedCollegeInfo
                                        ? `All Courses in ${scopedCollegeInfo.code} (${catalogTotals.totalQuestions} Qs)`
                                        : `All Courses Across Colleges (${catalogTotals.totalQuestions} Qs)`}
                                </option>
                                {bankCatalog.map((b) => (
                                    <option key={`${b.collegeId}-${b.courseId}`} value={b.courseId}>
                                        {b.label} — {b.totalQuestions} Qs{b.codingCount > 0 ? ` (${b.codingCount} Code)` : ''} · {b.modulesCount} Mod
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-2">
                                Question Bank Name (Version)
                            </label>
                            <select
                                disabled={!effectiveCourseId || courseBanks.length === 0}
                                value={effectiveBankName}
                                onChange={(e) => patch({ sourceBankName: e.target.value, selectedModules: [] })}
                                className="w-full h-11 px-4 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#5899B5] disabled:opacity-60"
                            >
                                <option value="">
                                    {!effectiveCourseId
                                        ? 'Select a course to pick a bank version'
                                        : courseBanks.length === 0
                                        ? 'All Question Banks in Course'
                                        : `All Question Banks (${courseBanks.length} version${courseBanks.length === 1 ? '' : 's'})`}
                                </option>
                                {courseBanks.map((bn) => (
                                    <option key={bn.bankName} value={bn.bankName}>
                                        {bn.bankName} — {bn.totalQuestions} Qs{bn.codingCount > 0 ? ` (${bn.codingCount} Code)` : ''}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-2">Difficulty Filter</label>
                            <select
                                value={value.difficulty || ''}
                                onChange={(e) => patch({ difficulty: e.target.value })}
                                className="w-full h-11 px-4 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:border-[#5899B5]"
                            >
                                <option value="">All Difficulties (Mixed)</option>
                                <option value="easy">Easy</option>
                                <option value="medium">Medium</option>
                                <option value="hard">Hard</option>
                            </select>
                        </div>
                    </div>

                    {effectiveCourseId && modules.length > 0 && (
                        <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-semibold text-slate-700 inline-flex items-center gap-1.5">
                                    <Layers size={14} className="text-[#5899B5]" />
                                    Modules ({(value.selectedModules || []).length === 0 ? 'All Modules (Random)' : `${value.selectedModules.length} selected`})
                                </span>
                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => patch({ selectedModules: modules.map((m) => m.moduleNumber) })}
                                        className="text-[#3D7690] font-semibold hover:underline cursor-pointer"
                                    >
                                        Select All
                                    </button>
                                    {(value.selectedModules || []).length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => patch({ selectedModules: [] })}
                                            className="text-slate-500 hover:text-rose-600 font-semibold hover:underline cursor-pointer"
                                        >
                                            Clear (All)
                                        </button>
                                    )}
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-2.5">
                                {modules.map((m) => {
                                    const active = (value.selectedModules || []).includes(m.moduleNumber);
                                    return (
                                        <button
                                            key={m.moduleNumber}
                                            type="button"
                                            onClick={() => toggleModule(m.moduleNumber)}
                                            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border font-semibold cursor-pointer transition ${
                                                active
                                                    ? 'bg-[#5899B5] text-white border-[#5899B5]'
                                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#5899B5] hover:bg-white'
                                            }`}
                                        >
                                            {active && <Check size={12} />}
                                            <span>{m.label}</span>
                                            <span className={active ? 'text-white/85 font-mono text-[10.5px]' : 'text-slate-400 font-mono text-[10.5px]'}>
                                                ({m.questionCount} Qs{m.codingCount > 0 ? ` · ${m.codingCount} Code` : ''})
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {mcqMode === 'random' && (
                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                            <span className="font-semibold text-slate-700 mr-1">Include Objective Types:</span>
                            {OBJ_CATEGORIES.map((cat) => {
                                const active = activeObjCats.includes(cat.id);
                                return (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        onClick={() => toggleCategory(cat.id)}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-semibold cursor-pointer transition ${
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
                </div>
            )}

            {/* Live Combined Paper Summary Strip */}
            <div className="px-5 py-3.5 rounded-xl bg-sky-50/80 border border-sky-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="font-medium text-slate-700">
                    Live Paper Blueprint:{' '}
                    {mcqMode !== 'none' && (
                        <b>
                            {mcqDisplayCount} {mcqMode === 'random' ? 'Random' : 'Fixed'} MCQ ({mcqDisplayMarks}m)
                        </b>
                    )}
                    {mcqMode !== 'none' && codingMode !== 'none' && ' + '}
                    {codingMode !== 'none' && (
                        <b>
                            {codeDisplayCount} {codingMode === 'random' ? 'Random' : 'Fixed'} Coding ({codeDisplayMarks}m)
                        </b>
                    )}
                </span>
                <span className="font-bold text-[#3D7690]">
                    Total: {mcqDisplayCount + codeDisplayCount} Qs · {totalProjectedMarks} Marks
                </span>
            </div>
        </div>
    );
};

export default PaperSectionModeCard;
