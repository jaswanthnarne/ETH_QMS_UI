import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import {
    School, BookOpen, Users, FileText, TrendingUp, Loader2, Activity,
    ChevronRight, Building2, UserPlus, Download, ShieldCheck, User,
    GraduationCap, Trash2, Copy, Book, Clock, Upload, Database, Layers, Send,
    ArrowLeftRight, CalendarCheck, Briefcase, FileSpreadsheet, Trophy, ClipboardCheck
} from 'lucide-react';
import {
    AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer
} from 'recharts';
import useAuthStore from '../store/authStore';
import useCollegeStore from '../store/collegeStore';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import ActivityHeatmapGraph from '../components/common/ActivityHeatmapGraph';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const MetricCell = ({ label, value, icon: Icon, loading, onClick, subtext }) => (
    <div
        onClick={onClick}
        className={`px-5 py-4 flex flex-col justify-between gap-2 transition-colors ${onClick ? 'cursor-pointer hover:bg-slate-50/90' : ''}`}
    >
        <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 truncate">{label}</span>
            <Icon size={15} className="text-slate-400 shrink-0" />
        </div>
        {loading ? (
            <div className="h-7 w-16 bg-slate-100 animate-pulse rounded" />
        ) : (
            <div className="flex items-baseline gap-2">
                <span className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums leading-none">
                    {value}
                </span>
                {subtext && <span className="text-xs text-slate-400">{subtext}</span>}
            </div>
        )}
    </div>
);

/* ── Audit Action Helpers ── */
const ACTION_ICONS = {
    CREATE_COLLEGE: { icon: GraduationCap, color: 'text-slate-600', bg: 'bg-slate-100' },
    UPDATE_COLLEGE: { icon: GraduationCap, color: 'text-slate-600', bg: 'bg-slate-100' },
    DELETE_COLLEGE: { icon: Trash2, color: 'text-rose-600', bg: 'bg-rose-50' },
    CREATE_TRAINER: { icon: User, color: 'text-slate-600', bg: 'bg-slate-100' },
    DELETE_TRAINER: { icon: Trash2, color: 'text-rose-600', bg: 'bg-rose-50' },
    CREATE_EXAM: { icon: FileText, color: 'text-slate-600', bg: 'bg-slate-100' },
    DELETE_EXAM: { icon: Trash2, color: 'text-rose-600', bg: 'bg-rose-50' },
    CLONE_EXAM: { icon: Copy, color: 'text-slate-600', bg: 'bg-slate-100' },
    BULK_IMPORT_QUESTIONS: { icon: Book, color: 'text-slate-600', bg: 'bg-slate-100' },
};
const ACTION_LABELS = {
    CREATE_COLLEGE: 'Created College', UPDATE_COLLEGE: 'Updated College',
    DELETE_COLLEGE: 'Deleted College', CREATE_TRAINER: 'Created Trainer',
    DELETE_TRAINER: 'Deleted Trainer', CREATE_EXAM: 'Created Exam',
    DELETE_EXAM: 'Deleted Exam', CLONE_EXAM: 'Cloned Exam',
    BULK_IMPORT_QUESTIONS: 'Bulk Imported Questions',
};

const getActionMeta = (action) => ACTION_ICONS[action] || { icon: ShieldCheck, color: 'text-slate-600', bg: 'bg-slate-100' };

const formatTimeAgo = (iso) => {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
};

/* ── Custom Chart Tooltip ── */
const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-slate-900 text-white p-3 rounded-xl border border-slate-800 shadow-2xl text-xs">
                <p className="font-bold mb-1">{label}</p>
                {payload.map((p, i) => (
                    <div key={i} className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color || p.fill }} />
                        <span>{p.name}: <b>{p.value}</b></span>
                    </div>
                ))}
            </div>
        );
    }
    return null;
};

