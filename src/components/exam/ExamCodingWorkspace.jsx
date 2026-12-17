import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import {
    Play,
    RotateCcw,
    CheckCircle2,
    XCircle,
    Loader2,
    Terminal,
    Lock,
    Code2,
    EyeOff
} from 'lucide-react';
import {
    CODING_LANGUAGES,
    ALL_LANGUAGE_IDS,
    DEFAULT_STARTER_CODES,
    getLanguageLabel
} from '../../utils/codingLanguages';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const parseSavedCodingState = (rawValue, allowedLanguages, defaultLang, starterCodes) => {
    const fallbackLang = allowedLanguages.includes(defaultLang) ? defaultLang : allowedLanguages[0];
    if (typeof rawValue === 'string' && rawValue.trim().startsWith('{')) {
        try {
            const parsed = JSON.parse(rawValue);
            const savedLang = allowedLanguages.includes(parsed.language) ? parsed.language : fallbackLang;
            const drafts = { ...(parsed.drafts || {}) };
            if (typeof parsed.code === 'string') {
                drafts[savedLang] = parsed.code;
            }
            const activeCode =
                typeof drafts[savedLang] === 'string'
                    ? drafts[savedLang]
                    : starterCodes[savedLang] ?? DEFAULT_STARTER_CODES[savedLang] ?? '';
            return { language: savedLang, code: activeCode, drafts };
        } catch {
            // fall through
        }
    }
    if (typeof rawValue === 'string' && rawValue.length > 0) {
        return {
            language: fallbackLang,
            code: rawValue,
            drafts: { [fallbackLang]: rawValue }
        };
    }
    const initCode = starterCodes[fallbackLang] ?? DEFAULT_STARTER_CODES[fallbackLang] ?? '';
    return {
        language: fallbackLang,
        code: initCode,
        drafts: { [fallbackLang]: initCode }
    };
};

