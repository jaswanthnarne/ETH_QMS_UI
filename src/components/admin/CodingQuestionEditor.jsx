import React, { useState } from 'react';
import axios from 'axios';
import {
    Code2,
    Plus,
    Trash2,
    Eye,
    EyeOff,
    Play,
    RotateCcw,
    CheckCircle2,
    XCircle,
    Loader2,
    Globe,
    SlidersHorizontal,
    BookOpen
} from 'lucide-react';
import {
    CODING_LANGUAGES,
    ALL_LANGUAGE_IDS,
    DEFAULT_STARTER_CODES,
    CODING_PROBLEM_PRESETS,
    createDefaultCodingDetails
} from '../../utils/codingLanguages';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const CodingQuestionEditor = ({ question, onChange }) => {
    const cd = question.codingDetails || createDefaultCodingDetails();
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

    const [activeLangTab, setActiveLangTab] = useState(defaultLanguage);
    const [runningTest, setRunningTest] = useState(false);
    const [testResult, setTestResult] = useState(null);

    const effectiveTab = allowedLanguages.includes(activeLangTab) ? activeLangTab : allowedLanguages[0];
    const starterCodes = { ...DEFAULT_STARTER_CODES, ...(cd.starterCodes || {}) };
    const testCases = Array.isArray(cd.testCases) ? cd.testCases : [];

    const updateCoding = (patch) => {
        const next = {
            ...cd,
            ...patch
        };
        const nextAllowed =
            next.languageMode === 'all'
                ? [...ALL_LANGUAGE_IDS]
                : Array.isArray(next.allowedLanguages) && next.allowedLanguages.length > 0
                  ? next.allowedLanguages
                  : ['python'];
        const nextDefault = nextAllowed.includes(next.defaultLanguage)
            ? next.defaultLanguage
            : nextAllowed[0];

        onChange(question.id, 'codingDetails', {
            ...next,
            allowedLanguages: nextAllowed,
            defaultLanguage: nextDefault,
            language: nextDefault
        });
    };

    const handleModeSwitch = (mode) => {
        if (mode === 'all') {
            updateCoding({
                languageMode: 'all',
                allowedLanguages: [...ALL_LANGUAGE_IDS],
                defaultLanguage: defaultLanguage || 'python'
            });
        } else {
            const initialSpecific =
                cd.languageMode === 'specific' && cd.allowedLanguages?.length
                    ? cd.allowedLanguages
                    : [defaultLanguage || 'python'];
            updateCoding({
                languageMode: 'specific',
                allowedLanguages: initialSpecific,
                defaultLanguage: initialSpecific[0]
            });
            setActiveLangTab(initialSpecific[0]);
        }
    };

    const toggleSpecificLanguage = (langId) => {
        const current = new Set(allowedLanguages);
        if (current.has(langId)) {
            if (current.size === 1) return; // Keep at least 1 language allowed
            current.delete(langId);
        } else {
            current.add(langId);
        }
        const ordered = ALL_LANGUAGE_IDS.filter((id) => current.has(id));
        const nextDef = ordered.includes(defaultLanguage) ? defaultLanguage : ordered[0];
        updateCoding({
            languageMode: 'specific',
            allowedLanguages: ordered,
            defaultLanguage: nextDef
        });
        if (!ordered.includes(activeLangTab)) setActiveLangTab(ordered[0]);
    };

    const handleStarterChange = (langId, value) => {
        updateCoding({
            starterCodes: {
                ...starterCodes,
                [langId]: value
            }
        });
    };

    const handleTestCaseChange = (idx, field, value) => {
        const nextCases = testCases.map((tc, i) => (i === idx ? { ...tc, [field]: value } : tc));
        updateCoding({ testCases: nextCases });
    };

    const addTestCase = (isHidden = false) => {
        updateCoding({
            testCases: [...testCases, { input: '', expectedOutput: '', isHidden }]
        });
    };

    const removeTestCase = (idx) => {
        if (testCases.length <= 1) return;
        updateCoding({ testCases: testCases.filter((_, i) => i !== idx) });
    };

    const handleLoadPreset = (presetId) => {
        const preset = CODING_PROBLEM_PRESETS.find((p) => p.id === presetId);
        if (!preset) return;
        onChange(question.id, null, {
            ...question,
            text: preset.text,
            marks: question.marks || 10,
            codingDetails: {
                ...cd,
                languageMode,
                allowedLanguages,
                defaultLanguage,
                constraints: preset.constraints,
                inputFormat: preset.inputFormat,
                outputFormat: preset.outputFormat,
                starterCodes: { ...DEFAULT_STARTER_CODES, ...preset.starterCodes },
                testCases: preset.testCases.map((tc) => ({ ...tc }))
            }
        });
        setTestResult(null);
    };

    const handleAdminPreviewRun = async () => {
        const validCases = testCases.filter(
            (tc) => String(tc.input ?? '').trim() !== '' || String(tc.expectedOutput ?? '').trim() !== ''
        );
        if (validCases.length === 0) {
            setTestResult({
                status: 'No Test Cases',
                compileError: 'Add at least one test case with expected output before running a test.',
                results: []
            });
            return;
        }
        setRunningTest(true);
        setTestResult(null);
        try {
            const res = await axios.post(`${API_BASE}/exam/run-code`, {
                language: effectiveTab,
                code: starterCodes[effectiveTab] || '',
                testCases: validCases
            });
            if (res.data?.success) {
                setTestResult(res.data.data);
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

    const sampleCount = testCases.filter((tc) => !tc.isHidden).length;
    const hiddenCount = testCases.filter((tc) => tc.isHidden).length;

    return (
        <div className="space-y-5 pt-2 border-t border-slate-100">
            {/* Quick Sample Problem Preset Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                    <BookOpen size={14} className="text-[#5899B5]" />
                    <span className="font-semibold text-slate-700">Quick Problem Template:</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                    {CODING_PROBLEM_PRESETS.map((preset) => (
                        <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleLoadPreset(preset.id)}
                            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-[#5899B5] hover:text-[#3D7690] text-[11px] font-medium text-slate-600 transition cursor-pointer"
                        >
                            {preset.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* 1. LANGUAGE ACCESS POLICY (All Languages Default vs Specific Languages Only) */}
            <div className="p-4 rounded-xl bg-[#5899B5]/5 border border-[#5899B5]/25 space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h4 className="text-xs font-semibold text-[#3D7690] uppercase tracking-wider flex items-center gap-1.5">
                            <Code2 size={14} /> Allowed Programming Languages (Per Question)
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                            Allow students to solve in any supported language or lock this coding question to specific language(s).
                        </p>
                    </div>

                    <div className="inline-flex rounded-xl bg-white p-1 border border-slate-200 self-start">
                        <button
                            type="button"
                            onClick={() => handleModeSwitch('all')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer transition ${
                                languageMode === 'all'
                                    ? 'bg-[#5899B5] text-white'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <Globe size={12} /> All Languages (Default)
                        </button>
                        <button
                            type="button"
                            onClick={() => handleModeSwitch('specific')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer transition ${
                                languageMode === 'specific'
                                    ? 'bg-[#5899B5] text-white'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <SlidersHorizontal size={12} /> Specific Languages Only
                        </button>
                    </div>
                </div>

                {/* Language Selector Pills */}
                <div className="flex flex-wrap items-center gap-2">
                    {CODING_LANGUAGES.map((lang) => {
                        const isAllowed = allowedLanguages.includes(lang.id);
                        return (
                            <button
                                key={lang.id}
                                type="button"
                                disabled={languageMode === 'all'}
                                onClick={() => toggleSpecificLanguage(lang.id)}
                                className={`px-3 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition ${
                                    languageMode === 'all'
                                        ? 'bg-white border-[#5899B5]/30 text-[#3D7690] cursor-default'
                                        : isAllowed
                                          ? 'bg-[#5899B5] border-[#3D7690] text-white cursor-pointer'
                                          : 'bg-white border-slate-200 text-slate-400 hover:border-[#5899B5]/50 cursor-pointer'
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

                {/* Default Language Selector */}
                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#5899B5]/15 text-xs">
                    <span className="font-medium text-slate-600">Default Editor Language:</span>
                    <select
                        value={defaultLanguage}
                        onChange={(e) => {
                            updateCoding({ defaultLanguage: e.target.value });
                            setActiveLangTab(e.target.value);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 outline-none focus:border-[#5899B5]"
                    >
                        {CODING_LANGUAGES.filter((l) => allowedLanguages.includes(l.id)).map((l) => (
                            <option key={l.id} value={l.id}>
                                {l.label}
                            </option>
                        ))}
                    </select>
                    <span className="text-[11px] text-slate-500">
                        {allowedLanguages.length === 1
                            ? `Students are locked strictly to ${CODING_LANGUAGES.find((l) => l.id === allowedLanguages[0])?.label}.`
                            : `Students can switch between ${allowedLanguages.length} allowed languages inside the exam.`}
                    </span>
                </div>
            </div>

            {/* 2. INPUT / OUTPUT FORMAT & CONSTRAINTS */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div>
                    <label className="block font-medium text-slate-600 mb-1">Input Format (Optional)</label>
                    <textarea
                        rows={2}
                        value={cd.inputFormat || ''}
                        onChange={(e) => updateCoding({ inputFormat: e.target.value })}
                        placeholder="e.g. Two space-separated integers A and B"
                        className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5899B5] outline-none resize-none"
                    />
                </div>
                <div>
                    <label className="block font-medium text-slate-600 mb-1">Output Format (Optional)</label>
                    <textarea
                        rows={2}
                        value={cd.outputFormat || ''}
                        onChange={(e) => updateCoding({ outputFormat: e.target.value })}
                        placeholder="e.g. Single integer representing the result"
                        className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5899B5] outline-none resize-none"
                    />
                </div>
                <div>
                    <label className="block font-medium text-slate-600 mb-1">Constraints (Optional)</label>
                    <textarea
                        rows={2}
                        value={cd.constraints || ''}
                        onChange={(e) => updateCoding({ constraints: e.target.value })}
                        placeholder="e.g. 1 <= N <= 10^5"
                        className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5899B5] outline-none resize-none font-mono"
                    />
                </div>
            </div>

            {/* 3. PER-LANGUAGE STARTER CODE EDITOR */}
            <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="bg-slate-900 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1">
                        {CODING_LANGUAGES.filter((l) => allowedLanguages.includes(l.id)).map((l) => (
                            <button
                                key={l.id}
                                type="button"
                                onClick={() => setActiveLangTab(l.id)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition cursor-pointer ${
                                    effectiveTab === l.id
                                        ? 'bg-[#5899B5] text-white'
                                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                                }`}
                            >
                                {l.short} ({l.ext})
                            </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => handleStarterChange(effectiveTab, DEFAULT_STARTER_CODES[effectiveTab])}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] flex items-center gap-1 cursor-pointer"
                        >
                            <RotateCcw size={11} /> Reset Template
                        </button>
                        <button
                            type="button"
                            disabled={runningTest}
                            onClick={handleAdminPreviewRun}
                            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                        >
                            {runningTest ? <Loader2 size={11} className="animate-spin" /> : <Play size={11} />}
                            Verify Code vs Test Cases
                        </button>
                    </div>
                </div>

                <textarea
                    rows={8}
                    spellCheck={false}
                    value={starterCodes[effectiveTab] || ''}
                    onChange={(e) => handleStarterChange(effectiveTab, e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Tab') {
                            e.preventDefault();
                            const el = e.target;
                            const start = el.selectionStart;
                            const end = el.selectionEnd;
                            const val = starterCodes[effectiveTab] || '';
                            const updated = val.substring(0, start) + '    ' + val.substring(end);
                            handleStarterChange(effectiveTab, updated);
                            requestAnimationFrame(() => {
                                el.selectionStart = el.selectionEnd = start + 4;
                            });
                        }
                    }}
                    className="w-full bg-[#1e1e1e] text-slate-100 font-mono text-xs p-4 outline-none resize-y leading-relaxed"
                    placeholder="Enter starter boilerplate shown to students..."
                />

                {/* Admin Verification Output Strip */}
                {testResult && (
                    <div className="bg-slate-950 border-t border-slate-800 p-3.5 text-xs space-y-2">
                        <div className="flex items-center justify-between">
                            <span
                                className={`font-mono font-semibold ${
                                    testResult.status === 'Accepted' ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                            >
                                {testResult.status}
                                {testResult.totalCount > 0
                                    ? ` (${testResult.passedCount}/${testResult.totalCount} Passed)`
                                    : ''}
                            </span>
                            {testResult.executionTimeMs !== undefined && (
                                <span className="text-[11px] text-slate-400 font-mono">
                                    {testResult.executionTimeMs} ms
                                </span>
                            )}
                        </div>
                        {testResult.compileError && (
                            <pre className="text-[11px] text-rose-300 bg-rose-950/50 border border-rose-900 rounded-lg p-2.5 overflow-x-auto whitespace-pre-wrap font-mono">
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
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="flex items-center gap-1 font-semibold">
                                                {r.pass ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                                                Case #{r.index}
                                            </span>
                                            <span className="opacity-75">{r.timeMs}ms</span>
                                        </div>
                                        {!r.pass && (
                                            <div className="space-y-0.5 text-[10px]">
                                                <div>Expected: {r.expectedOutput}</div>
                                                <div>Actual: {r.actualOutput || '(empty)'}</div>
                                                {r.stderr && <div className="text-rose-300">Err: {r.stderr}</div>}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* 4. SAMPLE & HIDDEN TEST CASES BUILDER */}
            <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h4 className="text-xs font-semibold text-slate-700">
                            Test Cases ({sampleCount} Sample • {hiddenCount} Hidden)
                        </h4>
                        <p className="text-[11px] text-slate-400">
                            Sample cases are runnable by students during the exam; Hidden cases are evaluated automatically on submit for proportional marks.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => addTestCase(false)}
                            className="px-3 py-1.5 rounded-lg bg-[#5899B5]/10 border border-[#5899B5]/30 text-[#3D7690] hover:bg-[#5899B5]/20 text-xs font-medium flex items-center gap-1 cursor-pointer"
                        >
                            <Plus size={12} /> Sample Case
                        </button>
                        <button
                            type="button"
                            onClick={() => addTestCase(true)}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 hover:border-slate-400 text-xs font-medium flex items-center gap-1 cursor-pointer"
                        >
                            <Plus size={12} /> Hidden Case
                        </button>
                    </div>
                </div>

                <div className="space-y-2.5">
                    {testCases.map((tc, idx) => (
                        <div
                            key={idx}
                            className={`p-3.5 rounded-xl border space-y-2.5 ${
                                tc.isHidden
                                    ? 'bg-slate-50 border-slate-200'
                                    : 'bg-white border-[#5899B5]/30'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-mono font-semibold text-slate-600">
                                    Test Case #{idx + 1}
                                </span>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleTestCaseChange(idx, 'isHidden', !tc.isHidden)}
                                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium flex items-center gap-1 cursor-pointer ${
                                            tc.isHidden
                                                ? 'bg-amber-50 border-amber-200 text-amber-700'
                                                : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                        }`}
                                    >
                                        {tc.isHidden ? <EyeOff size={11} /> : <Eye size={11} />}
                                        {tc.isHidden ? 'Hidden (Graded on Submit)' : 'Visible Sample'}
                                    </button>
                                    {testCases.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => removeTestCase(idx)}
                                            className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                                            title="Remove test case"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                <div>
                                    <label className="text-[11px] font-medium text-slate-500 block mb-1">
                                        Standard Input (stdin)
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={tc.input || ''}
                                        onChange={(e) => handleTestCaseChange(idx, 'input', e.target.value)}
                                        placeholder="e.g. 12 8"
                                        className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5899B5] font-mono text-xs outline-none resize-y"
                                    />
                                </div>
                                <div>
                                    <label className="text-[11px] font-medium text-slate-500 block mb-1">
                                        Expected Output (stdout) *
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={tc.expectedOutput || ''}
                                        onChange={(e) =>
                                            handleTestCaseChange(idx, 'expectedOutput', e.target.value)
                                        }
                                        placeholder="e.g. 20"
                                        className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5899B5] font-mono text-xs outline-none resize-y"
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default CodingQuestionEditor;
