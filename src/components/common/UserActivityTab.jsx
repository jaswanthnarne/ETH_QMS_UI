import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
    Activity,
    Search,
    RefreshCw,
    Download,
    Loader2,
    LogIn,
    ClipboardList,
    Code2,
    BookOpen,
    CalendarCheck,
    Briefcase,
    FileText,
    Bot,
    Gamepad2,
    ListTodo,
    Shield,
    Compass,
    Globe,
    Monitor,
    Eye
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const CATEGORY_META = {
    all: { label: 'All Activity', color: 'bg-slate-800 text-white', badge: 'bg-slate-100 text-slate-700', icon: Activity },
    auth: { label: 'Login / Auth', color: 'bg-emerald-600 text-white', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: LogIn },
    exam: { label: 'Exams & Bank', color: 'bg-[#5899B5] text-white', badge: 'bg-sky-50 text-[#3D7690] border-sky-200', icon: ClipboardList },
    coding: { label: 'Coding', color: 'bg-indigo-600 text-white', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200', icon: Code2 },
    practice: { label: 'Practice', color: 'bg-sky-600 text-white', badge: 'bg-sky-50 text-sky-700 border-sky-200', icon: BookOpen },
    attendance: { label: 'Attendance & Logs', color: 'bg-teal-600 text-white', badge: 'bg-teal-50 text-teal-700 border-teal-200', icon: CalendarCheck },
    placement: { label: 'Placements', color: 'bg-amber-600 text-white', badge: 'bg-amber-50 text-amber-800 border-amber-200', icon: Briefcase },
    materials: { label: 'Materials', color: 'bg-cyan-600 text-white', badge: 'bg-cyan-50 text-cyan-800 border-cyan-200', icon: FileText },
    mentra: { label: 'Mentra', color: 'bg-[#3D7690] text-white', badge: 'bg-sky-50 text-[#3D7690] border-sky-200', icon: Bot },
    games: { label: 'Games', color: 'bg-violet-600 text-white', badge: 'bg-violet-50 text-violet-700 border-violet-200', icon: Gamepad2 },
    todo: { label: 'To-Do', color: 'bg-lime-700 text-white', badge: 'bg-lime-50 text-lime-800 border-lime-200', icon: ListTodo },
    navigation: { label: 'Pages Visited', color: 'bg-slate-700 text-white', badge: 'bg-slate-100 text-slate-700 border-slate-200', icon: Compass },
    admin: { label: 'Admin / Audit', color: 'bg-slate-700 text-white', badge: 'bg-slate-100 text-slate-800 border-slate-300', icon: Shield }
};

const UserActivityTab = ({ entityType, userId, token, onInspectAttempt }) => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [category, setCategory] = useState('all');
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [exporting, setExporting] = useState(false);

    useEffect(() => {
        const t = setTimeout(() => setDebouncedSearch(search), 260);
        return () => clearTimeout(t);
    }, [search]);

    const fetchLogs = useCallback(async () => {
        if (!entityType || !userId || !token) return;
        try {
            setLoading(true);
            const params = new URLSearchParams();
            if (category !== 'all') params.set('category', category);
            if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
            params.set('limit', '200');

            const res = await axios.get(
                `${API}/admin/search-users/${entityType}/${userId}/activity?${params.toString()}`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            if (res.data?.success) {
                setLogs(res.data.data || []);
            }
        } catch (err) {
            console.error('Failed to load user activity logs:', err);
        } finally {
            setLoading(false);
        }
    }, [entityType, userId, token, category, debouncedSearch]);

    useEffect(() => {
        fetchLogs();
    }, [fetchLogs]);

    const handleExportCsv = async () => {
        if (exporting) return;
        try {
            setExporting(true);
            const params = new URLSearchParams();
            if (category !== 'all') params.set('category', category);
            if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());

            const res = await axios.get(
                `${API}/admin/search-users/${entityType}/${userId}/activity/download?${params.toString()}`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                    responseType: 'blob'
                }
            );
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const a = document.createElement('a');
            a.href = url;
            a.download = `user_activity_logs_${userId}.csv`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            console.error('CSV export failed:', err);
        } finally {
            setExporting(false);
        }
    };

    const filterTabs =
        entityType === 'student'
            ? ['all', 'auth', 'exam', 'coding', 'practice', 'materials', 'placement', 'mentra', 'games', 'todo', 'navigation']
            : ['all', 'exam', 'practice', 'attendance', 'materials', 'auth', 'admin', 'navigation'];

    return (
        <div className="space-y-4">
            {/* Search & Export Controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative flex-1">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search logs by action, exam title, page, endpoint, or IP..."
                        className="w-full h-9 pl-9 pr-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:border-[#5899B5] outline-none"
                    />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={fetchLogs}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                        <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
                        Refresh
                    </button>
                    <button
                        type="button"
                        disabled={exporting || logs.length === 0}
                        onClick={handleExportCsv}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                        {exporting ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                        Export CSV
                    </button>
                </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
                {filterTabs.map((key) => {
                    const meta = CATEGORY_META[key] || CATEGORY_META.all;
                    const active = category === key;
                    return (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setCategory(key)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                                active
                                    ? meta.color
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                            }`}
                        >
                            <meta.icon size={12} />
                            {meta.label}
                        </button>
                    );
                })}
            </div>

            {/* Chronological Activity List */}
            {loading ? (
                <div className="py-14 flex flex-col items-center justify-center gap-2">
                    <Loader2 size={22} className="animate-spin text-[#5899B5]" />
                    <p className="text-xs text-slate-400">Loading complete activity trail...</p>
                </div>
            ) : logs.length === 0 ? (
                <div className="p-10 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-1">
                    <p className="text-sm font-semibold text-slate-700">No activity logs found</p>
                    <p className="text-xs text-slate-400">
                        All post-login actions (logins, pages visited, exams, code runs, materials, placements) appear here automatically.
                    </p>
                </div>
            ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 bg-white">
                    {logs.map((log) => {
                        const meta = CATEGORY_META[log.category] || CATEGORY_META.all;
                        const Icon = meta.icon;
                        const canInspect = Boolean(log.metadata?.attemptId && onInspectAttempt);

                        return (
                            <div
                                key={log._id}
                                className="px-4 py-3.5 hover:bg-slate-50/80 transition flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                            >
                                <div className="flex items-start gap-3 min-w-0">
                                    <div
                                        className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${meta.badge}`}
                                    >
                                        <Icon size={14} />
                                    </div>
                                    <div className="min-w-0 space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span
                                                className={`px-2 py-0.5 rounded border text-[10px] font-semibold uppercase ${meta.badge}`}
                                            >
                                                {log.category}
                                            </span>
                                            <span className="text-[11px] font-mono font-semibold text-slate-500">
                                                {log.action}
                                            </span>
                                        </div>
                                        <p className="text-[13px] font-medium text-slate-900 leading-snug">
                                            {log.summary}
                                        </p>
                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
                                            {log.path && (
                                                <span className="font-mono text-slate-500 truncate max-w-[260px]">
                                                    {log.method} {log.path}
                                                </span>
                                            )}
                                            {log.device && (
                                                <span className="inline-flex items-center gap-1">
                                                    <Monitor size={11} /> {log.device}
                                                </span>
                                            )}
                                            {log.ipAddress && (
                                                <span className="inline-flex items-center gap-1 font-mono">
                                                    <Globe size={11} /> {log.ipAddress}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                                    <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap">
                                        {log.createdAt
                                            ? new Date(log.createdAt).toLocaleString('en-IN', {
                                                  day: '2-digit',
                                                  month: 'short',
                                                  year: 'numeric',
                                                  hour: '2-digit',
                                                  minute: '2-digit',
                                                  second: '2-digit'
                                              })
                                            : '—'}
                                    </span>
                                    {canInspect && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onInspectAttempt(
                                                    log.metadata.attemptId,
                                                    log.metadata.kind || (log.category === 'practice' ? 'practice' : 'exam')
                                                )
                                            }
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-50 hover:bg-[#5899B5] text-[#3D7690] hover:text-white text-[11px] font-semibold transition cursor-pointer"
                                        >
                                            <Eye size={12} />
                                            View Script
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default UserActivityTab;