const Dashboard = () => {
    const navigate = useNavigate();
    const { collegeId: paramCollegeId } = useParams();
    const location = useLocation();
    const { user, token } = useAuthStore();
    const { selectedCollegeId: storeCollegeId, selectedCollegeName, setSelectedCollege, clearSelectedCollege } = useCollegeStore();
    const urlCollegeMatch = location.pathname.match(/^\/college\/([a-f0-9]{24})/i);
    const selectedCollegeId = paramCollegeId || (urlCollegeMatch ? urlCollegeMatch[1] : null) || storeCollegeId;

    useEffect(() => {
        if (user) {
            if (user.role === 'college_admin' && user.collegeId) {
                navigate(`/college/${user.collegeId}/dashboard`);
            } else if (user.role === 'placement' && selectedCollegeId) {
                navigate(`/college/${selectedCollegeId}/placement/dashboard`);
            } else if (['regional_manager', 'asst_rm'].includes(user.role) && selectedCollegeId) {
                navigate(`/college/${selectedCollegeId}/dashboard`);
            }
        }
    }, [user, selectedCollegeId, navigate]);

    const [assignedCollegesList, setAssignedCollegesList] = useState([]);
    const [fetchingColleges, setFetchingColleges] = useState(false);

    useEffect(() => {
        if (user && ['regional_manager', 'asst_rm', 'placement'].includes(user.role) && !selectedCollegeId) {
            const fetchAssignedColleges = async () => {
                setFetchingColleges(true);
                try {
                    const res = await axios.get(`${API}/admin/colleges`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    setAssignedCollegesList(res.data.data || []);
                } catch (e) {
                    console.error('Failed to load assigned colleges', e);
                } finally {
                    setFetchingColleges(false);
                }
            };
            fetchAssignedColleges();
        }
    }, [user, token, selectedCollegeId]);

    const [stats, setStats] = useState({ colleges: 0, courses: 0, trainers: 0, exams: 0, attempts: 0, batches: 0, students: 0 });
    const [loading, setLoading] = useState(true);
    const [recentLogs, setRecentLogs] = useState([]);
    const [logsLoading, setLogsLoading] = useState(true);
    const [analytics, setAnalytics] = useState(null);
    const [analyticsLoading, setAnalyticsLoading] = useState(true);

    // College logo upload / details hooks (declared at top to prevent rules of hooks violation)
    const logoInputRef = useRef(null);
    const [uploadingLogo, setUploadingLogo] = useState(false);
    const [collegeData, setCollegeData] = useState(null);

    // Fetch college details (for logo)
    useEffect(() => {
        if (!selectedCollegeId || !token) return;
        const fetchCollege = async () => {
            try {
                const res = await axios.get(`${API}/admin/colleges/${selectedCollegeId}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setCollegeData(res.data.data);
            } catch (e) { console.error('Failed to fetch college details', e); }
        };
        fetchCollege();
    }, [selectedCollegeId, token]);

    // Fetch dashboard stats
    useEffect(() => {
        const fetchStats = async () => {
            setLoading(true);
            try {
                const url = selectedCollegeId
                    ? `${API}/admin/dashboard-stats?collegeId=${selectedCollegeId}`
                    : `${API}/admin/dashboard-stats`;
                const res = await axios.get(url, { headers: { Authorization: `Bearer ${token}` } });
                setStats(res.data.data);
            } catch (error) { console.error('Failed to fetch stats', error); }
            finally { setLoading(false); }
        };
        if (token) fetchStats();
    }, [token, selectedCollegeId]);

    // Fetch real audit logs for recent activity
    useEffect(() => {
        const fetchLogs = async () => {
            setLogsLoading(true);
            try {
                let url = `${API}/audit/logs?limit=5&page=1`;
                const cid = selectedCollegeId || (user?.role === 'college_admin' ? user.collegeId : null);
                if (cid) {
                    url += `&collegeId=${cid}`;
                }
                const res = await axios.get(url, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setRecentLogs(res.data.data || []);
            } catch (error) { console.error('Failed to fetch audit logs', error); }
            finally { setLogsLoading(false); }
        };
        if (token) fetchLogs();
    }, [token, selectedCollegeId, user]);

    // Fetch real analytics for performance charts
    useEffect(() => {
        const fetchAnalytics = async () => {
            setAnalyticsLoading(true);
            try {
                let url = `${API}/analytics/college-stats?days=7`;
                if (selectedCollegeId) {
                    const cid = user.role === 'college_admin' ? user.collegeId : selectedCollegeId;
                    url = `${API}/analytics/college-stats?collegeId=${cid}&days=7`;
                }
                const res = await axios.get(url, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setAnalytics(res.data.data);
            } catch (error) { console.error('Failed to fetch analytics', error); }
            finally { setAnalyticsLoading(false); }
        };
        if (token) fetchAnalytics();
    }, [token, selectedCollegeId, user]);

    const handleExport = async (type, id, title) => {
        try {
            const params = new URLSearchParams({ type });
            if (id && id !== 'all') params.set('id', id);
            const response = await axios.get(`${API}/analytics/export?${params}`, {
                headers: { Authorization: `Bearer ${token}` }, responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `${title}_Report.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) { alert('Export failed. Please try again.'); }
    };

    const statCards = [
        { label: 'Colleges', value: stats.colleges, icon: School, roles: ['super_admin', 'ops_admin'], path: '/admin/colleges' },
        { label: 'Courses', value: stats.courses, icon: BookOpen, path: '/admin/courses' },
        { label: 'Trainers', value: stats.trainers || 0, icon: UserPlus, path: '/admin/trainers' },
        { label: 'Exam Submissions', value: stats.attempts || 0, icon: Users, path: '/analytics' },
    ];

    /* ── Active Trainers Panel (Global view) ── */
    const ActiveTrainersPanel = () => (
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col h-full">
            <div className="flex items-center justify-between pb-3.5 mb-3 border-b border-slate-100">
                <h3 className="text-sm font-semibold text-slate-900">Active Trainers</h3>
                <button onClick={() => navigate('/admin/trainers')} className="text-xs font-medium text-[#3D7690] hover:underline flex items-center gap-0.5 cursor-pointer">
                    Manage <ChevronRight size={13} />
                </button>
            </div>
            
            <div className="divide-y divide-slate-100 flex-1 overflow-y-auto max-h-64">
                {loading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="flex gap-3 py-3">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 animate-pulse flex-shrink-0" />
                            <div className="flex-1 space-y-2 py-0.5">
                                <div className="h-3.5 bg-slate-100 animate-pulse rounded w-3/4" />
                                <div className="h-3 bg-slate-50 animate-pulse rounded w-1/2" />
                            </div>
                        </div>
                    ))
                ) : !stats.activeTrainers || stats.activeTrainers.length === 0 ? (
                    <div className="py-8 text-center text-slate-400">
                        <p className="text-xs">No trainers available</p>
                    </div>
                ) : (
                    stats.activeTrainers.map((trainer) => (
                        <div key={trainer.id} className="flex items-center gap-3 py-2.5">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center font-semibold text-xs shrink-0">
                                {trainer.initials}
                            </div>
                            <div className="flex-1 min-w-0">
                                <h4 className="text-sm font-medium text-slate-900 truncate">{trainer.name}</h4>
                                <p className="text-xs text-slate-500 truncate">{trainer.collegeName}</p>
                            </div>
                            <span className="text-xs font-medium text-slate-600 tabular-nums shrink-0">
                                {trainer.testsDone} tests
                            </span>
                        </div>
                    ))
                )}
            </div>
        </div>
    );

    /* ── Recent Activity Panel (shared by both views) ── */
    const RecentActivityPanel = () => (
        <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between pb-3.5 mb-3 border-b border-slate-100">
                <h3 className="text-sm font-semibold text-slate-900">Recent Activity</h3>
                <button onClick={() => navigate(selectedCollegeId ? `/college/${selectedCollegeId}/admin/audit` : '/admin/audit')} className="text-xs font-medium text-[#3D7690] hover:underline flex items-center gap-0.5 cursor-pointer">
                    Audit log <ChevronRight size={13} />
                </button>
            </div>
            <div className="divide-y divide-slate-100">
                {logsLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className="flex gap-3 py-3">
                            <div className="w-7 h-7 rounded-md bg-slate-100 animate-pulse flex-shrink-0" />
                            <div className="flex-1 space-y-2">
                                <div className="h-3.5 bg-slate-100 animate-pulse rounded w-3/4" />
                                <div className="h-3 bg-slate-50 animate-pulse rounded w-1/2" />
                            </div>
                        </div>
                    ))
                ) : recentLogs.length === 0 ? (
                    <div className="py-10 text-center">
                        <p className="text-xs text-slate-400">No activity recorded yet</p>
                    </div>
                ) : (
                    recentLogs.map((log) => {
                        const meta = getActionMeta(log.action);
                        const IconComp = meta.icon;
                        return (
                            <div key={log._id} className="flex items-center justify-between gap-3 py-2.5">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className={`w-7 h-7 rounded-md ${meta.bg} flex items-center justify-center flex-shrink-0`}>
                                        <IconComp size={13} className={meta.color} />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium text-slate-900 truncate">
                                            {ACTION_LABELS[log.action] || log.action}
                                        </p>
                                        <p className="text-xs text-slate-500 truncate">
                                            {log.targetName || '—'} · {log.userName}
                                        </p>
                                    </div>
                                </div>
                                <span className="text-[11px] text-slate-400 font-mono whitespace-nowrap shrink-0">
                                    {formatTimeAgo(log.createdAt)}
                                </span>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );

    /* ── Performance Charts Panel ── */
    const PerformancePanel = () => (
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 sm:p-6">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-100">
                <div>
                    <h3 className="text-sm font-semibold text-slate-900">Assessment Performance</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Submission trends and score distribution over the last 7 days</p>
                </div>
                {analytics?.summary && (
                    <div className="hidden sm:flex items-center gap-5">
                        <div className="text-right">
                            <p className="text-[11px] font-medium text-slate-500">Pass Rate</p>
                            <p className="text-base font-semibold text-slate-900 tabular-nums">{analytics.summary.passRate}%</p>
                        </div>
                        <div className="w-px h-7 bg-slate-200" />
                        <div className="text-right">
                            <p className="text-[11px] font-medium text-slate-500">Avg Score</p>
                            <p className="text-base font-semibold text-slate-900 tabular-nums">{analytics.summary.avgScore}%</p>
                        </div>
                    </div>
                )}
            </div>

            {analyticsLoading ? (
                <div className="h-56 flex items-center justify-center">
                    <Loader2 size={22} className="animate-spin text-slate-300" />
                </div>
            ) : !analytics || !analytics.timeline || analytics.timeline.every(t => t.attempts === 0) ? (
                <div className="h-52 flex items-center justify-center bg-slate-50/70 rounded-lg border border-dashed border-slate-200">
                    <div className="text-center">
                        <p className="text-sm font-medium text-slate-500">No assessment submissions in the last 7 days</p>
                        <p className="text-xs text-slate-400 mt-1">Submission charts populate automatically as students complete exams.</p>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                    {/* Timeline Chart */}
                    <div className="lg:col-span-3 h-60">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                            <AreaChart data={analytics.timeline}>
                                <defs>
                                    <linearGradient id="dashGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#5899B5" stopOpacity={0.14} />
                                        <stop offset="95%" stopColor="#5899B5" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} dy={8} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                                <Tooltip content={<CustomTooltip />} />
                                <Area type="monotone" dataKey="attempts" name="Submissions" stroke="#5899B5" strokeWidth={2} fillOpacity={1} fill="url(#dashGrad)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Score Distribution */}
                    <div className="lg:col-span-2 h-60">
                        <p className="text-xs font-medium text-slate-500 mb-3">Score Distribution</p>
                        <ResponsiveContainer width="100%" height="90%" minWidth={0}>
                            <BarChart data={analytics.distribution} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                                <XAxis type="number" hide />
                                <YAxis dataKey="range" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#475569' }} width={55} />
                                <Tooltip content={<CustomTooltip />} />
                                <Bar dataKey="count" name="Students" fill="#5899B5" radius={[0, 3, 3, 0]} barSize={14} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}
        </div>
    );

    // ═══════════════ Global view (no college selected) ═══════════════
    // ═══════════════ Global / Landing view (no college selected) ═══════════════
    if (!selectedCollegeId) {
        if (user && ['regional_manager', 'asst_rm', 'placement'].includes(user.role)) {
            const handleCollegeSelect = (c) => {
                setSelectedCollege(c._id, c.name, c.code);
                if (user.role === 'placement') {
                    navigate(`/college/${c._id}/placement/dashboard`);
                } else {
                    navigate(`/college/${c._id}/dashboard`);
                }
            };

            const capabilities = user.role === 'regional_manager' ? [
                { title: 'Scoped Access Scope', desc: 'Allows viewing and monitoring only the colleges assigned to you.', icon: ShieldCheck, color: 'text-[#5899B5] bg-blue-50' },
                { title: 'Training & Log Reviews', desc: 'Inspect trainer sessions, progress entries, and classroom locations.', icon: BookOpen, color: 'text-indigo-600 bg-indigo-50' },
                { title: 'Student & Batch Directories', desc: 'Monitor active cohorts, USN rosters, and student enrollment records.', icon: Users, color: 'text-purple-600 bg-purple-50' },
                { title: 'Write Protections Enabled', desc: 'All creation, editing, imports, and deletion rights are disabled.', icon: ShieldCheck, color: 'text-amber-600 bg-amber-50' },
            ] : user.role === 'placement' ? [
                { title: 'Campus Placements Management', desc: 'Publish job drives, set dynamic eligibility rules, and track candidate progress.', icon: School, color: 'text-[#5899B5] bg-blue-50' },
                { title: 'Assigned Batch Targeting', desc: 'Select specific course cohorts and batches when posting career opportunities.', icon: BookOpen, color: 'text-indigo-600 bg-indigo-50' },
                { title: 'Review Applicants & Resumes', desc: 'Audit applicant lists, evaluation scores, and download candidate resumes.', icon: Users, color: 'text-purple-600 bg-purple-50' },
                { title: 'Institutional Directories', desc: 'Access read-only views of institution courses, trainers, and enrolled students.', icon: ShieldCheck, color: 'text-amber-600 bg-amber-50' },
            ] : [
                { title: 'Scoped Assistant Access', desc: 'Allows assistant monitoring of your assigned colleges context.', icon: ShieldCheck, color: 'text-[#5899B5] bg-blue-50' },
                { title: 'View Academic Performance', desc: 'View exams, allotments, syllabus details, and audit records.', icon: FileText, color: 'text-indigo-600 bg-indigo-50' },
                { title: 'Attendance Analytics', desc: 'Check student attendance history and log records for trainer compliance.', icon: Activity, color: 'text-purple-600 bg-purple-50' },
                { title: 'Write Protections Enabled', desc: 'System editing, logo uploads, and batch modifications are disabled.', icon: ShieldCheck, color: 'text-amber-600 bg-amber-50' },
            ];

            return (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {/* Header banner */}
                    <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.02)]">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                            <div className="space-y-1.5">
                                <span className="inline-block text-[10px] font-bold text-[#5899B5] bg-[#5899B5]/10 px-3 py-1 rounded-full uppercase tracking-wider">
                                    {user.role === 'regional_manager' ? 'Regional Manager' : user.role === 'placement' ? 'Placement Officer' : 'Asst Regional Manager'} Scoped Session
                                </span>
                                <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
                                    Welcome to your <span className="text-[#5899B5]">Management Workspace</span>
                                </h1>
                                <p className="text-sm text-slate-500 max-w-xl">
                                    Select one of the institutions below to load its workspace.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        {/* Left: Role Details and capabilities */}
                        <div className="lg:col-span-5 space-y-6">
                            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-6">
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900">Your Access Privileges</h3>
                                    <p className="text-xs text-slate-500 mt-1">Below is an overview of what your manager account role can do on the platform.</p>
                                </div>

                                <div className="space-y-4">
                                    {capabilities.map((cap, i) => (
                                        <div key={i} className="flex gap-4 p-3 rounded-2xl hover:bg-slate-50 transition-colors">
                                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${cap.color}`}>
                                                <cap.icon size={18} />
                                            </div>
                                            <div className="space-y-0.5">
                                                <h4 className="text-xs font-bold text-slate-800">{cap.title}</h4>
                                                <p className="text-[11px] text-slate-500 leading-relaxed">{cap.desc}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Right: College context selection cards */}
                        <div className="lg:col-span-7 space-y-6">
                            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                                <div className="border-b border-slate-100 pb-4 mb-6">
                                    <h3 className="text-lg font-bold text-slate-900">Assigned College Contexts</h3>
                                    <p className="text-xs text-slate-500 mt-1">Please select one of the assigned institutions below to load its workspace.</p>
                                </div>

                                {fetchingColleges ? (
                                    <div className="flex justify-center items-center py-20">
                                        <Loader2 className="animate-spin text-[#5899B5]" size={36} />
                                    </div>
                                ) : assignedCollegesList.length === 0 ? (
                                    <div className="p-12 text-center">
                                        <School className="mx-auto text-slate-300 mb-4" size={48} />
                                        <h4 className="font-bold text-slate-800 text-sm">No Colleges Assigned</h4>
                                        <p className="text-xs text-slate-400 mt-2">Your account does not have any mapped colleges. Please contact support.</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        {assignedCollegesList.map((c) => (
                                            <div
                                                key={c._id}
                                                onClick={() => handleCollegeSelect(c)}
                                                className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4 hover:border-[#5899B5] hover:bg-slate-50/40 transition-colors cursor-pointer group"
                                            >
                                                <div className="flex items-center gap-3.5">
                                                    <div className="w-11 h-11 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                                                        {c.logoUrl ? (
                                                            <img src={c.logoUrl} alt={`${c.name} logo`} className="w-full h-full object-contain p-1" />
                                                        ) : (
                                                            <span className="text-slate-700 font-bold text-base uppercase">
                                                                {c.name.charAt(0)}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <span className="text-[11px] font-mono font-medium text-slate-500">
                                                            {c.code}
                                                        </span>
                                                        <h4 className="text-sm font-semibold text-slate-900 truncate group-hover:text-[#3D7690]">
                                                            {c.name}
                                                        </h4>
                                                    </div>
                                                </div>

                                                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-medium text-[#3D7690]">
                                                    <span>Open workspace</span>
                                                    <ChevronRight size={14} />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        // Otherwise, render general Platform Dashboard for global admins
        const visibleCards = statCards.filter(card => !card.roles || card.roles.includes(user?.role));
        const gridColsClass = visibleCards.length === 4
            ? 'grid-cols-2 lg:grid-cols-4'
            : 'grid-cols-1 sm:grid-cols-3';

        return (
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                            Platform Overview
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                            Institutional summary, active trainers, and recent system activity
                        </p>
                    </div>
                    <button
                        onClick={() => handleExport('overall', null, 'Overall_Platform')}
                        title="Exports all student attempt data across every college, course and exam as a multi-sheet Excel file"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                        <Download size={14} className="text-slate-500" /> Export Master Report
                    </button>
                </div>

                {/* Unified KPI Bar */}
                <div className={`bg-white rounded-xl border border-slate-200 grid ${gridColsClass} divide-y sm:divide-y-0 sm:divide-x divide-slate-100 overflow-hidden`}>
                    {visibleCards.map((card, i) => (
                        <MetricCell
                            key={i}
                            label={card.label}
                            value={card.value}
                            icon={card.icon}
                            loading={loading}
                            onClick={card.path ? () => navigate(card.path) : undefined}
                        />
                    ))}
                </div>

                {/* GitHub-Style Daily Time & Activity Graph */}
                <ActivityHeatmapGraph
                    userId={user?._id || user?.id || user?.email || 'admin'}
                    userName={`${user?.firstName || ''} ${user?.lastName || ''}`.trim() || user?.username}
                    auditLogs={recentLogs}
                />

                {/* Active Trainers + Recent Activity */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <ActiveTrainersPanel />
                    <div className="lg:col-span-2">
                        <RecentActivityPanel />
                    </div>
                </div>
            </div>
        );
    }

    const handleLogoUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) { alert('File size exceeds the 5MB limit.'); return; }
        const formData = new FormData();
        formData.append('logo', file);
        setUploadingLogo(true);
        try {
            const res = await axios.post(
                `${API}/admin/colleges/${selectedCollegeId}/logo`,
                formData,
                { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' } }
            );
            setCollegeData(res.data.data);
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to upload logo');
        } finally {
            setUploadingLogo(false);
            if (logoInputRef.current) logoInputRef.current.value = '';
        }
    };

    const passRateValue = analytics?.summary?.passRate || 0;

    const collegeMetrics = [
        { label: 'Mapped Courses', value: stats.courses, icon: BookOpen, path: `/college/${selectedCollegeId}/admin/courses` },
        { label: 'Active Trainers', value: stats.trainers || 0, icon: UserPlus, path: `/college/${selectedCollegeId}/admin/trainers` },
        { label: 'Batches', value: stats.batches || 0, icon: Layers, path: `/college/${selectedCollegeId}/admin/batches` },
        { label: 'Enrolled Students', value: stats.students || 0, icon: Users, path: `/college/${selectedCollegeId}/admin/batches` },
        { label: 'Submissions', value: stats.attempts || 0, icon: GraduationCap, path: `/college/${selectedCollegeId}/admin/allotments` },
        { label: 'Pass Rate', value: `${passRateValue}%`, icon: TrendingUp, path: `/college/${selectedCollegeId}/analytics` },
    ];

    const workspaceSections = [
        {
            heading: 'Academics & People',
            items: [
                { title: 'College ERP Hub', subtitle: 'Overview of mapped courses, batches & roster', icon: Building2, path: `/college/${selectedCollegeId}/overview` },
                { title: 'Courses', subtitle: 'Curriculum mapping and module setup', icon: BookOpen, path: `/college/${selectedCollegeId}/admin/courses` },
                { title: 'Batches & Students', subtitle: 'Cohorts, student rosters & Excel import', icon: Layers, path: `/college/${selectedCollegeId}/admin/batches` },
                { title: 'Trainers', subtitle: 'Facilitators, exam access & activity logs', icon: UserPlus, path: `/college/${selectedCollegeId}/admin/trainers` },
            ]
        },
        {
            heading: 'Assessments & Proctoring',
            items: [
                { title: 'Exams', subtitle: 'Create, schedule & publish exams', icon: FileText, path: `/college/${selectedCollegeId}/admin/exams` },
                { title: 'Practice Exams', subtitle: 'Categories, series & chapter-wise drills', icon: ClipboardCheck, path: `/college/${selectedCollegeId}/admin/practice-exams` },
                { title: 'Question Bank', subtitle: 'Course-wise named banks & modules', icon: Database, path: `/college/${selectedCollegeId}/admin/question-bank` },
                { title: 'Allotments & Live Keys', subtitle: 'Active exam keys & live waiting rooms', icon: Send, path: `/college/${selectedCollegeId}/admin/allotments` },
            ]
        },
        {
            heading: 'Operations & Reporting',
            items: [
                { title: 'Study Materials', subtitle: 'Notes, PDFs & reference resources', icon: FileSpreadsheet, path: `/college/${selectedCollegeId}/admin/study-materials` },
                { title: 'Attendance Register', subtitle: 'Day-wise batch attendance logs', icon: CalendarCheck, path: `/college/${selectedCollegeId}/admin/attendance` },
                { title: 'Training Logs', subtitle: 'Daily session progress & topics covered', icon: Book, path: `/college/${selectedCollegeId}/admin/logs` },
                { title: 'Campus Placements', subtitle: 'Job drives, eligibility & applicants', icon: Briefcase, path: `/college/${selectedCollegeId}/placement/dashboard` },
                { title: 'Leaderboard & Analytics', subtitle: 'Rankings, score trends & Excel exports', icon: Trophy, path: `/college/${selectedCollegeId}/admin/leaderboard` },
            ]
        }
    ];

    const currentDate = new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const isReadOnly = ['regional_manager', 'asst_rm'].includes(user?.role);

    return (
        <div className="space-y-6">
            {/* ── Clean Institutional Header ── */}
            <div className="bg-white rounded-xl border border-slate-200 px-6 py-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex items-center gap-4 min-w-0">
                    <div
                        onClick={isReadOnly ? undefined : () => logoInputRef.current?.click()}
                        className={`relative group w-14 h-14 rounded-lg border border-slate-200 flex items-center justify-center overflow-hidden bg-slate-50 flex-shrink-0 ${isReadOnly ? 'cursor-default' : 'cursor-pointer hover:border-slate-300'}`}
                        title={isReadOnly ? undefined : 'Click to update college logo'}
                    >
                        {collegeData?.logoUrl ? (
                            <img src={collegeData.logoUrl} alt={`${selectedCollegeName} logo`} className="w-full h-full object-contain p-1" />
                        ) : (
                            <span className="text-slate-700 font-bold text-xl uppercase">
                                {(selectedCollegeName || 'C').charAt(0)}
                            </span>
                        )}
                        {!isReadOnly && (
                            <div className="absolute inset-0 bg-slate-900/50 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                {uploadingLogo ? (
                                    <Loader2 size={15} className="text-white animate-spin" />
                                ) : (
                                    <Upload size={14} className="text-white" />
                                )}
                            </div>
                        )}
                    </div>
                    <input type="file" ref={logoInputRef} onChange={handleLogoUpload} accept="image/*" className="hidden" />

                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight truncate">
                                {selectedCollegeName || 'College Workspace'}
                            </h1>
                            {collegeData?.code && (
                                <span className="px-2 py-0.5 bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-mono font-semibold rounded">
                                    {collegeData.code}
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-2">
                            <span className="text-emerald-700 font-medium">Active Partner</span>
                            <span className="text-slate-300">·</span>
                            <span>{currentDate}</span>
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap gap-2.5 items-center shrink-0">
                    {user && ['regional_manager', 'asst_rm'].includes(user.role) && (
                        <button
                            onClick={() => {
                                clearSelectedCollege();
                                navigate('/dashboard');
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                        >
                            <ArrowLeftRight size={14} className="text-slate-500" /> Switch College
                        </button>
                    )}
                    <button
                        onClick={() => handleExport('college_profile', selectedCollegeId, collegeData?.code || 'College')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                        <Download size={14} className="text-slate-500" /> Export College Profile
                    </button>
                </div>
            </div>

            {/* ── Unified Key Metrics Strip ── */}
            <div className="bg-white rounded-xl border border-slate-200 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 overflow-hidden">
                {collegeMetrics.map((m, i) => (
                    <MetricCell
                        key={i}
                        label={m.label}
                        value={m.value}
                        icon={m.icon}
                        loading={loading || (m.label === 'Pass Rate' && analyticsLoading)}
                        onClick={m.path ? () => navigate(m.path) : undefined}
                    />
                ))}
            </div>

            {/* ── Performance Overview ── */}
            <PerformancePanel />

            {/* ── GitHub-Style Daily Time & Activity Graph ── */}
            <ActivityHeatmapGraph
                userId={user?._id || user?.id || user?.email || 'admin'}
                userName={`${user?.firstName || ''} ${user?.lastName || ''}`.trim() || user?.username}
                auditLogs={recentLogs}
            />

            {/* ── Active Trainers + Recent Activity ── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
                    <div className="flex items-center justify-between pb-3.5 mb-3 border-b border-slate-100">
                        <h3 className="text-sm font-semibold text-slate-900">Active Trainers</h3>
                        <button onClick={() => navigate(`/college/${selectedCollegeId}/admin/trainers`)} className="text-xs font-medium text-[#3D7690] hover:underline flex items-center gap-0.5 cursor-pointer">
                            Manage <ChevronRight size={13} />
                        </button>
                    </div>

                    <div className="divide-y divide-slate-100 flex-1 overflow-y-auto max-h-72">
                        {loading ? (
                            Array.from({ length: 3 }).map((_, i) => (
                                <div key={i} className="flex gap-3 py-3">
                                    <div className="w-8 h-8 rounded-lg bg-slate-100 animate-pulse flex-shrink-0" />
                                    <div className="flex-1 space-y-2 py-0.5">
                                        <div className="h-3.5 bg-slate-100 animate-pulse rounded w-3/4" />
                                        <div className="h-3 bg-slate-50 animate-pulse rounded w-1/2" />
                                    </div>
                                </div>
                            ))
                        ) : !stats.activeTrainers || stats.activeTrainers.length === 0 ? (
                            <div className="py-8 text-center text-slate-400">
                                <p className="text-xs">No trainers assigned yet</p>
                            </div>
                        ) : (
                            stats.activeTrainers.map((trainer) => (
                                <div key={trainer.id} className="flex items-center gap-3 py-2.5">
                                    <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center font-semibold text-xs shrink-0">
                                        {trainer.initials}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h4 className="text-sm font-medium text-slate-900 truncate">{trainer.name}</h4>
                                        <p className="text-xs text-slate-500 truncate">{trainer.collegeName}</p>
                                    </div>
                                    <span className="text-xs font-medium text-slate-600 tabular-nums shrink-0">
                                        {trainer.testsDone} tests
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="lg:col-span-2">
                    <RecentActivityPanel />
                </div>
            </div>

            {/* ── Structured Workspace Directory (Grouped ERP Modules) ── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {workspaceSections.map((group) => (
                    <div key={group.heading} className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col">
                        <div className="px-5 py-3.5 bg-slate-50/70 border-b border-slate-100">
                            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                {group.heading}
                            </h3>
                        </div>
                        <div className="divide-y divide-slate-100">
                            {group.items.map((item) => (
                                <button
                                    key={item.path}
                                    type="button"
                                    onClick={() => navigate(item.path)}
                                    className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer group"
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <item.icon size={16} className="text-slate-400 group-hover:text-[#3D7690] transition-colors shrink-0" />
                                        <div className="min-w-0">
                                            <div className="text-sm font-medium text-slate-800 group-hover:text-slate-950 truncate">
                                                {item.title}
                                            </div>
                                            <div className="text-xs text-slate-500 truncate mt-0.5">
                                                {item.subtitle}
                                            </div>
                                        </div>
                                    </div>
                                    <ChevronRight size={15} className="text-slate-300 group-hover:text-slate-600 shrink-0 transition-colors" />
                                </button>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Dashboard;