const ExamCodingWorkspace = ({ question, savedValue, onChange }) => {
    const cd = question?.codingDetails || {};
    const allowedLanguages =
        Array.isArray(cd.allowedLanguages) && cd.allowedLanguages.length > 0
            ? cd.allowedLanguages
            : ALL_LANGUAGE_IDS;
    const defaultLang = allowedLanguages.includes(cd.defaultLanguage || cd.language)
        ? cd.defaultLanguage || cd.language
        : allowedLanguages[0];
    const starterCodes = { ...DEFAULT_STARTER_CODES, ...(cd.starterCodes || {}) };
    const sampleTestCases = Array.isArray(cd.sampleTestCases) ? cd.sampleTestCases : [];
    const hiddenCount = Number(cd.hiddenTestCaseCount || 0);

    const [state, setState] = useState(() =>
        parseSavedCodingState(savedValue, allowedLanguages, defaultLang, starterCodes)
    );
    const [running, setRunning] = useState(false);
    const [runResult, setRunResult] = useState(null);
    const [consoleTab, setConsoleTab] = useState('samples'); // 'samples' | 'custom' | 'output'
    const [customInput, setCustomInput] = useState(sampleTestCases[0]?.input || '');

    const syncTimerRef = useRef(null);
    const prevQuestionIdRef = useRef(question?.id);

    // Re-initialize editor cleanly whenever the student switches to a different coding question
    useEffect(() => {
        if (prevQuestionIdRef.current !== question?.id) {
            prevQuestionIdRef.current = question?.id;
            const next = parseSavedCodingState(savedValue, allowedLanguages, defaultLang, starterCodes);
            setState(next);
            setRunResult(null);
            setConsoleTab('samples');
            setCustomInput(sampleTestCases[0]?.input || '');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [question?.id]);

    useEffect(() => {
        return () => {
            if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
        };
    }, []);

    const persistState = (nextState, immediate = false) => {
        const serialized = JSON.stringify({
            language: nextState.language,
            code: nextState.code,
            drafts: nextState.drafts
        });
        if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
        if (immediate) {
            onChange(question.id, serialized);
        } else {
            syncTimerRef.current = setTimeout(() => {
                onChange(question.id, serialized);
            }, 500);
        }
    };

    const handleCodeChange = (newCode) => {
        const nextState = {
            ...state,
            code: newCode,
            drafts: { ...state.drafts, [state.language]: newCode }
        };
        setState(nextState);
        persistState(nextState, false);
    };

    const handleLanguageChange = (newLang) => {
        if (!allowedLanguages.includes(newLang)) return;
        const nextCode =
            typeof state.drafts[newLang] === 'string'
                ? state.drafts[newLang]
                : starterCodes[newLang] ?? DEFAULT_STARTER_CODES[newLang] ?? '';
        const nextState = {
            language: newLang,
            code: nextCode,
            drafts: { ...state.drafts, [state.language]: state.code, [newLang]: nextCode }
        };
        setState(nextState);
        setRunResult(null);
        persistState(nextState, true);
    };

    const handleResetStarter = () => {
        const fresh = starterCodes[state.language] ?? DEFAULT_STARTER_CODES[state.language] ?? '';
        const nextState = {
            ...state,
            code: fresh,
            drafts: { ...state.drafts, [state.language]: fresh }
        };
        setState(nextState);
        persistState(nextState, true);
    };

    const handleRunCode = async (useCustom = false) => {
        if (!state.code.trim()) return;
        // Flush latest code before running
        persistState(state, true);
        setRunning(true);
        setConsoleTab('output');
        setRunResult(null);
        try {
            const payload = {
                questionId: question.id,
                language: state.language,
                code: state.code,
                ...(useCustom ? { customInput } : {})
            };
            const res = await axios.post(`${API_BASE}/exam/run-code`, payload);
            if (res.data?.success) {
                setRunResult({ ...res.data.data, isCustomRun: useCustom });
            }
        } catch (err) {
            setRunResult({
                status: 'Execution Error',
                compileError: err?.response?.data?.error || err.message || 'Failed to execute code',
                results: [],
                isCustomRun: useCustom
            });
        } finally {
            setRunning(false);
        }
    };

    const lineCount = Math.max(12, (state.code || '').split('\n').length);

    return (
        <div className="space-y-4 w-full">
            {/* Problem Title, Example & Specifications Strip */}
            {(cd.title || cd.example || cd.inputFormat || cd.outputFormat || cd.constraints) && (
                <div className="space-y-3">
                    {cd.title && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                                <span className="px-2.5 py-0.5 rounded-md bg-[#5899B5]/10 text-[#3D7690] text-[11px] font-semibold uppercase tracking-wider">
                                    Coding Problem
                                </span>
                                <h3 className="text-base sm:text-lg font-semibold text-slate-900">
                                    {cd.title}
                                </h3>
                            </div>
                        </div>
                    )}

                    {(cd.inputFormat || cd.outputFormat || cd.constraints) && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                            {cd.inputFormat && (
                                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#3D7690] mb-1">
                                        Input Format
                                    </div>
                                    <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">{cd.inputFormat}</p>
                                </div>
                            )}
                            {cd.outputFormat && (
                                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#3D7690] mb-1">
                                        Output Format
                                    </div>
                                    <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">{cd.outputFormat}</p>
                                </div>
                            )}
                            {cd.constraints && (
                                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#3D7690] mb-1">
                                        Constraints
                                    </div>
                                    <p className="text-slate-700 font-mono whitespace-pre-wrap leading-relaxed">
                                        {cd.constraints}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                    {cd.example && (
                        <div className="p-3.5 rounded-xl bg-[#5899B5]/5 border border-[#5899B5]/25 text-xs">
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#3D7690] mb-1.5">
                                Example
                            </div>
                            <pre className="text-slate-800 font-mono whitespace-pre-wrap leading-relaxed">
                                {cd.example}
                            </pre>
                        </div>
                    )}
                </div>
            )}

            {/* Main IDE Container */}
            <div className="border border-slate-700 bg-[#1e1e1e] rounded-2xl overflow-hidden shadow-xl w-full">
                {/* Editor Top Toolbar */}
                <div className="flex flex-wrap justify-between items-center gap-3 bg-[#252526] px-4 py-2.5 border-b border-black/50">
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
                            <Code2 size={15} className="text-[#7CC4E0]" />
                            <span>Language:</span>
                        </div>

                        {allowedLanguages.length === 1 ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#5899B5]/20 border border-[#5899B5]/40 text-[#9AD6EC] text-xs font-mono font-medium">
                                <Lock size={11} /> {getLanguageLabel(allowedLanguages[0])} (Locked)
                            </span>
                        ) : (
                            <select
                                value={state.language}
                                onChange={(e) => handleLanguageChange(e.target.value)}
                                className="px-3 py-1.5 rounded-lg bg-[#1e1e1e] border border-slate-600 text-slate-100 text-xs font-mono outline-none focus:border-[#5899B5] cursor-pointer"
                            >
                                {CODING_LANGUAGES.filter((l) => allowedLanguages.includes(l.id)).map((l) => (
                                    <option key={l.id} value={l.id}>
                                        {l.label}
                                    </option>
                                ))}
                            </select>
                        )}

                        {hiddenCount > 0 && (
                            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] font-mono">
                                <EyeOff size={10} /> +{hiddenCount} Private Case{hiddenCount > 1 ? 's' : ''} on Submit
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleResetStarter}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium flex items-center gap-1 cursor-pointer transition"
                            title="Reset to starter boilerplate"
                        >
                            <RotateCcw size={12} /> Reset
                        </button>
                        <button
                            type="button"
                            disabled={running}
                            onClick={() => handleRunCode(consoleTab === 'custom')}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
                        >
                            {running ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}
                            {consoleTab === 'custom' ? 'Run Custom Input' : 'Run Sample Tests'}
                        </button>
                    </div>
                </div>

                {/* Code Editor Area with Line Numbers */}
                <div className="flex h-[320px] bg-[#1e1e1e]">
                    <div
                        aria-hidden="true"
                        className="w-11 py-4 bg-[#1a1a1a] border-r border-slate-800 text-right pr-2.5 text-[12px] font-mono text-slate-500 select-none overflow-hidden leading-6"
                    >
                        {Array.from({ length: lineCount }, (_, idx) => (
                            <div key={idx}>{idx + 1}</div>
                        ))}
                    </div>
                    <textarea
                        spellCheck={false}
                        value={state.code}
                        onChange={(e) => handleCodeChange(e.target.value)}
                        onPaste={(e) => e.preventDefault()}
                        onKeyDown={(e) => {
                            if (e.key === 'Tab') {
                                e.preventDefault();
                                const el = e.target;
                                const start = el.selectionStart;
                                const end = el.selectionEnd;
                                const updated =
                                    state.code.substring(0, start) + '    ' + state.code.substring(end);
                                handleCodeChange(updated);
                                requestAnimationFrame(() => {
                                    el.selectionStart = el.selectionEnd = start + 4;
                                });
                            }
                        }}
                        className="flex-1 w-full bg-transparent text-[#e2e8f0] font-mono text-[13px] p-4 outline-none resize-none leading-6 placeholder:text-slate-600"
                        placeholder="// Write your solution here..."
                    />
                </div>

                {/* Bottom Console / Sample Cases / Custom Input Drawer */}
                <div className="border-t border-slate-800 bg-[#141414]">
                    <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-800 bg-[#1c1c1c]">
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() => setConsoleTab('samples')}
                                className={`px-3 py-1 rounded-md text-[11px] font-medium cursor-pointer transition ${
                                    consoleTab === 'samples'
                                        ? 'bg-[#5899B5] text-white'
                                        : 'text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                Public Cases ({sampleTestCases.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setConsoleTab('custom')}
                                className={`px-3 py-1 rounded-md text-[11px] font-medium cursor-pointer transition ${
                                    consoleTab === 'custom'
                                        ? 'bg-[#5899B5] text-white'
                                        : 'text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                Custom Input
                            </button>
                            <button
                                type="button"
                                onClick={() => setConsoleTab('output')}
                                className={`px-3 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 cursor-pointer transition ${
                                    consoleTab === 'output'
                                        ? 'bg-[#5899B5] text-white'
                                        : 'text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                <Terminal size={11} /> Output
                                {runResult && (
                                    <span
                                        className={`ml-1 w-2 h-2 rounded-full ${
                                            runResult.status === 'Accepted'
                                                ? 'bg-emerald-400'
                                                : 'bg-rose-400'
                                        }`}
                                    />
                                )}
                            </button>
                        </div>

                        <span className="text-[10px] text-slate-500 font-mono">
                            Auto-saved continuously
                        </span>
                    </div>

                    <div className="p-3.5 max-h-56 overflow-y-auto text-xs font-mono">
                        {consoleTab === 'samples' && (
                            sampleTestCases.length === 0 ? (
                                <p className="text-slate-500 text-[11px]">
                                    No visible sample test cases provided. Use Custom Input or submit directly for evaluation.
                                </p>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {sampleTestCases.map((tc, i) => (
                                        <div
                                            key={i}
                                            className="p-3 rounded-xl bg-[#1e1e1e] border border-slate-800 space-y-2"
                                        >
                                            <div className="text-[10px] uppercase tracking-wider text-[#7CC4E0]">
                                                Public Test Case #{i + 1}
                                            </div>
                                            <div>
                                                <div className="text-[10px] text-slate-500">Input:</div>
                                                <pre className="text-slate-200 bg-black/40 rounded-lg p-2 mt-0.5 whitespace-pre-wrap">
                                                    {tc.input || '(empty)'}
                                                </pre>
                                            </div>
                                            <div>
                                                <div className="text-[10px] text-slate-500">Expected Output:</div>
                                                <pre className="text-emerald-300 bg-black/40 rounded-lg p-2 mt-0.5 whitespace-pre-wrap">
                                                    {tc.expectedOutput}
                                                </pre>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )
                        )}

                        {consoleTab === 'custom' && (
                            <div className="space-y-2">
                                <label className="text-[11px] text-slate-400 block">
                                    Enter Custom Standard Input (stdin) and click "Run Custom Input":
                                </label>
                                <textarea
                                    rows={4}
                                    value={customInput}
                                    onChange={(e) => setCustomInput(e.target.value)}
                                    className="w-full p-2.5 rounded-xl bg-[#1e1e1e] border border-slate-700 text-slate-200 text-xs font-mono outline-none focus:border-[#5899B5]"
                                    placeholder="Type stdin input here..."
                                />
                            </div>
                        )}

                        {consoleTab === 'output' && (
                            running ? (
                                <div className="py-6 flex items-center justify-center gap-2 text-slate-400">
                                    <Loader2 size={16} className="animate-spin text-[#5899B5]" />
                                    Compiling & running {getLanguageLabel(state.language)}...
                                </div>
                            ) : !runResult ? (
                                <p className="text-slate-500 text-[11px]">
                                    Click "Run Sample Tests" to test your code against visible cases before submitting.
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span
                                            className={`font-semibold ${
                                                runResult.status === 'Accepted'
                                                    ? 'text-emerald-400'
                                                    : 'text-rose-400'
                                            }`}
                                        >
                                            {runResult.isCustomRun
                                                ? runResult.status === 'Accepted'
                                                    ? 'Custom Run Completed'
                                                    : runResult.status
                                                : `${runResult.status} (${runResult.passedCount}/${runResult.totalCount} Sample Cases Passed)`}
                                        </span>
                                        <span className="text-[11px] text-slate-400">
                                            {runResult.executionTimeMs || 0} ms
                                        </span>
                                    </div>

                                    {runResult.compileError && (
                                        <pre className="p-2.5 rounded-xl bg-rose-950/50 border border-rose-900 text-rose-300 text-[11px] whitespace-pre-wrap">
                                            {runResult.compileError}
                                        </pre>
                                    )}

                                    {Array.isArray(runResult.results) && runResult.results.length > 0 && (
                                        <div className="space-y-2">
                                            {runResult.results.map((r) => (
                                                <div
                                                    key={r.index}
                                                    className={`p-2.5 rounded-xl border text-[11px] space-y-1.5 ${
                                                        r.pass
                                                            ? 'bg-emerald-950/30 border-emerald-800/50 text-emerald-200'
                                                            : 'bg-rose-950/30 border-rose-800/50 text-rose-200'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <span className="flex items-center gap-1.5 font-semibold">
                                                            {r.pass ? (
                                                                <CheckCircle2 size={13} className="text-emerald-400" />
                                                            ) : (
                                                                <XCircle size={13} className="text-rose-400" />
                                                            )}
                                                            {runResult.isCustomRun
                                                                ? 'Custom Execution Output'
                                                                : `Sample Case #${r.index} — ${r.pass ? 'PASSED' : 'FAILED'}`}
                                                        </span>
                                                        <span className="opacity-70">{r.timeMs} ms</span>
                                                    </div>

                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                        <div>
                                                            <span className="text-[10px] text-slate-400">Your Output:</span>
                                                            <pre className="bg-black/40 rounded-md p-1.5 mt-0.5 text-slate-100 whitespace-pre-wrap">
                                                                {r.actualOutput || '(no output)'}
                                                            </pre>
                                                        </div>
                                                        {!runResult.isCustomRun && r.expectedOutput !== null && (
                                                            <div>
                                                                <span className="text-[10px] text-slate-400">Expected:</span>
                                                                <pre className="bg-black/40 rounded-md p-1.5 mt-0.5 text-emerald-300 whitespace-pre-wrap">
                                                                    {r.expectedOutput}
                                                                </pre>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {r.stderr && (
                                                        <pre className="text-[10px] text-rose-300 bg-black/50 rounded-md p-1.5 whitespace-pre-wrap">
                                                            {r.stderr}
                                                        </pre>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ExamCodingWorkspace;
