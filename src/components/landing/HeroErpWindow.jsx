import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    ArrowRight,
    ClipboardList,
    Code2,
    BookOpen,
    Briefcase,
    CheckCircle2,
    ShieldCheck,
    CalendarCheck,
    LayoutDashboard,
    FileText,
    Minus,
    Square,
    Copy,
    X,
    Play,
    RotateCcw,
    Clock,
    Download,
    Check,
    Loader2,
    Maximize2,
    Gamepad2,
    ListTodo,
    Trophy,
    FolderOpen,
    LogIn
} from 'lucide-react';

const ERP_NAV_ITEMS = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard', path: 'student-workspace' },
    { id: 'exams', icon: ClipboardList, label: 'Live Exams', path: 'live-exams', badge: '2' },
    { id: 'practice', icon: BookOpen, label: 'Practice Arena', path: 'practice-arena' },
    { id: 'coding', icon: Code2, label: 'Coding Lab', path: 'coding-lab' },
    { id: 'attendance', icon: CalendarCheck, label: 'Attendance', path: 'attendance' },
    { id: 'placements', icon: Briefcase, label: 'Placements', path: 'placements', badge: '3' },
    { id: 'materials', icon: FileText, label: 'Materials', path: 'study-materials' },
];

/* Small Windows-style Desktop Shortcut Icons -> click navigates to /login */
const DESKTOP_SHORTCUTS = [
    {
        id: 'exams',
        label: 'Exams',
        hint: 'Proctored MCQ & Coding',
        icon: ClipboardList,
        bg: 'bg-[#004AAD]',
        iconColor: 'text-white',
    },
    {
        id: 'games',
        label: 'Games',
        hint: 'AlgoPlay Arena',
        icon: Gamepad2,
        bg: 'bg-violet-600',
        iconColor: 'text-white',
    },
    {
        id: 'todo',
        label: 'To-Do',
        hint: 'Daily Study Tasks',
        icon: ListTodo,
        bg: 'bg-emerald-600',
        iconColor: 'text-white',
    },
    {
        id: 'coding',
        label: 'Coding',
        hint: '5-Language Sandbox',
        icon: Code2,
        bg: 'bg-slate-900',
        iconColor: 'text-sky-300',
    },
    {
        id: 'practice',
        label: 'Practice',
        hint: '50-Question Sets',
        icon: BookOpen,
        bg: 'bg-sky-600',
        iconColor: 'text-white',
    },
    {
        id: 'attendance',
        label: 'Attendance',
        hint: 'Live Session Log',
        icon: CalendarCheck,
        bg: 'bg-teal-600',
        iconColor: 'text-white',
    },
    {
        id: 'placements',
        label: 'Placements',
        hint: 'Campus Drives',
        icon: Briefcase,
        bg: 'bg-amber-600',
        iconColor: 'text-white',
    },
    {
        id: 'leaderboard',
        label: 'Ranks',
        hint: 'Batch Leaderboard',
        icon: Trophy,
        bg: 'bg-orange-500',
        iconColor: 'text-white',
    },
    {
        id: 'notes',
        label: 'Notes',
        hint: 'Batch Materials',
        icon: FolderOpen,
        bg: 'bg-indigo-600',
        iconColor: 'text-white',
    },
];

/* Taskbar quick-launch pins -> click navigates to /login */
const TASKBAR_SHORTCUTS = [
    { id: 'exams', label: 'Exams', icon: ClipboardList },
    { id: 'games', label: 'AlgoPlay Games', icon: Gamepad2 },
    { id: 'todo', label: 'To-Do List', icon: ListTodo },
    { id: 'coding', label: 'Coding Lab', icon: Code2 },
    { id: 'placements', label: 'Placements', icon: Briefcase },
];

/* ───────────────────────── Interactive Tab Views ───────────────────────── */

