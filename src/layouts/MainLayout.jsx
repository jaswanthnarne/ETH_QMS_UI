import { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { io } from 'socket.io-client';
import {
    LayoutDashboard, School, BookOpen, Users, User, FileText, BarChart3,
    LogOut, Menu, X, Bell, ChevronDown, Search, Send, Globe, ArrowLeftRight, Trophy, ShieldCheck, Database, FileSpreadsheet,
    CalendarCheck, Briefcase, Lock, CheckSquare, Gamepad2, Keyboard, Terminal, Building2, PenTool, Code2, Cpu, ClipboardCheck, SlidersHorizontal
} from 'lucide-react';
import { SocketContext } from '../contexts/SocketContext';
import useAuthStore from '../store/authStore';
import useStudentAuthStore from '../store/studentAuthStore';
import useCollegeStore from '../store/collegeStore';
import useFeatureControlStore from '../store/featureControlStore';
import { useToastStore } from '../store/toastStore';
import MentraChatbot from '../components/common/MentraChatbot';
import axios from 'axios';

const MainLayout = ({ children }) => {
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const { user, logout, token, updateUser } = useAuthStore();
    const { student, logoutStudent, token: studentToken } = useStudentAuthStore();
    const isStudent = !!student;
    const { selectedCollegeId, selectedCollegeName, setSelectedCollege, clearSelectedCollege } = useCollegeStore();
    const { features, fetchEffectiveFeatures } = useFeatureControlStore();
    const toasts = useToastStore((state) => state.toasts);
    const removeToast = useToastStore((state) => state.remove);
    const [colleges, setColleges] = useState([]);
    const navigate = useNavigate();
    const location = useLocation();

    // Notifications State
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
    const socketRef = useRef(null);
    const lastTrackedPathRef = useRef('');

    // Track every page & tab visited after login (deduplicated so re-renders never double-log)
    useEffect(() => {
        const activeTok = isStudent ? studentToken : token;
        if (!activeTok) return;
        const fullRoute = `${location.pathname}${location.search || ''}`;
        if (lastTrackedPathRef.current === fullRoute) return;
        lastTrackedPathRef.current = fullRoute;

        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
        const params = new URLSearchParams(location.search || '');
        const tab = params.get('tab');

        const tabMeta = {
            dashboard: { cat: 'navigation', label: 'Opened Student Dashboard' },
            'meta-batch': { cat: 'navigation', label: 'Opened Meta Batch overview' },
            'enter-exam': { cat: 'exam', label: 'Opened Exam Entry room' },
            'practice-exams': { cat: 'practice', label: 'Opened Practice Exams arena' },
            'company-arena': { cat: 'coding', label: 'Opened Code2Career Coding Arena' },
            placement: { cat: 'placement', label: 'Opened Campus Placements tab' },
            attendance: { cat: 'attendance', label: 'Opened Attendance tracker' },
            todo: { cat: 'todo', label: 'Opened To-Do List' },
            'study-material': { cat: 'materials', label: 'Opened Study Materials' },
            bytebase: { cat: 'materials', label: 'Opened ByteBase language reference' },
            algoplay: { cat: 'games', label: 'Opened AlgoPlay visual games' },
            blogs: { cat: 'blogs', label: 'Opened Blogs Hub' },
            games: { cat: 'games', label: 'Opened Brain Games' },
            'type-speed': { cat: 'games', label: 'Opened Typing Speed lab' },
            profile: { cat: 'profile', label: 'Opened Profile settings' },
            security: { cat: 'auth', label: 'Opened Account Security settings' }
        };

        const info = tab && tabMeta[tab]
            ? tabMeta[tab]
            : { cat: 'navigation', label: `Visited ${location.pathname}` };

        const endpoint = isStudent ? `${apiUrl}/student/activity` : `${apiUrl}/auth/activity`;
        axios
            .post(
                endpoint,
                {
                    category: info.cat,
                    action: 'PAGE_VIEW',
                    summary: info.label,
                    path: fullRoute
                },
                { headers: { Authorization: `Bearer ${activeTok}` } }
            )
            .catch(() => {});
    }, [location.pathname, location.search, isStudent, token, studentToken]);

    const fetchNotifications = async () => {
        try {
            const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/notifications`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data.success) {
                setNotifications(res.data.data);
                setUnreadCount(res.data.unreadCount);
            }
        } catch (e) {
            console.error('Failed to fetch notifications', e);
        }
    };

    // Fetch effective dynamic feature controls for students & trainers
    useEffect(() => {
        const activeTok = isStudent ? studentToken : token;
        if (!activeTok) return;
        if (isStudent) {
            fetchEffectiveFeatures(activeTok);
        } else if (user?.role === 'trainer') {
            fetchEffectiveFeatures(activeTok, selectedCollegeId || '');
        }
    }, [isStudent, studentToken, token, user?.role, selectedCollegeId, fetchEffectiveFeatures]);

    useEffect(() => {
        const activeTok = isStudent ? studentToken : token;
        if (!activeTok) return;

        if (!isStudent && user && user.role !== 'student') {
            fetchNotifications();
        }

        // Connect socket for all authenticated users so pages can react to live updates.
        const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
        const isVercelServer = socketUrl.includes('vercel.app');
        socketRef.current = isVercelServer
            ? { on: () => { }, off: () => { }, emit: () => { }, disconnect: () => { } }
            : io(socketUrl);

        // Live sync dynamic Feature Controls for Students & Trainers
        socketRef.current.on('data_updated', (payload) => {
            if (payload?.resource === 'feature_controls') {
                if (isStudent && studentToken) {
                    fetchEffectiveFeatures(studentToken);
                } else if (user?.role === 'trainer' && token) {
                    fetchEffectiveFeatures(token, selectedCollegeId || '');
                }
            }
        });

        if (!isStudent && user && user.role !== 'student') {
            socketRef.current.on('new_notification', (data) => {
                if (data.collegeId && ['college_admin', 'trainer', 'regional_manager', 'asst_rm'].includes(user.role)) {
                    const collegesList = [
                        ...(user.collegeId ? [user.collegeId.toString()] : []),
                        ...(Array.isArray(user.assignedColleges) ? user.assignedColleges.map(id => id.toString()) : [])
                    ];
                    if (collegesList.length > 0 && !collegesList.includes(data.collegeId.toString())) {
                        return;
                    }
                }
                setNotifications(prev => [data, ...prev].slice(0, 50));
                setUnreadCount(prev => prev + 1);
            });

            if (user.role === 'trainer') {
                socketRef.current.on('data_updated', (payload) => {
                    if (payload?.resource !== 'trainers') return;
                    const targetId = payload?.data?.id;
                    if (targetId && String(targetId) !== String(user._id)) return;
                    if (typeof payload?.data?.canManageExams === 'boolean') {
                        updateUser({ canManageExams: payload.data.canManageExams });
                    } else {
                        axios
                            .get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/me`, {
                                headers: { Authorization: `Bearer ${token}` }
                            })
                            .then((res) => {
                                const fresh = res.data?.data;
                                if (fresh) {
                                    updateUser({
                                        canManageExams: Boolean(fresh.canManageExams),
                                        collegeId: fresh.collegeId,
                                        assignedColleges: fresh.assignedColleges,
                                        assignedCourses: fresh.assignedCourses
                                    });
                                }
                            })
                            .catch(() => {});
                    }
                });
            }
        }

        return () => {
            if (socketRef.current) socketRef.current.disconnect();
        };
    }, [token, studentToken, isStudent, user?._id, user?.role, selectedCollegeId]);

    // Sync latest staff/trainer permissions (e.g. canManageExams) on load without forcing re-login
    useEffect(() => {
        if (!token || isStudent || !user?._id) return;
        let cancelled = false;
        axios
            .get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/me`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then((res) => {
                if (cancelled) return;
                const fresh = res.data?.data;
                if (!fresh) return;
                const nextCanManage = Boolean(fresh.canManageExams);
                if (Boolean(user.canManageExams) !== nextCanManage) {
                    updateUser({
                        canManageExams: nextCanManage,
                        collegeId: fresh.collegeId,
                        assignedColleges: fresh.assignedColleges,
                        assignedCourses: fresh.assignedCourses
                    });
                }
            })
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, [token, isStudent, user?._id]);

    const handleMarkAsRead = async (id) => {
        try {
            const res = await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/notifications/${id}/read`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data.success) {
                setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
                setUnreadCount(prev => Math.max(0, prev - 1));
            }
        } catch (e) {
            console.error('Failed to mark read', e);
        }
    };

    const handleClearAll = async () => {
        try {
            const res = await axios.delete(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/notifications/clear`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data.success) {
                setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
                setUnreadCount(0);
            }
        } catch (e) {
            console.error('Failed to clear notifications', e);
        }
    };

    const urlCollegeMatch = location.pathname.match(/^\/college\/([a-f0-9]{24})/i);
    const urlCollegeId = urlCollegeMatch ? urlCollegeMatch[1] : null;
    const activeCollegeId = urlCollegeId || selectedCollegeId;
    const activeCollegeObj = colleges.find(c => c._id === activeCollegeId);
    const activeCollegeName = selectedCollegeName || activeCollegeObj?.name || 'College Workspace';
    const activeCollegeCode = useCollegeStore((state) => state.selectedCollegeCode) || activeCollegeObj?.code || '';
    const isIsolatedCollegeTab = Boolean(urlCollegeId);

    const prefix = activeCollegeId ? `/college/${activeCollegeId}` : '';

    const ALL_ADMINS = ['super_admin', 'ops_admin', 'ast_ops_admin', 'regional_manager', 'asst_rm', 'college_admin', 'placement'];
    const isGlobalAdmin = ['super_admin', 'ops_admin', 'ast_ops_admin', 'regional_manager', 'asst_rm', 'placement'].includes(user?.role);
    const isRegionalOrAsstRM = ['regional_manager', 'asst_rm', 'placement'].includes(user?.role);

    const isFeatureOn = (key, fallback = true) => {
        const v = features?.[key];
        return typeof v === 'boolean' ? v : fallback;
    };

    const menuItems = isStudent ? [
        // Overview
        { section: 'Overview', label: 'Dashboard', icon: LayoutDashboard, path: '/student/dashboard?tab=dashboard' },
        ...(isFeatureOn('meta_batch', true) ? [{ section: 'Overview', label: 'Meta Batch', icon: Users, path: '/student/dashboard?tab=meta-batch' }] : []),
        ...(isFeatureOn('attendance', true) ? [{ section: 'Overview', label: 'Attendance', icon: CalendarCheck, path: '/student/dashboard?tab=attendance' }] : []),
        ...(isFeatureOn('todo', true) ? [{ section: 'Overview', label: 'To-do List', icon: CheckSquare, path: '/student/dashboard?tab=todo' }] : []),
        // Assessments & Career
        ...(isFeatureOn('exams', true) ? [{ section: 'Assessments & Career', label: 'Exam', icon: FileText, path: '/student/dashboard?tab=enter-exam' }] : []),
        ...(isFeatureOn('practice_exams', true) ? [{ section: 'Assessments & Career', label: 'Practice Exams', icon: ClipboardCheck, path: '/student/dashboard?tab=practice-exams', isNew: true }] : []),
        ...(isFeatureOn('code2career', true) ? [{ section: 'Assessments & Career', label: 'Code2Career', icon: Building2, path: '/student/dashboard?tab=company-arena', isNew: true }] : []),
        ...(isFeatureOn('placements', true) ? [{ section: 'Assessments & Career', label: 'Placements', icon: Briefcase, path: '/student/dashboard?tab=placement' }] : []),
        // Learning Hub
        ...(isFeatureOn('study_material', true) ? [{ section: 'Learning Hub', label: 'Study Material', icon: BookOpen, path: '/student/dashboard?tab=study-material' }] : []),
        ...(isFeatureOn('bytebase', true) ? [{ section: 'Learning Hub', label: 'ByteBase', icon: Code2, path: '/student/dashboard?tab=bytebase', isNew: true }] : []),
        ...(isFeatureOn('algoplay', true) ? [{ section: 'Learning Hub', label: 'AlgoPlay', icon: Cpu, path: '/student/dashboard?tab=algoplay', isNew: true }] : []),
        ...(isFeatureOn('blogs', true) ? [{ section: 'Learning Hub', label: 'Blogs', icon: PenTool, path: '/student/dashboard?tab=blogs', isNew: true }] : []),
        // Skill Labs
        ...(isFeatureOn('brain_games', true) ? [{ section: 'Skill Labs', label: 'Brain Games', icon: Gamepad2, path: '/student/dashboard?tab=games' }] : []),
        ...(isFeatureOn('type_speed', true) ? [{ section: 'Skill Labs', label: 'Type Speed', icon: Keyboard, path: '/student/dashboard?tab=type-speed' }] : []),
        // Account
        { section: 'Account', label: 'Profile', icon: User, path: '/student/dashboard?tab=profile' },
        { section: 'Account', label: 'Account Security', icon: Lock, path: '/student/dashboard?tab=security' }
    ] : user?.role === 'trainer' ? [
        // Overview
        { section: 'Overview', label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
        ...(isFeatureOn('trainer_search_user', true) ? [{ section: 'Overview', label: 'Search User', icon: Search, path: '/trainer/search-user' }] : []),
        // Batches & Classroom
        { section: 'Batches & Classroom', label: 'My Batches', icon: Users, path: '/trainer/batches' },
        ...(isFeatureOn('trainer_attendance', true) ? [{ section: 'Batches & Classroom', label: 'Attendance', icon: CalendarCheck, path: '/trainer/attendance' }] : []),
        ...(isFeatureOn('trainer_study_materials', true) ? [{ section: 'Batches & Classroom', label: 'Study Materials', icon: FileSpreadsheet, path: '/trainer/study-materials' }] : []),
        // Assessments
        { section: 'Assessments', label: 'Exams', icon: FileText, path: '/trainer/exams' },
        ...(isFeatureOn('trainer_practice_exams', true) ? [{ section: 'Assessments', label: 'Practice Exams', icon: ClipboardCheck, path: '/trainer/practice-exams', isNew: true }] : []),
        ...(user?.canManageExams ? [{ section: 'Assessments', label: 'Question Bank', icon: Database, path: '/trainer/question-bank' }] : []),
        // Learning & Content
        ...(isFeatureOn('trainer_blogs', true) ? [{ section: 'Learning & Content', label: 'Blogs', icon: PenTool, path: '/trainer/blogs' }] : []),
        ...(isFeatureOn('trainer_bytebase', false) ? [{ section: 'Learning & Content', label: 'ByteBase', icon: Code2, path: '/trainer/bytebase' }] : []),
        ...(isFeatureOn('trainer_algoplay', false) ? [{ section: 'Learning & Content', label: 'AlgoPlay', icon: Cpu, path: '/trainer/algoplay' }] : []),
        // Insights & Reports
        ...(isFeatureOn('trainer_analytics', true) ? [{ section: 'Insights & Reports', label: 'Analytics', icon: BarChart3, path: '/analytics' }] : []),
        ...(isFeatureOn('trainer_reports', true) ? [{ section: 'Insights & Reports', label: 'Reports & Exports', icon: Database, path: '/reports' }] : [])
    ] : (user?.role === 'placement' && !activeCollegeId) ? [
        { section: 'Overview', label: 'Select College', icon: LayoutDashboard, path: '/dashboard' }
    ] : user?.role === 'placement' ? [
        // Placements & Lookup
        { section: 'Placements & Lookup', label: 'Placements', icon: Briefcase, path: `${prefix}/placement/dashboard` },
        { section: 'Placements & Lookup', label: 'Search User', icon: Search, path: `${prefix}/search-user` },
        { section: 'Placements & Lookup', label: 'Result Analytics', icon: BarChart3, path: `${prefix}/analytics` },
        // Academics
        { section: 'Academics', label: 'Courses', icon: BookOpen, path: `${prefix}/admin/courses` },
        { section: 'Academics', label: 'Batches', icon: Users, path: `${prefix}/admin/batches` },
        { section: 'Academics', label: 'Trainers', icon: Users, path: `${prefix}/admin/trainers` }
    ] : (isRegionalOrAsstRM && !activeCollegeId) ? [
        { section: 'Overview', label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' }
    ] : (isGlobalAdmin && !activeCollegeId) ? [
        // Overview
        { section: 'Overview', label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
        { section: 'Overview', label: 'Search User', icon: Search, path: '/search-user' },
        // Institutions & People
        { section: 'Institutions & People', label: 'Colleges', icon: School, path: '/admin/colleges' },
        { section: 'Institutions & People', label: 'Courses', icon: BookOpen, path: '/admin/courses' },
        { section: 'Institutions & People', label: 'Trainers', icon: Users, path: '/admin/trainers' },
        ...(['super_admin', 'ops_admin'].includes(user?.role) ? [{ section: 'Institutions & People', label: 'Admins & Staff', icon: ShieldCheck, path: '/admin/users' }] : []),
        // Assessments
        { section: 'Assessments', label: 'Exams', icon: FileText, path: '/admin/exams' },
        { section: 'Assessments', label: 'Practice Exams', icon: ClipboardCheck, path: '/admin/practice-exams', isNew: true },
        { section: 'Assessments', label: 'Question Bank', icon: Database, path: '/admin/question-bank' },
        { section: 'Assessments', label: 'Allotments & Live Keys', icon: Send, path: '/admin/allotments' },
        ...(['super_admin', 'ops_admin', 'ast_ops_admin'].includes(user?.role) ? [{ section: 'Assessments', label: 'Code2Career', icon: Terminal, path: '/admin/company-arena', isNew: true }] : []),
        // Classroom & Career
        { section: 'Classroom & Career', label: 'Study Materials', icon: FileSpreadsheet, path: '/trainer/study-materials' },
        { section: 'Classroom & Career', label: 'Attendance', icon: CalendarCheck, path: '/admin/attendance' },
        { section: 'Classroom & Career', label: 'Training Logs', icon: FileSpreadsheet, path: '/admin/logs' },
        { section: 'Classroom & Career', label: 'Placements', icon: Briefcase, path: '/placement/dashboard' },
        // Content & Labs
        { section: 'Content & Labs', label: 'ByteBase', icon: Code2, path: '/admin/bytebase', isNew: true },
        { section: 'Content & Labs', label: 'AlgoPlay', icon: Cpu, path: '/admin/algoplay', isNew: true },
        { section: 'Content & Labs', label: 'Blogs', icon: PenTool, path: '/blogs', isNew: true },
        // Analytics & Governance
        { section: 'Analytics & Governance', label: 'Analytics', icon: BarChart3, path: '/analytics' },
        { section: 'Analytics & Governance', label: 'Reports & Exports', icon: Database, path: '/reports' },
        ...(['super_admin', 'ops_admin', 'ast_ops_admin'].includes(user?.role) ? [{ section: 'Analytics & Governance', label: 'Feature Controls', icon: SlidersHorizontal, path: '/admin/feature-controls', isNew: true }] : []),
        { section: 'Analytics & Governance', label: 'Audit Log', icon: ShieldCheck, path: '/admin/audit' }
    ] : [
        // Overview
        { section: 'Overview', label: 'Dashboard', icon: LayoutDashboard, path: `${prefix}/dashboard` },
        { section: 'Overview', label: 'College ERP Hub', icon: Building2, path: `${prefix}/overview` },
        { section: 'Overview', label: 'Search User', icon: Search, path: `${prefix}/search-user` },
        // Academics & People
        { section: 'Academics & People', label: 'Courses', icon: BookOpen, path: `${prefix}/admin/courses` },
        { section: 'Academics & People', label: 'Batches & Students', icon: Users, path: `${prefix}/admin/batches` },
        { section: 'Academics & People', label: 'Trainers', icon: Users, path: `${prefix}/admin/trainers` },
        // Assessments
        { section: 'Assessments', label: 'Exams', icon: FileText, path: `${prefix}/admin/exams` },
        { section: 'Assessments', label: 'Practice Exams', icon: ClipboardCheck, path: `${prefix}/admin/practice-exams`, isNew: true },
        { section: 'Assessments', label: 'Question Bank', icon: Database, path: `${prefix}/admin/question-bank` },
        { section: 'Assessments', label: 'Allotments & Live Keys', icon: Send, path: `${prefix}/admin/allotments` },
        ...(['super_admin', 'ops_admin', 'ast_ops_admin'].includes(user?.role) ? [{ section: 'Assessments', label: 'Code2Career', icon: Terminal, path: `${prefix}/admin/company-arena`, isNew: true }] : []),
        // Classroom & Career
        { section: 'Classroom & Career', label: 'Study Materials', icon: FileSpreadsheet, path: `${prefix}/admin/study-materials` },
        { section: 'Classroom & Career', label: 'Attendance', icon: CalendarCheck, path: `${prefix}/admin/attendance` },
        { section: 'Classroom & Career', label: 'Training Logs', icon: FileSpreadsheet, path: `${prefix}/admin/logs` },
        { section: 'Classroom & Career', label: 'Placements', icon: Briefcase, path: `${prefix}/placement/dashboard` },
        // Content & Labs
        { section: 'Content & Labs', label: 'ByteBase', icon: Code2, path: `${prefix}/admin/bytebase`, isNew: true },
        { section: 'Content & Labs', label: 'AlgoPlay', icon: Cpu, path: `${prefix}/admin/algoplay`, isNew: true },
        { section: 'Content & Labs', label: 'Blogs', icon: PenTool, path: `${prefix}/blogs`, isNew: true },
        // Analytics & Governance
        { section: 'Analytics & Governance', label: 'Leaderboard', icon: Trophy, path: `${prefix}/admin/leaderboard` },
        { section: 'Analytics & Governance', label: 'Analytics', icon: BarChart3, path: `${prefix}/analytics` },
        { section: 'Analytics & Governance', label: 'Reports & Exports', icon: Database, path: `${prefix}/reports` },
        ...(['super_admin', 'ops_admin', 'ast_ops_admin', 'college_admin'].includes(user?.role) ? [{ section: 'Analytics & Governance', label: 'Feature Controls', icon: SlidersHorizontal, path: `${prefix}/admin/feature-controls`, isNew: true }] : []),
        { section: 'Analytics & Governance', label: 'Audit Log', icon: ShieldCheck, path: `${prefix}/admin/audit` },
    ];

    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth < 768) {
                setSidebarOpen(false);
            } else {
                setSidebarOpen(true);
            }
        };
        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        if (!token) return;
        const isAnyAdmin = ['super_admin', 'ops_admin', 'ast_ops_admin', 'regional_manager', 'asst_rm', 'college_admin', 'placement'].includes(user?.role);
        if (isAnyAdmin || user?.role === 'trainer') {
            const fetchColleges = async () => {
                try {
                    const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/colleges`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    setColleges(res.data.data || []);
                } catch (e) { console.error('Failed to load colleges'); }
            };
            fetchColleges();
        }
    }, [user, token]);

    useEffect(() => {
        if (isGlobalAdmin && !location.pathname.startsWith('/college/') && selectedCollegeId) {
            clearSelectedCollege();
        }
    }, [location.pathname, user, selectedCollegeId, clearSelectedCollege]);

    const handleLogout = () => {
        if (token) {
            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
            axios
                .post(
                    `${apiUrl}/auth/activity`,
                    { category: 'auth', action: 'LOGOUT', summary: 'Logged out of management console', path: '/console/admin' },
                    { headers: { Authorization: `Bearer ${token}` } }
                )
                .catch(() => {});
        }
        logout();
        clearSelectedCollege();
        navigate('/console/admin');
    };

    const displayAvatar = isStudent ? (student?.name?.charAt(0) || 'S') : (user?.firstName?.charAt(0) || 'U');
    const displayName = isStudent ? student?.name : user?.firstName;
    const displayRole = isStudent ? 'Student' : user?.role?.replace('_', ' ');
    const displayLogout = isStudent ? () => {
        if (studentToken) {
            const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
            axios
                .post(
                    `${apiUrl}/student/activity`,
                    { category: 'auth', action: 'LOGOUT', summary: 'Student logged out of portal', path: '/login' },
                    { headers: { Authorization: `Bearer ${studentToken}` } }
                )
                .catch(() => {});
        }
        logoutStudent();
        navigate('/login');
    } : handleLogout;

    return (
        <SocketContext.Provider value={socketRef.current}>
            <div className="flex h-screen bg-slate-50 font-['Inter'] overflow-hidden relative">
                {/* Mobile Sidebar Backdrop */}
                {sidebarOpen && (
                    <div
                        className="fixed inset-0 bg-black/20 backdrop-blur-xs z-30 md:hidden"
                        onClick={() => setSidebarOpen(false)}
                    />
                )}

                {/* Sidebar */}
                <aside className={`fixed md:relative inset-y-0 left-0 z-40 flex flex-col bg-white border-r border-slate-200 transition-all duration-300 h-full ${sidebarOpen
                    ? 'w-64 translate-x-0'
                    : 'w-64 -translate-x-full md:translate-x-0 md:w-20'
                    }`}>
                    {/* Logo */}
                    <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100 flex-shrink-0">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0">
                                <img src="/logonew.jpg" alt="Ethnotech" className="w-full h-full object-cover" />
                            </div>
                            {sidebarOpen && (
                                <div className="leading-tight">
                                    <span className="text-sm font-bold text-slate-900 block">Ethnotech</span>
                                    <span className="text-[10px] font-medium text-[#5899B5]">Academy</span>
                                </div>
                            )}
                        </div>
                        {/* Close button for mobile */}
                        {sidebarOpen && (
                            <button
                                onClick={() => setSidebarOpen(false)}
                                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 md:hidden"
                            >
                                <X size={18} />
                            </button>
                        )}
                    </div>

                    {/* Context Badge */}
                    {sidebarOpen && !isStudent && (
                        <div className="px-4 pt-4">
                            <div className={`px-3 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2 ${activeCollegeId ? 'bg-blue-50 text-[#5899B5] border border-blue-100' : 'bg-slate-50 text-slate-500 border border-slate-100'}`}>
                                {activeCollegeId ? <School size={14} className="shrink-0" /> : <Globe size={14} className="shrink-0" />}
                                <div className="min-w-0 flex-1">
                                    <span className="truncate block">{activeCollegeId ? activeCollegeName : 'All Colleges'}</span>
                                    {isIsolatedCollegeTab && (
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 block">
                                            {activeCollegeCode ? `${activeCollegeCode} • ` : ''}Isolated College Tab
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Nav Items */}
                    <nav className="flex-1 p-3 space-y-1 overflow-y-auto mt-2">
                        {menuItems.map((item, idx) => {
                            const prevSection = idx > 0 ? menuItems[idx - 1]?.section : null;
                            const showSectionHeader = Boolean(item.section && item.section !== prevSection);
                            const isActive = isStudent
                                ? (location.pathname + location.search) === item.path ||
                                (item.path === '/student/dashboard?tab=dashboard' && location.pathname === '/student/dashboard' && !location.search) ||
                                (item.path === '/student/dashboard?tab=enter-exam' && (location.search === '?tab=exam-history' || location.search === '?tab=exam' || location.pathname.startsWith('/exam/'))) ||
                                (item.path === '/student/dashboard?tab=bytebase' && location.search === '?tab=language-description')
                                : location.pathname === item.path || (item.path !== '/dashboard' && item.path !== `${prefix}/dashboard` && location.pathname.startsWith(item.path));
                            return (
                                <div key={item.path}>
                                    {showSectionHeader && (
                                        sidebarOpen ? (
                                            <div className={`px-3 ${idx === 0 ? 'pt-1' : 'pt-4'} pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 select-none`}>
                                                {item.section}
                                            </div>
                                        ) : (
                                            idx > 0 && <div className="my-2 mx-2 border-t border-slate-100" />
                                        )
                                    )}
                                    <NavLink
                                        to={item.path}
                                        title={!sidebarOpen ? item.label : undefined}
                                        onClick={() => {
                                            if (window.innerWidth < 768) {
                                                setSidebarOpen(false);
                                            }
                                        }}
                                        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive ? 'bg-[#5899B5] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                                    >
                                        <item.icon size={18} strokeWidth={isActive ? 2.5 : 2} className="shrink-0" />
                                        {sidebarOpen && (
                                            <span className="flex-1 flex items-center justify-between gap-2 truncate">
                                                <span className="truncate">{item.label}</span>
                                                {item.isNew && (
                                                    <span
                                                        className={`px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider rounded-md leading-none shrink-0 ${
                                                            isActive
                                                                ? 'bg-white text-[#5899B5]'
                                                                : 'bg-emerald-500 text-white'
                                                        }`}
                                                    >
                                                        NEW
                                                    </span>
                                                )}
                                            </span>
                                        )}
                                    </NavLink>
                                </div>
                            );
                        })}

                        {!isStudent && activeCollegeId && isGlobalAdmin && user?.role !== 'placement' && (
                            <button
                                onClick={() => {
                                    clearSelectedCollege();
                                    navigate('/dashboard');
                                    if (window.innerWidth < 768) {
                                        setSidebarOpen(false);
                                    }
                                }}
                                title={isRegionalOrAsstRM ? 'Switch College' : 'Switch to Global'}
                                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-amber-600 hover:bg-amber-50 transition-colors mt-4"
                            >
                                <ArrowLeftRight size={18} />
                                {sidebarOpen && <span>{isRegionalOrAsstRM ? 'Switch College' : 'Switch to Global'}</span>}
                            </button>
                        )}
                    </nav>

                    {/* User Section */}
                    <div className="p-4 border-t border-slate-100">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-[#5899B5] text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
                                {displayAvatar}
                            </div>
                            {sidebarOpen && (
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-slate-900 truncate">{displayName}</p>
                                    <p className="text-xs text-slate-400 capitalize">{displayRole}</p>
                                </div>
                            )}
                            {sidebarOpen && (
                                <button onClick={displayLogout} className="p-2 text-slate-400 hover:text-red-500 transition-colors" title="Logout">
                                    <LogOut size={16} />
                                </button>
                            )}
                        </div>
                    </div>
                </aside>

                {/* Main Content */}
                <div className="flex-1 flex flex-col min-w-0">
                    {/* Top Header */}
                    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6">
                        <div className="flex items-center gap-4">
                            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 transition-colors">
                                {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
                            </button>

                            {!isStudent && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        const qVal = e.currentTarget.elements.globalSearch?.value?.trim() || '';
                                        const targetSearchPath =
                                            user?.role === 'trainer'
                                                ? '/trainer/search-user'
                                                : activeCollegeId
                                                    ? `/college/${activeCollegeId}/search-user`
                                                    : '/search-user';
                                        navigate(qVal ? `${targetSearchPath}?q=${encodeURIComponent(qVal)}` : targetSearchPath);
                                    }}
                                    className="hidden md:flex items-center gap-3 px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg w-80 focus-within:bg-white focus-within:border-[#5899B5] transition"
                                >
                                    <Search size={16} className="text-slate-400 shrink-0" />
                                    <input
                                        name="globalSearch"
                                        type="text"
                                        placeholder={
                                            user?.role === 'trainer'
                                                ? 'Search students in my batches...'
                                                : activeCollegeId
                                                    ? `Search users in ${activeCollegeName}...`
                                                    : 'Search any user, USN, trainer...'
                                        }
                                        className="bg-transparent text-sm outline-none w-full text-slate-700 placeholder:text-slate-400"
                                    />
                                </form>
                            )}
                        </div>

                        <div className="flex items-center gap-4">
                            {/* College Selector / Read-only Student Badge */}
                            {isStudent && student?.collegeName && (
                                <div className="text-sm bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-slate-700 font-semibold flex items-center gap-2 max-w-[280px] md:max-w-[360px] truncate shadow-sm">
                                    <School size={15} className="text-[#5899B5] flex-shrink-0" />
                                    <span className="truncate">{student.collegeName}</span>
                                </div>
                            )}
                            {!isStudent && (isGlobalAdmin || user?.role === 'trainer') && (
                                activeCollegeId ? (
                                    <div className="text-sm bg-blue-50/70 border border-blue-200 rounded-lg px-3.5 py-1.5 text-slate-800 font-semibold flex items-center gap-2 max-w-[300px] md:max-w-[400px] truncate shadow-2xs">
                                        <School size={15} className="text-[#5899B5] flex-shrink-0" />
                                        <span className="truncate">{activeCollegeName}</span>
                                        {activeCollegeCode && (
                                            <span className="px-1.5 py-0.5 rounded bg-[#5899B5]/15 text-[#3D7690] text-[10px] font-bold uppercase tracking-wider shrink-0">
                                                {activeCollegeCode}
                                            </span>
                                        )}
                                        {!isIsolatedCollegeTab && (
                                            <button
                                                onClick={() => {
                                                    clearSelectedCollege();
                                                    if (isGlobalAdmin) navigate('/dashboard');
                                                }}
                                                className="ml-1 text-slate-400 hover:text-red-500 font-bold transition-colors cursor-pointer"
                                                title="Clear college context"
                                            >
                                                ×
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    <select
                                        className="text-sm bg-white border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-[#5899B5] text-slate-600 min-w-[200px]"
                                        value={activeCollegeId || ''}
                                        onChange={(e) => {
                                            if (!e.target.value) {
                                                clearSelectedCollege();
                                                if (isGlobalAdmin) navigate('/dashboard');
                                            }
                                            else {
                                                const college = colleges.find(c => c._id === e.target.value);
                                                if (college) {
                                                    setSelectedCollege(college._id, college.name, college.code);
                                                    if (isGlobalAdmin) {
                                                        if (user?.role === 'placement') {
                                                            navigate(`/college/${college._id}/placement/dashboard`);
                                                        } else {
                                                            navigate(`/college/${college._id}/dashboard`);
                                                        }
                                                    }
                                                }
                                            }
                                        }}
                                    >
                                        <option value="">All Colleges</option>
                                        {colleges.map(c => (<option key={c._id} value={c._id}>{c.name}</option>))}
                                    </select>
                                )
                            )}

                            {/* Notification Bell Dropdown */}
                            {user && user.role !== 'student' && (
                                <div className="relative">
                                    <button
                                        onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
                                        className={`relative p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 transition-colors ${notifDropdownOpen ? 'bg-slate-50 text-slate-600' : ''}`}
                                    >
                                        <Bell size={20} />
                                        {unreadCount > 0 && (
                                            <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center animate-pulse">
                                                {unreadCount}
                                            </span>
                                        )}
                                    </button>

                                    <AnimatePresence>
                                        {notifDropdownOpen && (
                                            <>
                                                <div className="fixed inset-0 z-40" onClick={() => setNotifDropdownOpen(false)} />
                                                <motion.div
                                                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                                    transition={{ duration: 0.15 }}
                                                    className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-3xl shadow-xl z-50 overflow-hidden flex flex-col max-h-[480px]"
                                                >
                                                    <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                                                        <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                                            <Bell size={14} className="text-[#5899B5]" />
                                                            System Notifications
                                                        </span>
                                                        {unreadCount > 0 && (
                                                            <button
                                                                onClick={handleClearAll}
                                                                className="text-[10px] font-bold text-[#5899B5] hover:underline cursor-pointer"
                                                            >
                                                                Mark all as read
                                                            </button>
                                                        )}
                                                    </div>

                                                    <div className="overflow-y-auto divide-y divide-slate-100 flex-1 custom-scrollbar">
                                                        {notifications.length === 0 ? (
                                                            <div className="py-12 text-center text-slate-400">
                                                                <Bell size={28} className="mx-auto text-slate-200 mb-2" />
                                                                <p className="text-xs font-medium">No notifications yet</p>
                                                            </div>
                                                        ) : (
                                                            notifications.map((notif) => {
                                                                let typeBg = "bg-blue-50";
                                                                if (notif.type === 'exam_started') {
                                                                    typeBg = "bg-emerald-50";
                                                                } else if (notif.type === 'log_submitted') {
                                                                    typeBg = "bg-purple-50";
                                                                }

                                                                return (
                                                                    <div
                                                                        key={notif._id}
                                                                        onClick={() => {
                                                                            if (!notif.isRead) handleMarkAsRead(notif._id);
                                                                        }}
                                                                        className={`p-4 flex gap-3 transition-colors text-left hover:bg-slate-50 cursor-pointer ${!notif.isRead ? 'bg-blue-50/15' : ''}`}
                                                                    >
                                                                        <div className={`w-8 h-8 rounded-lg ${typeBg} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                                                                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: notif.type === 'exam_started' ? '#10b981' : notif.type === 'log_submitted' ? '#a855f7' : '#5899B5' }} />
                                                                        </div>
                                                                        <div className="flex-1 min-w-0">
                                                                            <div className="flex items-center justify-between gap-2 mb-1">
                                                                                <h4 className="text-xs font-bold text-slate-800 truncate">{notif.title}</h4>
                                                                                <span className="text-[9px] text-slate-400 font-medium">
                                                                                    {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                                                </span>
                                                                            </div>
                                                                            <p className="text-xs text-slate-500 leading-relaxed break-words">{notif.message}</p>

                                                                            {!notif.isRead && (
                                                                                <span className="inline-flex items-center gap-1 text-[9px] text-[#5899B5] font-bold mt-2">
                                                                                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-ping" /> New Alert
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })
                                                        )}
                                                    </div>
                                                </motion.div>
                                            </>
                                        )}
                                    </AnimatePresence>
                                </div>
                            )}
                        </div>
                    </header>

                    {/* Page Content */}
                    <main className="flex-1 overflow-y-auto p-6 lg:p-8">
                        <div className="max-w-7xl mx-auto">
                            {children}
                        </div>
                    </main>
                </div>

                {/* Global MENTRA Instant LMS Awareness Assistant */}
                {(!isStudent || isFeatureOn('mentra_bot', true)) && <MentraChatbot prefix={prefix} />}

                {/* Global Toasts Container */}
                <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-3 w-full max-w-sm pointer-events-none">
                    {toasts.map((t) => {
                        let bg = 'bg-white border-emerald-100 shadow-emerald-100/50';
                        let text = 'text-emerald-800';
                        let progressBg = 'bg-emerald-500';
                        if (t.type === 'error') {
                            bg = 'bg-white border-rose-100 shadow-rose-100/50';
                            text = 'text-rose-800';
                            progressBg = 'bg-rose-500';
                        } else if (t.type === 'warning') {
                            bg = 'bg-white border-amber-100 shadow-amber-100/50';
                            text = 'text-amber-800';
                            progressBg = 'bg-amber-500';
                        } else if (t.type === 'info') {
                            bg = 'bg-white border-blue-100 shadow-blue-100/50';
                            text = 'text-blue-800';
                            progressBg = 'bg-blue-500';
                        }

                        return (
                            <div
                                key={t.id}
                                className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border shadow-lg ${bg} animate-in slide-in-from-top-5 fade-in duration-300 relative overflow-hidden`}
                            >
                                <div className="flex items-center gap-2.5">
                                    <span className={`w-2 h-2 rounded-full ${progressBg} animate-pulse`} />
                                    <p className={`text-sm font-semibold ${text}`}>{t.message}</p>
                                </div>
                                <button
                                    onClick={() => removeToast(t.id)}
                                    className="text-slate-400 hover:text-slate-600 transition-colors p-0.5 rounded-md hover:bg-slate-50 cursor-pointer"
                                >
                                    <X size={15} />
                                </button>
                                <div className="absolute bottom-0 left-0 h-0.5 w-full bg-slate-100">
                                    <div className={`h-full ${progressBg}`} style={{ animation: 'shrink 4s linear forwards' }} />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </SocketContext.Provider>
    );
};

export default MainLayout;
