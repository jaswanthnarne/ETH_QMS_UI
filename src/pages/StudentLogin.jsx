import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
    ArrowLeft,
    ArrowRight,
    Loader2,
    Lock,
    Smartphone,
    Eye,
    EyeOff,
    CheckCircle2,
    HelpCircle,
    ShieldCheck,
    Mail
} from 'lucide-react';
import { AlertModal } from '../components/Modals';
import useStudentAuthStore from '../store/studentAuthStore';
import useAuthStore from '../store/authStore';

const StudentLogin = () => {
    const navigate = useNavigate();
    const [loginVal, setLoginVal] = useState('');
    const [loginPw, setLoginPw] = useState('');
    const [showPw, setShowPw] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [alertState, setAlertState] = useState({ open: false });

    const { loginStudent, isAuthenticated: isStudentAuthenticated, token: studentToken } = useStudentAuthStore();

    useEffect(() => {
        useStudentAuthStore.setState({ loading: false });
        if (!isStudentAuthenticated || !studentToken) return;

        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
        axios
            .get(`${apiUrl}/student/session-check`, {
                headers: { Authorization: `Bearer ${studentToken}` },
            })
            .then((res) => {
                if (res.data?.success) {
                    navigate('/student/dashboard', { replace: true });
                }
            })
            .catch(() => {});
    }, [isStudentAuthenticated, studentToken, navigate]);

    const handleStudentLogin = async (e) => {
        e.preventDefault();
        if (!loginVal.trim() || !loginPw.trim()) {
            setAlertState({
                open: true,
                title: 'Details Required',
                message: 'Please enter your USN or registered mobile number and password.',
                type: 'info',
            });
            return;
        }
        setIsSubmitting(true);
        try {
            const res = await loginStudent(loginVal.trim(), loginPw.trim());
            if (res.success) {
                useAuthStore.getState().logout();
                navigate('/student/dashboard');
            } else {
                setAlertState({
                    open: true,
                    title: 'Sign In Failed',
                    message: res.error || 'Please check your USN/mobile number and password.',
                    type: 'error',
                });
            }
        } catch (err) {
            setAlertState({
                open: true,
                title: 'Sign In Error',
                message: err.message || 'An unexpected error occurred.',
                type: 'error',
            });
        } finally {
            setIsSubmitting(false);
            useStudentAuthStore.setState({ loading: false });
        }
    };

    return (
        <div className="min-h-screen w-full bg-[#F4F7FB] flex items-center justify-center p-4 sm:p-6 lg:p-10">
            <div className="w-full max-w-[1280px] min-h-[680px] rounded-3xl overflow-hidden bg-white border border-slate-200/90 shadow-[0_24px_70px_-24px_rgba(11,25,44,0.18)] grid grid-cols-1 lg:grid-cols-12">
                {/* ═════════════ LEFT INSTITUTIONAL VISUAL PANEL ═════════════ */}
                <aside className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between overflow-hidden bg-[#0B192C] text-white p-10 xl:p-12">
                    <img
                        src="/assets/campus/hd/classroom.jpg"
                        alt="Ethnotech Academy classroom training session"
                        className="absolute inset-0 w-full h-full object-cover object-center"
                    />
                    <div
                        className="absolute inset-0"
                        style={{
                            background:
                                'linear-gradient(180deg, rgba(11,25,44,0.84) 0%, rgba(11,25,44,0.62) 45%, rgba(8,20,38,0.95) 100%)',
                        }}
                    />

                    {/* Top Bar */}
                    <div className="relative z-10 flex items-center justify-between gap-4">
                        <Link to="/" className="inline-flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-white p-1.5 flex items-center justify-center shadow-sm">
                                <img
                                    src="/assets/cropped-New-logo-footer-270x270.png"
                                    alt="Ethnotech Academy"
                                    className="w-full h-full object-contain"
                                />
                            </div>
                            <div className="leading-tight">
                                <span className="block text-[15.5px] font-semibold text-white tracking-tight">
                                    Ethnotech Academy
                                </span>
                                <span className="block text-[11.5px] text-slate-300">
                                    Campus ERP &amp; Learning Portal
                                </span>
                            </div>
                        </Link>

                        <Link
                            to="/"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium text-white backdrop-blur-sm transition-colors"
                        >
                            <ArrowLeft size={14} />
                            Back to home
                        </Link>
                    </div>

                    {/* Bottom Context */}
                    <div className="relative z-10 max-w-xl space-y-6">
                        <div className="space-y-3">
                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-300">
                                Unified Student Workspace
                            </p>
                            <h1 className="text-3xl xl:text-[38px] font-semibold tracking-tight leading-[1.15] text-white">
                                Sign in to your campus assessments, coding labs, and placement portal.
                            </h1>
                            <p className="text-[14.5px] text-slate-200/90 leading-relaxed">
                                Access batch schedules, proctored MCQ &amp; coding exams, 50-question practice drills, and real-time attendance in one unified student ERP.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-[13px] text-slate-100">
                            {[
                                'Fullscreen proctored MCQ & coding exams',
                                'Category & chapter-wise practice sets',
                                'Instant answer keys & score analytics',
                                'Session attendance & eligible drives',
                            ].map((point) => (
                                <div key={point} className="flex items-start gap-2.5">
                                    <CheckCircle2 size={15} className="text-sky-300 mt-0.5 shrink-0" />
                                    <span>{point}</span>
                                </div>
                            ))}
                        </div>

                        <div className="pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center gap-2.5">
                                <div className="h-9 px-2.5 rounded-lg bg-white/95 flex items-center justify-center">
                                    <img
                                        src="/assets/Skill-India-1.png"
                                        alt="Skill India"
                                        className="h-6 w-auto object-contain"
                                    />
                                </div>
                                <div className="h-9 px-2.5 rounded-lg bg-white/95 flex items-center justify-center">
                                    <img
                                        src="/assets/NSDC.png"
                                        alt="NSDC Partner"
                                        className="h-6 w-auto object-contain"
                                    />
                                </div>
                            </div>
                            <p className="text-xs text-slate-300">
                                Trusted across 80+ partner colleges
                            </p>
                        </div>
                    </div>
                </aside>

                {/* ═════════════ RIGHT FOCUSED SIGN-IN FORM PANEL ═════════════ */}
                <main className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between bg-white p-6 sm:p-10 lg:p-12">
                    {/* Mobile Header */}
                    <div className="lg:hidden flex items-center justify-between pb-6 mb-6 border-b border-slate-200">
                        <Link to="/" className="inline-flex items-center gap-2.5">
                            <img
                                src="/assets/cropped-New-logo-footer-270x270.png"
                                alt="Ethnotech Academy"
                                className="h-8 w-8 object-contain"
                            />
                            <span className="text-[15px] font-semibold text-slate-950">
                                Ethnotech Academy
                            </span>
                        </Link>
                        <Link
                            to="/"
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-950"
                        >
                            <ArrowLeft size={14} /> Home
                        </Link>
                    </div>

                    {/* Centered Form */}
                    <div className="my-auto w-full max-w-[400px] mx-auto py-4">
                        <div className="mb-8">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#004AAD]/[0.08] text-[#004AAD] text-[11px] font-semibold uppercase tracking-wider mb-4">
                                <ShieldCheck size={13} />
                                Student Portal Login
                            </div>
                            <h2 className="text-2xl sm:text-[28px] font-semibold text-slate-950 tracking-tight leading-tight">
                                Welcome back
                            </h2>
                            <p className="mt-2 text-sm text-slate-500 leading-relaxed">
                                Enter your college USN or registered mobile number to open your dashboard.
                            </p>
                        </div>

                        <form onSubmit={handleStudentLogin} className="space-y-5">
                            <div>
                                <label
                                    htmlFor="student-login-id"
                                    className="block text-[13px] font-medium text-slate-700 mb-2"
                                >
                                    USN or registered mobile number
                                </label>
                                <div className="relative">
                                    <Smartphone
                                        size={17}
                                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                                    />
                                    <input
                                        id="student-login-id"
                                        type="text"
                                        required
                                        autoComplete="username"
                                        placeholder="e.g. 4MT22CS001 or 98XXXXXXXX"
                                        value={loginVal}
                                        onChange={(e) => setLoginVal(e.target.value)}
                                        className="w-full h-12 pl-10 pr-4 bg-white border border-slate-300 rounded-xl text-[14.5px] text-slate-900 placeholder:text-slate-400 hover:border-slate-400 focus:border-[#004AAD] focus:ring-4 focus:ring-[#004AAD]/10 outline-none transition-all"
                                    />
                                </div>
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label
                                        htmlFor="student-login-pw"
                                        className="block text-[13px] font-medium text-slate-700"
                                    >
                                        Password
                                    </label>
                                    <Link
                                        to="/faq"
                                        className="text-xs font-medium text-[#004AAD] hover:underline"
                                    >
                                        Need help?
                                    </Link>
                                </div>
                                <div className="relative">
                                    <Lock
                                        size={17}
                                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                                    />
                                    <input
                                        id="student-login-pw"
                                        type={showPw ? 'text' : 'password'}
                                        required
                                        autoComplete="current-password"
                                        placeholder="Enter your password"
                                        value={loginPw}
                                        onChange={(e) => setLoginPw(e.target.value)}
                                        className="w-full h-12 pl-10 pr-11 bg-white border border-slate-300 rounded-xl text-[14.5px] text-slate-900 placeholder:text-slate-400 hover:border-slate-400 focus:border-[#004AAD] focus:ring-4 focus:ring-[#004AAD]/10 outline-none transition-all"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPw(!showPw)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                                        aria-label={showPw ? 'Hide password' : 'Show password'}
                                    >
                                        {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                                    </button>
                                </div>
                            </div>

                            {/* First-Time Password Info */}
                            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 text-[12.5px] text-slate-600 leading-relaxed">
                                <span className="font-semibold text-slate-800">First-time login?</span>{' '}
                                Use your college code in lowercase followed by{' '}
                                <code className="font-mono font-semibold text-slate-900 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                                    @3!
                                </code>{' '}
                                (for example: <code className="font-mono text-slate-800">mitm@3!</code>).
                            </div>

                            <button
                                type="submit"
                                disabled={isSubmitting || !loginVal.trim() || !loginPw.trim()}
                                className="w-full h-12 rounded-xl bg-[#004AAD] hover:bg-[#003882] text-white text-[15px] font-semibold shadow-[0_8px_20px_-6px_rgba(0,74,173,0.45)] flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                                {isSubmitting && <Loader2 size={17} className="animate-spin" />}
                                {isSubmitting ? 'Signing in...' : 'Sign in to Student Portal'}
                                {!isSubmitting && <ArrowRight size={16} />}
                            </button>
                        </form>
                    </div>

                    {/* Clean Support Footer (Zero Admin Links) */}
                    <div className="pt-6 mt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                        <Link
                            to="/faq"
                            className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-[#004AAD] transition-colors"
                        >
                            <HelpCircle size={14} />
                            Login &amp; exam FAQ
                        </Link>
                        <a
                            href="mailto:info@ethnotech.in"
                            className="inline-flex items-center gap-1.5 font-medium text-slate-500 hover:text-slate-900 transition-colors"
                        >
                            <Mail size={13} />
                            info@ethnotech.in
                        </a>
                    </div>
                </main>
            </div>

            <AlertModal
                isOpen={alertState.open}
                onClose={() => setAlertState({ ...alertState, open: false })}
                title={alertState.title}
                message={alertState.message}
                type={alertState.type}
            />
        </div>
    );
};

export default StudentLogin;