const ErpPaneContent = ({ activeNav, isMaximized }) => {
    const [codeState, setCodeState] = useState('idle'); // 'idle' | 'running' | 'passed'
    const [appliedJobs, setAppliedJobs] = useState({ 'Data Analyst Intern': true });

    const handleRunCode = () => {
        if (codeState === 'running') return;
        setCodeState('running');
        setTimeout(() => setCodeState('passed'), 520);
    };

    const toggleApply = (role) => {
        setAppliedJobs((prev) => ({ ...prev, [role]: !prev[role] }));
    };

    if (activeNav === 'exams') {
        return (
            <div className="space-y-4 animate-[erpFadeIn_240ms_cubic-bezier(0.22,1,0.36,1)]">
                <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                    <div>
                        <p className="text-[11px] font-medium text-slate-500">Batch Schedule · CSE-A</p>
                        <p className="text-sm font-semibold text-slate-950 mt-0.5">Live &amp; Upcoming Assessments</p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[11px] font-semibold">
                        <ShieldCheck size={12} /> Fullscreen Enforced
                    </span>
                </div>

                <div className="space-y-3">
                    {[
                        {
                            title: 'Java, Data Structures & Coding — Unit Test 3',
                            sections: ['30 MCQs', '2 Coding'],
                            time: '60 min · Live Now',
                            live: true,
                        },
                        {
                            title: 'DBMS, SQL Queries & Normalization Assessment',
                            sections: ['40 MCQs', '1 SQL Lab'],
                            time: '45 min · Tomorrow, 10:30 AM',
                            live: false,
                        },
                        {
                            title: 'Aptitude & Logical Reasoning — Mid-Term Mock',
                            sections: ['50 MCQs'],
                            time: '60 min · Fri, 2:00 PM',
                            live: false,
                        },
                    ].map((exam) => (
                        <div
                            key={exam.title}
                            className={`rounded-xl border p-4 transition-colors ${
                                exam.live
                                    ? 'border-[#004AAD]/25 bg-[#F4F8FD]'
                                    : 'border-slate-200/90 bg-white hover:border-slate-300'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                    {exam.sections.map((s) => (
                                        <span
                                            key={s}
                                            className={`px-2 py-0.5 rounded text-[10.5px] font-semibold ${
                                                exam.live
                                                    ? 'bg-[#004AAD] text-white'
                                                    : 'bg-slate-100 text-slate-700'
                                            }`}
                                        >
                                            {s}
                                        </span>
                                    ))}
                                </div>
                                <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                                    <Clock size={11} /> {exam.time}
                                </span>
                            </div>
                            <p className="text-[13.5px] font-semibold text-slate-950 mt-2">{exam.title}</p>
                            {exam.live && (
                                <div className="mt-3 flex items-center justify-between text-xs">
                                    <span className="text-slate-500">Tab-switch &amp; copy-paste locked</span>
                                    <Link
                                        to="/login"
                                        className="font-semibold text-[#004AAD] hover:underline inline-flex items-center gap-1"
                                    >
                                        Enter Exam Room <ArrowRight size={13} />
                                    </Link>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (activeNav === 'practice') {
        return (
            <div className="space-y-4 animate-[erpFadeIn_240ms_cubic-bezier(0.22,1,0.36,1)]">
                <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                    <div>
                        <p className="text-[11px] font-medium text-slate-500">58 Sets · 2,900 Questions</p>
                        <p className="text-sm font-semibold text-slate-950 mt-0.5">Category &amp; Chapter Practice Arena</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-md bg-[#004AAD]/[0.08] text-[#004AAD] text-[11px] font-semibold">
                        50 Qs / Paper
                    </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    {[
                        { name: 'Aptitude', sets: '15 Sets', pct: 74, bar: 'bg-[#004AAD]' },
                        { name: 'Logical Reasoning', sets: '15 Sets', pct: 62, bar: 'bg-sky-500' },
                        { name: 'Soft Skills', sets: '14 Sets', pct: 85, bar: 'bg-emerald-600' },
                        { name: 'Demo & Basics', sets: '14 Sets', pct: 90, bar: 'bg-indigo-600' },
                    ].map((cat) => (
                        <div key={cat.name} className="rounded-xl border border-slate-200/90 bg-[#F8FAFC] p-3.5">
                            <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-slate-900">{cat.name}</span>
                                <span className="font-mono font-semibold text-slate-700">{cat.pct}%</span>
                            </div>
                            <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                                <div className={`h-full rounded-full ${cat.bar}`} style={{ width: `${cat.pct}%` }} />
                            </div>
                            <p className="mt-2 text-[11px] text-slate-500">{cat.sets} · Pause &amp; Resume</p>
                        </div>
                    ))}
                </div>

                <div className="rounded-xl border border-slate-200/90 divide-y divide-slate-100 overflow-hidden">
                    {[
                        { name: 'Chapter 3 · Time, Speed & Distance', meta: '50 Qs · 45 min', tag: 'Resume Q24' },
                        { name: 'Practice Exam 5 · Quantitative Mix', meta: '50 Qs · 60 min', tag: 'Start Test' },
                    ].map((set) => (
                        <div key={set.name} className="px-3.5 py-2.5 bg-white flex items-center justify-between gap-3 text-xs">
                            <div className="min-w-0">
                                <p className="font-semibold text-slate-800 truncate">{set.name}</p>
                                <p className="text-[11px] text-slate-500">{set.meta}</p>
                            </div>
                            <Link
                                to="/login"
                                className="shrink-0 px-2.5 py-1 rounded-md bg-[#004AAD]/[0.08] hover:bg-[#004AAD] text-[#004AAD] hover:text-white font-semibold transition-colors"
                            >
                                {set.tag}
                            </Link>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (activeNav === 'coding') {
        return (
            <div className="space-y-4 animate-[erpFadeIn_240ms_cubic-bezier(0.22,1,0.36,1)]">
                <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                    <div>
                        <p className="text-[11px] font-medium text-slate-500">Python 3 · Java · C++ · C · JS</p>
                        <p className="text-sm font-semibold text-slate-950 mt-0.5">Interactive Coding Sandbox</p>
                    </div>
                    <button
                        type="button"
                        onClick={handleRunCode}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#004AAD] hover:bg-[#003882] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                        {codeState === 'running' ? (
                            <Loader2 size={12} className="animate-spin" />
                        ) : (
                            <Play size={12} />
                        )}
                        {codeState === 'running' ? 'Running...' : 'Run Tests'}
                    </button>
                </div>

                <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#0B1220] text-slate-100">
                    <div className="px-3.5 py-2 bg-[#111B2E] border-b border-slate-800 flex items-center justify-between text-[11px] font-mono">
                        <span className="text-sky-300">solution.py · Two Sum Target</span>
                        <span className="text-slate-400">O(n) time</span>
                    </div>
                    <pre
                        className={`p-4 font-mono ${
                            isMaximized ? 'text-[13px] leading-6' : 'text-[11.5px] leading-5'
                        } text-slate-200 overflow-x-auto`}
                    >
{`def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target - n in seen:
            return [seen[target - n], i]
        seen[n] = i`}
                    </pre>
                    <div className="px-3.5 py-2.5 bg-[#0F172A] border-t border-slate-800 flex items-center justify-between text-[11.5px]">
                        {codeState === 'idle' && (
                            <span className="text-slate-400">Click &ldquo;Run Tests&rdquo; to execute public cases</span>
                        )}
                        {codeState === 'running' && (
                            <span className="text-sky-300 font-medium">Executing Python 3 sandbox...</span>
                        )}
                        {codeState === 'passed' && (
                            <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                                <CheckCircle2 size={13} /> 2/2 Public Tests Passed · 38 ms
                            </span>
                        )}
                        <span className="font-mono text-slate-500">Private: Auto-graded</span>
                    </div>
                </div>
            </div>
        );
    }

    if (activeNav === 'attendance') {
        return (
            <div className="space-y-4 animate-[erpFadeIn_240ms_cubic-bezier(0.22,1,0.36,1)]">
                <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                    <div>
                        <p className="text-[11px] font-medium text-slate-500">Semester 6 · Live Log</p>
                        <p className="text-sm font-semibold text-slate-950 mt-0.5">Course-Wise Attendance</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold">
                        92.4% Safe
                    </span>
                </div>

                <div className="space-y-3">
                    {[
                        { course: 'Java & Data Structures Lab', attended: '19 / 20 sessions', pct: 95 },
                        { course: 'Quantitative Aptitude & LSRW', attended: '16 / 18 sessions', pct: 89 },
                        { course: 'Full-Stack Web Engineering', attended: '14 / 15 sessions', pct: 93 },
                    ].map((row) => (
                        <div key={row.course} className="rounded-xl border border-slate-200/90 bg-[#F8FAFC] p-3.5">
                            <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-slate-900">{row.course}</span>
                                <span className="font-mono font-semibold text-[#004AAD]">{row.pct}%</span>
                            </div>
                            <div className="mt-2 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                                <div className="h-full rounded-full bg-[#004AAD]" style={{ width: `${row.pct}%` }} />
                            </div>
                            <p className="mt-1.5 text-[11px] text-slate-500">{row.attended} · Above 75% criterion</p>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (activeNav === 'placements') {
        return (
            <div className="space-y-4 animate-[erpFadeIn_240ms_cubic-bezier(0.22,1,0.36,1)]">
                <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                    <div>
                        <p className="text-[11px] font-medium text-slate-500">Campus Placement Cell</p>
                        <p className="text-sm font-semibold text-slate-950 mt-0.5">Eligible Hiring Drives</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-md bg-[#004AAD]/[0.08] text-[#004AAD] text-[11px] font-semibold">
                        3 Open Drives
                    </span>
                </div>

                <div className="space-y-3">
                    {[
                        { role: 'Associate Software Engineer', org: 'Product Tech Partner · 2026 Batch', ctc: '6.5 LPA' },
                        { role: 'Cloud & DevOps Trainee', org: 'Enterprise Systems Drive', ctc: '5.8 LPA' },
                        { role: 'Data Analyst Intern', org: 'Analytics Partner Cohort', ctc: '25k / mo' },
                    ].map((job) => {
                        const isApplied = !!appliedJobs[job.role];
                        return (
                            <div
                                key={job.role}
                                className="rounded-xl border border-slate-200/90 bg-white p-3.5 flex items-center justify-between gap-3"
                            >
                                <div className="min-w-0">
                                    <p className="text-[13px] font-semibold text-slate-950 truncate">{job.role}</p>
                                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">{job.org}</p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    <span className="text-[11px] font-mono font-semibold text-slate-700">{job.ctc}</span>
                                    <button
                                        type="button"
                                        onClick={() => toggleApply(job.role)}
                                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                                            isApplied
                                                ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                                                : 'bg-[#004AAD] hover:bg-[#003882] text-white'
                                        }`}
                                    >
                                        {isApplied && <Check size={11} />}
                                        {isApplied ? 'Applied' : 'Apply'}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    }

    if (activeNav === 'materials') {
        return (
            <div className="space-y-4 animate-[erpFadeIn_240ms_cubic-bezier(0.22,1,0.36,1)]">
                <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                    <div>
                        <p className="text-[11px] font-medium text-slate-500">Trainer Shared Repository</p>
                        <p className="text-sm font-semibold text-slate-950 mt-0.5">Batch Study Materials</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                        Synced
                    </span>
                </div>

                <div className="space-y-2.5">
                    {[
                        { title: 'Unit 3 · Trees, Heaps & Graph Traversal.pdf', meta: 'DSA Module · 2.4 MB' },
                        { title: 'SQL Joins & Window Functions Lab Sheet.pdf', meta: 'DBMS Track · 1.8 MB' },
                        { title: 'Quantitative Aptitude Formula Deck.pdf', meta: 'Placement Prep · 3.1 MB' },
                        { title: 'System Design Primer for Freshers.pdf', meta: 'Interview Prep · 1.5 MB' },
                    ].map((file) => (
                        <div
                            key={file.title}
                            className="rounded-xl border border-slate-200/90 bg-[#F8FAFC] px-3.5 py-3 flex items-center justify-between gap-3"
                        >
                            <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 truncate">{file.title}</p>
                                <p className="text-[11px] text-slate-500 mt-0.5">{file.meta}</p>
                            </div>
                            <Link
                                to="/login"
                                className="shrink-0 w-7 h-7 rounded-lg bg-white border border-slate-200 hover:border-[#004AAD] text-slate-600 hover:text-[#004AAD] flex items-center justify-center transition-colors"
                                aria-label={`Open ${file.title}`}
                            >
                                <Download size={13} />
                            </Link>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    // Default: Dashboard
    return (
        <div className="space-y-4 animate-[erpFadeIn_240ms_cubic-bezier(0.22,1,0.36,1)]">
            <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                <div>
                    <p className="text-[11px] font-medium text-slate-500">Semester 6 · CSE Batch A</p>
                    <p className="text-sm font-semibold text-slate-950 mt-0.5">
                        Academic &amp; Assessment Overview
                    </p>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-[#004AAD]/[0.08] text-[#004AAD] text-[11px] font-semibold">
                    Active Cohort
                </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
                {[
                    { label: 'Attendance', value: '92.4%', tone: 'text-emerald-700' },
                    { label: 'Avg. Score', value: '84.6%', tone: 'text-[#004AAD]' },
                    { label: 'Batch Rank', value: '#5', tone: 'text-slate-950' },
                ].map((kpi) => (
                    <div key={kpi.label} className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-3">
                        <p className="text-[10.5px] font-medium text-slate-500">{kpi.label}</p>
                        <p className={`text-base sm:text-lg font-semibold font-mono mt-1 ${kpi.tone}`}>
                            {kpi.value}
                        </p>
                    </div>
                ))}
            </div>

            <div className="rounded-xl border border-[#004AAD]/20 bg-[#F4F8FD] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#004AAD]">
                        <ShieldCheck size={13} />
                        Scheduled Proctored Exam
                    </span>
                    <span className="text-[11px] font-mono font-medium text-slate-600">60 min</span>
                </div>
                <div>
                    <p className="text-[13.5px] font-semibold text-slate-950">
                        Java, Data Structures &amp; Coding — Unit Test 3
                    </p>
                    <p className="text-[11.5px] text-slate-600 mt-1">
                        Section A: 30 MCQs · Section B: 2 Coding Problems · Fullscreen Locked
                    </p>
                </div>
                <div className="pt-1 flex items-center justify-between">
                    <span className="text-[11px] text-slate-500">Auto-save enabled</span>
                    <Link
                        to="/login"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#004AAD] hover:underline"
                    >
                        Open Portal <ArrowRight size={13} />
                    </Link>
                </div>
            </div>

            <div className="rounded-xl border border-slate-200/90 overflow-hidden divide-y divide-slate-100">
                {[
                    { title: 'Aptitude — Practice Series 4', tag: '50 Qs', score: '88%' },
                    { title: 'SQL & Normalization Lab', tag: 'Coding', score: '92%' },
                    { title: 'LSRW Verbal Diagnostic', tag: '40 Qs', score: '82%' },
                ].map((row) => (
                    <div
                        key={row.title}
                        className="px-3.5 py-2.5 bg-white flex items-center justify-between gap-3 text-xs"
                    >
                        <span className="font-medium text-slate-800 truncate">{row.title}</span>
                        <div className="flex items-center gap-2.5 shrink-0">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-[10.5px] font-medium text-slate-600">
                                {row.tag}
                            </span>
                            <span className="font-mono font-semibold text-[#004AAD]">{row.score}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

/* ───────────────────────── Reusable Window Frame ───────────────────────── */

const ErpWindowShell = ({
    activeNav,
    setActiveNav,
    isMaximized,
    onMinimize,
    onToggleMaximize,
    onClose,
}) => {
    const activeItem = ERP_NAV_ITEMS.find((i) => i.id === activeNav) || ERP_NAV_ITEMS[0];

    return (
        <div
            className={`w-full rounded-2xl border border-slate-200/90 bg-white overflow-hidden flex flex-col ${
                isMaximized
                    ? 'shadow-[0_36px_100px_-20px_rgba(8,20,38,0.6)] max-w-5xl max-h-[88vh]'
                    : 'shadow-[0_24px_64px_-24px_rgba(11,25,44,0.20)] h-full'
            }`}
        >
            {/* Windows-Style Interactive Title Bar */}
            <div className="h-11 pl-3.5 pr-0 bg-[#0B192C] text-white flex items-center justify-between gap-2 select-none shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-6 h-6 rounded-md bg-white p-0.5 flex items-center justify-center shrink-0">
                        <img
                            src="/assets/cropped-New-logo-footer-270x270.png"
                            alt="Ethnotech"
                            className="w-full h-full object-contain"
                        />
                    </div>
                    <span className="text-[11.5px] font-mono text-slate-300 truncate">
                        erp.ethnotech.in / <span className="text-white">{activeItem.path}</span>
                    </span>
                </div>

                <div className="flex items-center h-full shrink-0">
                    <span className="hidden sm:inline-flex items-center gap-1.5 mr-3 px-2.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 text-[10.5px] font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        Live Sync
                    </span>

                    <div className="flex items-center h-full border-l border-white/10">
                        <button
                            type="button"
                            onClick={onMinimize}
                            title="Minimize to Ethnotech Desktop"
                            aria-label="Minimize window"
                            className="w-11 h-full flex items-center justify-center text-slate-300 hover:bg-white/12 hover:text-white transition-colors cursor-pointer"
                        >
                            <Minus size={14} strokeWidth={2} />
                        </button>
                        <button
                            type="button"
                            onClick={onToggleMaximize}
                            title={isMaximized ? 'Restore Down' : 'Maximize Workspace'}
                            aria-label={isMaximized ? 'Restore window' : 'Maximize window'}
                            className="w-11 h-full flex items-center justify-center text-slate-300 hover:bg-white/12 hover:text-white transition-colors cursor-pointer"
                        >
                            {isMaximized ? <Copy size={12} strokeWidth={2} /> : <Square size={12} strokeWidth={2} />}
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            title="Close to Ethnotech Start Menu"
                            aria-label="Close window"
                            className="w-11 h-full flex items-center justify-center text-slate-300 hover:bg-[#E81123] hover:text-white transition-colors cursor-pointer"
                        >
                            <X size={15} strokeWidth={2} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Interactive ERP Split Interior */}
            <div className="grid grid-cols-1 sm:grid-cols-12 flex-1 min-h-0 overflow-y-auto">
                <aside className="sm:col-span-4 flex flex-col justify-between border-b sm:border-b-0 sm:border-r border-slate-200 bg-[#F8FAFC] p-3.5 sm:p-4">
                    <div>
                        <p className="hidden sm:block px-2.5 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Student ERP
                        </p>
                        <div className="flex sm:flex-col gap-1 overflow-x-auto sm:overflow-visible pb-1 sm:pb-0">
                            {ERP_NAV_ITEMS.map((item) => {
                                const isActive = item.id === activeNav;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => setActiveNav(item.id)}
                                        className={`shrink-0 sm:w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs transition-all cursor-pointer ${
                                            isActive
                                                ? 'bg-[#004AAD] text-white font-semibold shadow-2xs'
                                                : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-950 font-medium'
                                        }`}
                                    >
                                        <span className="inline-flex items-center gap-2">
                                            <item.icon size={14} />
                                            <span>{item.label}</span>
                                        </span>
                                        {item.badge && (
                                            <span
                                                className={`hidden sm:inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-semibold ${
                                                    isActive
                                                        ? 'bg-white/20 text-white'
                                                        : 'bg-[#004AAD]/10 text-[#004AAD]'
                                                }`}
                                            >
                                                {item.badge}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="hidden sm:block mt-4 pt-3.5 border-t border-slate-200">
                        <div className="rounded-xl overflow-hidden border border-slate-200 bg-white">
                            <div className="h-20 overflow-hidden bg-slate-100">
                                <img
                                    src="/assets/campus/hd/hero-login.jpg"
                                    alt="Ethnotech Academy students"
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <div className="p-2.5">
                                <p className="text-[11px] font-semibold text-slate-900 leading-tight">
                                    80+ Partner Colleges
                                </p>
                                <p className="text-[10px] text-slate-500 mt-0.5">
                                    Unified Campus Network
                                </p>
                            </div>
                        </div>
                    </div>
                </aside>

                <div className={`sm:col-span-8 bg-white ${isMaximized ? 'p-6 sm:p-8' : 'p-5 sm:p-6'}`}>
                    <ErpPaneContent activeNav={activeNav} isMaximized={isMaximized} />
                </div>
            </div>
        </div>
    );
};

/* ───────────────────────── Main Interactive Hero OS Stage ───────────────────────── */

const HeroErpWindow = () => {
    const navigate = useNavigate();
    // 'open' | 'minimizing' | 'minimized' | 'closing' | 'closed' | 'maximized'
    const [winState, setWinState] = useState('open');
    const [activeNav, setActiveNav] = useState('dashboard');
    const [clock, setClock] = useState(() =>
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    );

    useEffect(() => {
        const timer = setInterval(() => {
            setClock(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        }, 30000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        if (winState !== 'maximized') return;
        const onKey = (e) => {
            if (e.key === 'Escape') setWinState('open');
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [winState]);

    const handleMinimize = () => {
        if (winState === 'maximized') {
            setWinState('minimized');
            return;
        }
        setWinState('minimizing');
        setTimeout(() => setWinState('minimized'), 240);
    };

    const handleClose = () => {
        if (winState === 'maximized') {
            setWinState('closed');
            return;
        }
        setWinState('closing');
        setTimeout(() => setWinState('closed'), 220);
    };

    const handleRestore = (targetNav) => {
        if (targetNav) setActiveNav(targetNav);
        setWinState('open');
    };

    const handleToggleMaximize = () => {
        setWinState((prev) => (prev === 'maximized' ? 'open' : 'maximized'));
    };

    const openLogin = () => navigate('/login');

    const isWindowVisible = winState === 'open' || winState === 'minimizing' || winState === 'closing';

    return (
        <>
            {/* Fixed-Height Hero Stage (zero vertical page jump) */}
            <div className="relative w-full min-h-[505px] rounded-2xl">
                <style>{`
                    @keyframes erpFadeIn {
                        from { opacity: 0; transform: translateY(6px); }
                        to { opacity: 1; transform: translateY(0); }
                    }
                    @keyframes erpRestore {
                        0% { opacity: 0; transform: translateY(28px) scale(0.88); }
                        100% { opacity: 1; transform: translateY(0) scale(1); }
                    }
                    @keyframes erpDockBounce {
                        0% { transform: translateY(10px) scale(0.92); opacity: 0; }
                        60% { transform: translateY(-3px) scale(1.03); opacity: 1; }
                        100% { transform: translateY(0) scale(1); opacity: 1; }
                    }
                `}</style>

                {/* ── STATE 1: LIVE ERP WINDOW ── */}
                {isWindowVisible && (
                    <div
                        className="h-full transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] origin-bottom"
                        style={
                            winState === 'minimizing'
                                ? { transform: 'translateY(48px) scale(0.76)', opacity: 0 }
                                : winState === 'closing'
                                ? { transform: 'scale(0.92)', opacity: 0 }
                                : { animation: 'erpRestore 320ms cubic-bezier(0.22,1,0.36,1)' }
                        }
                    >
                        <ErpWindowShell
                            activeNav={activeNav}
                            setActiveNav={setActiveNav}
                            isMaximized={false}
                            onMinimize={handleMinimize}
                            onToggleMaximize={handleToggleMaximize}
                            onClose={handleClose}
                        />
                    </div>
                )}

                {/* ── STATE 2: MINIMIZED → WINDOWS-STYLE ETHNOTECH DESKTOP + SHORTCUT ICONS + TASKBAR ── */}
                {winState === 'minimized' && (
                    <div className="relative w-full h-[505px] rounded-2xl overflow-hidden border border-slate-200/90 shadow-[0_24px_64px_-24px_rgba(11,25,44,0.24)] bg-[#0B192C] flex flex-col justify-between animate-[erpFadeIn_260ms_cubic-bezier(0.22,1,0.36,1)]">
                        {/* Campus Wallpaper Backdrop */}
                        <img
                            src="/assets/campus/hd/classroom.jpg"
                            alt="Ethnotech Academy Desktop Wallpaper"
                            className="absolute inset-0 w-full h-full object-cover scale-105"
                        />
                        <div
                            className="absolute inset-0"
                            style={{
                                background:
                                    'linear-gradient(145deg, rgba(8,20,38,0.88) 0%, rgba(11,25,44,0.72) 52%, rgba(0,56,130,0.82) 100%)',
                            }}
                        />

                        {/* Top Subtle Status Row */}
                        <div className="relative z-10 px-5 pt-3.5 flex items-center justify-between text-[11px] text-white/85">
                            <span className="inline-flex items-center gap-2 font-medium">
                                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                                Ethnotech Campus OS · Click any app to sign in
                            </span>
                            <span className="font-mono text-white/80">{clock}</span>
                        </div>

                        {/* Middle Desktop Grid: Left Small Windows App Icons + Right Ethnotech Restore Widget */}
                        <div className="relative z-10 flex-1 grid grid-cols-12 gap-4 px-5 py-4 items-center min-h-0">
                            {/* Left 7 Cols: 9 Small Crisp Desktop Icons -> Navigate to /login */}
                            <div className="col-span-7 sm:col-span-7 grid grid-cols-3 gap-2">
                                {DESKTOP_SHORTCUTS.map((app, idx) => (
                                    <button
                                        key={app.id}
                                        type="button"
                                        onClick={openLogin}
                                        title={`Sign in to open ${app.label} (${app.hint})`}
                                        style={{
                                            animation: `erpDockBounce 320ms cubic-bezier(0.22,1,0.36,1) ${idx * 22}ms both`,
                                        }}
                                        className="group flex flex-col items-center justify-center rounded-xl py-2.5 px-1.5 border border-transparent hover:border-white/25 hover:bg-white/14 backdrop-blur-[2px] transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
                                    >
                                        <div
                                            className={`w-10 h-10 rounded-xl ${app.bg} ${app.iconColor} shadow-[0_8px_18px_-6px_rgba(0,0,0,0.5)] border border-white/20 flex items-center justify-center transition-transform duration-200 group-hover:scale-105`}
                                        >
                                            <app.icon size={18} strokeWidth={2} />
                                        </div>
                                        <span className="mt-1.5 text-[11px] font-medium text-white drop-shadow-xs truncate max-w-full">
                                            {app.label}
                                        </span>
                                    </button>
                                ))}
                            </div>

                            {/* Right 5 Cols: Floating Ethnotech Brand Widget to Restore ERP */}
                            <div className="col-span-5 sm:col-span-5 flex flex-col items-center justify-center">
                                <div
                                    className="w-full rounded-2xl bg-slate-950/45 backdrop-blur-xl border border-white/18 p-4 sm:p-5 text-center flex flex-col items-center shadow-xl"
                                    style={{ animation: 'erpDockBounce 360ms cubic-bezier(0.22,1,0.36,1)' }}
                                >
                                    <button
                                        type="button"
                                        onClick={() => handleRestore()}
                                        className="group relative flex flex-col items-center cursor-pointer focus:outline-none"
                                    >
                                        <div className="relative w-18 h-18 sm:w-20 sm:h-20 rounded-2xl bg-white p-3 shadow-[0_16px_40px_-10px_rgba(0,0,0,0.55)] border border-white/70 flex items-center justify-center transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-105">
                                            <img
                                                src="/assets/cropped-New-logo-footer-270x270.png"
                                                alt="Ethnotech Academy"
                                                className="w-full h-full object-contain"
                                            />
                                            <span className="absolute -top-2 -right-2 min-w-[22px] h-[22px] px-1 rounded-full bg-[#004AAD] text-white text-[10px] font-semibold border-2 border-white flex items-center justify-center shadow-sm">
                                                2
                                            </span>
                                        </div>
                                        <span className="mt-3 text-xs sm:text-[13px] font-semibold text-white tracking-tight">
                                            Ethnotech ERP
                                        </span>
                                        <span className="mt-1.5 inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white text-[#004AAD] text-[11px] font-semibold shadow-xs group-hover:bg-sky-50 transition-colors">
                                            <Maximize2 size={10} />
                                            Restore
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={openLogin}
                                        className="mt-3 w-full pt-2.5 border-t border-white/15 inline-flex items-center justify-center gap-1.5 text-[11px] font-medium text-sky-200 hover:text-white transition-colors cursor-pointer"
                                    >
                                        <LogIn size={11} />
                                        Student Sign In
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Windows-11 Style Frosted Taskbar */}
                        <div className="relative z-10 h-13 px-4 bg-slate-950/70 backdrop-blur-xl border-t border-white/15 flex items-center justify-between gap-2">
                            <div className="text-[10.5px] text-slate-300 hidden sm:block">
                                80+ Colleges
                            </div>

                            {/* Centered Taskbar Icons: Ethnotech Restore + Quick Login Shortcuts + Mentra */}
                            <div className="flex items-center gap-1.5 mx-auto sm:mx-0">
                                <button
                                    type="button"
                                    onClick={() => handleRestore()}
                                    title="Restore Ethnotech Student ERP"
                                    className="relative w-9 h-9 rounded-xl bg-white/18 hover:bg-white/28 border border-white/25 p-1.5 flex items-center justify-center transition-all hover:-translate-y-0.5 cursor-pointer"
                                >
                                    <img
                                        src="/assets/cropped-New-logo-footer-270x270.png"
                                        alt="Restore Ethnotech ERP"
                                        className="w-full h-full object-contain"
                                    />
                                    <span className="absolute -bottom-1 w-4 h-1 rounded-full bg-sky-400" />
                                </button>

                                <span className="w-px h-5 bg-white/15 mx-0.5" />

                                {TASKBAR_SHORTCUTS.map((app) => (
                                    <button
                                        key={app.id}
                                        type="button"
                                        onClick={openLogin}
                                        title={`Sign in to open ${app.label}`}
                                        className="w-9 h-9 rounded-xl bg-white/8 hover:bg-white/20 border border-white/10 text-slate-200 hover:text-white flex items-center justify-center transition-all hover:-translate-y-0.5 cursor-pointer"
                                    >
                                        <app.icon size={16} />
                                    </button>
                                ))}

                                {/* Mentra Assistant Quick Pin -> Login */}
                                <button
                                    type="button"
                                    onClick={openLogin}
                                    title="Sign in to chat with Mentra"
                                    className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/22 border border-white/15 p-1 flex items-center justify-center transition-all hover:-translate-y-0.5 cursor-pointer overflow-hidden"
                                >
                                    <img
                                        src="/assets/mentra-avatar.png"
                                        alt="Mentra"
                                        className="w-full h-full object-contain rounded-full"
                                    />
                                </button>
                            </div>

                            <div className="text-right leading-tight hidden sm:block">
                                <p className="text-[11px] font-mono text-white">{clock}</p>
                                <p className="text-[9.5px] text-slate-400">Online</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* ── STATE 3: CLOSED → WINDOWS START LAUNCHPAD (ALL SMALL ICONS -> /login) ── */}
                {winState === 'closed' && (
                    <div className="relative w-full h-[505px] rounded-2xl overflow-hidden border border-slate-200/90 shadow-[0_24px_64px_-24px_rgba(11,25,44,0.20)] bg-gradient-to-br from-[#0B192C] via-[#0F2340] to-[#081426] text-white p-6 sm:p-7 flex flex-col justify-between animate-[erpFadeIn_260ms_cubic-bezier(0.22,1,0.36,1)]">
                        {/* Top Bar */}
                        <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
                            <div className="inline-flex items-center gap-2.5">
                                <div className="w-9 h-9 rounded-xl bg-white p-1.5 flex items-center justify-center shadow-xs">
                                    <img
                                        src="/assets/cropped-New-logo-footer-270x270.png"
                                        alt="Ethnotech Academy"
                                        className="w-full h-full object-contain"
                                    />
                                </div>
                                <div className="leading-tight">
                                    <p className="text-[13px] font-semibold text-white">
                                        Ethnotech App Launcher
                                    </p>
                                    <p className="text-[11px] text-slate-400">
                                        Click any app icon to sign in to Student Portal
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => handleRestore('dashboard')}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors cursor-pointer"
                            >
                                <RotateCcw size={13} />
                                Reopen Preview
                            </button>
                        </div>

                        {/* Compact 9-App Start Grid + Mentra */}
                        <div className="my-auto py-3">
                            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                                {DESKTOP_SHORTCUTS.map((app) => (
                                    <button
                                        key={app.id}
                                        type="button"
                                        onClick={openLogin}
                                        title={`Sign in to open ${app.label}`}
                                        className="group rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 hover:border-sky-400/40 py-3 px-2 flex flex-col items-center justify-center text-center transition-all hover:-translate-y-0.5 cursor-pointer"
                                    >
                                        <div
                                            className={`w-10 h-10 rounded-xl ${app.bg} ${app.iconColor} flex items-center justify-center shadow-sm transition-transform group-hover:scale-105`}
                                        >
                                            <app.icon size={18} />
                                        </div>
                                        <span className="mt-2 text-[11px] font-semibold text-white">
                                            {app.label}
                                        </span>
                                        <span className="text-[9.5px] text-slate-400 truncate max-w-full mt-0.5">
                                            {app.hint}
                                        </span>
                                    </button>
                                ))}

                                {/* 10th Tile: Mentra Assistant -> Login */}
                                <button
                                    type="button"
                                    onClick={openLogin}
                                    title="Sign in to open Mentra"
                                    className="group rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 hover:border-sky-400/40 py-3 px-2 flex flex-col items-center justify-center text-center transition-all hover:-translate-y-0.5 cursor-pointer"
                                >
                                    <div className="w-10 h-10 rounded-xl bg-white p-1 flex items-center justify-center shadow-sm transition-transform group-hover:scale-105">
                                        <img
                                            src="/assets/mentra-avatar.png"
                                            alt="Mentra"
                                            className="w-full h-full object-contain rounded-full"
                                        />
                                    </div>
                                    <span className="mt-2 text-[11px] font-semibold text-white">
                                        Mentra
                                    </span>
                                    <span className="text-[9.5px] text-slate-400 truncate max-w-full mt-0.5">
                                        LMS Guide
                                    </span>
                                </button>
                            </div>
                        </div>

                        {/* Bottom Action Row */}
                        <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs">
                            <span className="text-slate-400 text-[11px]">
                                Skill India &amp; NSDC Partner
                            </span>
                            <Link
                                to="/login"
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#004AAD] hover:bg-[#1460C7] text-white font-semibold transition-colors"
                            >
                                Student Portal Login <ArrowRight size={13} />
                            </Link>
                        </div>
                    </div>
                )}

                {/* ── STATE 4: PLACEHOLDER WHILE MAXIMIZED OVERLAY IS OPEN ── */}
                {winState === 'maximized' && (
                    <div className="w-full h-[505px] rounded-2xl border-2 border-dashed border-slate-300 bg-[#F8FAFC] flex flex-col items-center justify-center text-center p-8 space-y-3">
                        <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 p-2.5 flex items-center justify-center shadow-xs">
                            <img
                                src="/assets/cropped-New-logo-footer-270x270.png"
                                alt="Ethnotech Academy"
                                className="w-full h-full object-contain"
                            />
                        </div>
                        <p className="text-sm font-semibold text-slate-800">
                            Workspace Expanded in Full View
                        </p>
                        <button
                            type="button"
                            onClick={() => setWinState('open')}
                            className="text-xs font-semibold text-[#004AAD] hover:underline cursor-pointer"
                        >
                            Return to inline view
                        </button>
                    </div>
                )}
            </div>

            {/* ── MAXIMIZED CINEMA OVERLAY MODAL ── */}
            {winState === 'maximized' && (
                <div
                    className="fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 animate-[erpFadeIn_220ms_cubic-bezier(0.22,1,0.36,1)]"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setWinState('open');
                    }}
                >
                    <ErpWindowShell
                        activeNav={activeNav}
                        setActiveNav={setActiveNav}
                        isMaximized={true}
                        onMinimize={handleMinimize}
                        onToggleMaximize={handleToggleMaximize}
                        onClose={handleClose}
                    />
                </div>
            )}
        </>
    );
};

export default HeroErpWindow;
