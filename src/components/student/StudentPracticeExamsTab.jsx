import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import {
    BookOpen,
    Calculator,
    MessageSquare,
    Brain,
    Compass,
    Code2,
    Layers,
    Target,
    Award,
    Lock,
    Clock,
    RotateCcw,
    Search,
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    XCircle,
    Flag,
    Play,
    Pause,
    Maximize2,
    ShieldAlert,
    ShieldCheck,
    RefreshCw,
    Eye,
    Loader2,
    AlertTriangle,
    Video,
    Mic,
    Monitor
} from 'lucide-react';
import useStudentAuthStore from '../../store/studentAuthStore';
import { useToastStore } from '../../store/toastStore';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const MAX_VIOLATION_STRIKES = 3;
const SMOOTH_EASE = [0.22, 1, 0.36, 1];

const ICON_MAP = {
    BookOpen,
    Calculator,
    MessageSquare,
    Brain,
    Compass,
    Code2,
    Layers,
    Target,
    Award
};

const KNOWN_EXTENSION_SIGNATURES = [
    'grammarly',
    'chatgpt',
    'monica',
    'sider',
    'harpa',
    'merlin',
    'quillbot',
    'blackbox',
    'liner',
    'glasp',
    'chegg',
    'coursehero',
    'caktus',
    'gauth',
    'brainly',
    'nimbus',
    'awesomescreenshot',
    'awesome-screenshot',
    'fireshot',
    'loom',
    'perplexity',
    'claude-extension',
    'copilot',
    'maxai',
    'jasper',
    'wordtune'
];

const DEFAULT_SARCASTIC_INSTRUCTIONS = [
    'Read every question with your actual eyes instead of blindly picking Option C like a legend.',
    'Fullscreen mode is mandatory — the exam refuses to start until your browser goes fullscreen.',
    'No Tab Switching, No Copy-Paste, No Right-Click, No DevTools, No Screenshots, and No AI Browser Extensions — 3 security strikes will auto-submit your paper.',
    'Need a coffee break? Hit the Pause button to freeze the timer (questions stay hidden while paused).',
    'When the countdown reaches 00:00, your answers auto-submit automatically — no dramatic Bollywood slow-motion extensions.'
];

const SARCASTIC_BRIEFING_HEADERS = [
    {
        badge: 'Strict Proctoring • Please Pretend To Read',
        title: 'Hold Up, Future Engineer — Read The Rules First',
        subtitle:
            'No tab switches, no copy-paste, no screenshots, and no sneaky AI extensions. Check "I Accept" and jump into fullscreen to unlock your paper.'
    },
    {
        badge: 'Fullscreen Lockdown • Zero Shortcuts',
        title: 'No Tab Hopping. No Snipping Tool. Just Pure Brainpower.',
        subtitle:
            'Review the official Excel instructions below, confirm your browser has no active extensions, accept the pact, and enter fullscreen.'
    }
];

const SARCASTIC_VIOLATION_COPY = {
    tabSwitches: {
        title: 'Tab Switch Caught Red-Handed!',
        body: 'Leaving the exam tab or switching apps will not magically download answers into your brain. Stay inside the exam window!'
    },
    copyPasteAttempts: {
        title: 'Copy / Paste / Right-Click Blocked!',
        body: 'Ctrl+C, Ctrl+V, right-clicking, and selecting question text are strictly disabled during the exam. Use your keyboard only for answering.'
    },
    screenshotAttempts: {
        title: 'Screenshot Attempt Blocked!',
        body: 'Nice try! PrintScreen, Snipping Tool, and Print-to-PDF are prohibited. Screen blackout + clipboard clear has been triggered.'
    },
    devToolsAttempts: {
        title: 'Inspect Element? Really?',
        body: 'Answers are graded strictly on the server — opening DevTools or F12 only earns you a security strike, not the answer key.'
    },
    extensionOverlays: {
        title: 'Browser Extension / Overlay Detected!',
        body: 'An unauthorized browser extension or floating AI overlay was detected on the page. Disable all extensions immediately.'
    },
    fullscreenExits: {
        title: 'Fullscreen Escaped!',
        body: 'Exiting fullscreen mid-exam logs a security strike. Stay in fullscreen until you submit.'
    }
};

const formatTimer = (sec = 0) => {
    const safe = Math.max(0, Math.floor(sec));
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const isDocumentFullscreen = () =>
    Boolean(
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.msFullscreenElement
    );

const requestBrowserFullscreen = async () => {
    const el = document.documentElement;
    if (el.requestFullscreen) return el.requestFullscreen();
    if (el.webkitRequestFullscreen) return el.webkitRequestFullscreen();
    if (el.msRequestFullscreen) return el.msRequestFullscreen();
    throw new Error('Fullscreen API not supported in this browser.');
};

const exitBrowserFullscreen = async () => {
    try {
        if (!isDocumentFullscreen()) return;
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
        else if (document.msExitFullscreen) await document.msExitFullscreen();
    } catch {
        /* ignore */
    }
};

const broadcastPracticeExamState = (active) => {
    try {
        if (active) sessionStorage.setItem('eth_practice_exam_active', '1');
        else sessionStorage.removeItem('eth_practice_exam_active');
        window.dispatchEvent(
            new CustomEvent('ethnotech:practice-exam-state', { detail: { active } })
        );
    } catch {
        /* ignore */
    }
};

/* ─────────────────── Browser Extension & Injected Overlay Scanner ─────────────────── */
const scanForUnauthorizedExtensions = () => {
    const detected = new Set();
    try {
        // 1. Check injected extension iframes & scripts
        document.querySelectorAll('iframe, script, link').forEach((el) => {
            const src = String(el.getAttribute('src') || el.getAttribute('href') || '').toLowerCase();
            if (
                src.startsWith('chrome-extension://') ||
                src.startsWith('moz-extension://') ||
                src.startsWith('safari-extension://') ||
                src.startsWith('edge-extension://')
            ) {
                detected.add('Injected Browser Extension');
            }
        });

        // 2. Check custom extension tags / shadow hosts / known AI & screenshot helpers on body & html
        const rootChildren = [
            ...Array.from(document.body?.children || []),
            ...Array.from(document.documentElement?.children || [])
        ];

        rootChildren.forEach((node) => {
            if (!node || node.id === 'root') return;
            const tag = String(node.tagName || '').toLowerCase();
            const id = String(node.id || '').toLowerCase();
            const cls =
                typeof node.className === 'string' ? node.className.toLowerCase() : '';
            const combined = `${tag} ${id} ${cls}`;

            for (const sig of KNOWN_EXTENSION_SIGNATURES) {
                if (combined.includes(sig)) {
                    detected.add(sig.charAt(0).toUpperCase() + sig.slice(1));
                }
            }

            // Detect custom shadow-root extension containers injected directly into body
            if (
                node.parentElement === document.body &&
                node.shadowRoot &&
                !id.includes('ethnotech')
            ) {
                detected.add(tag.includes('-') ? tag : 'Shadow DOM Extension Overlay');
            }
        });

        // 3. Check known attributes like data-gr-ext-installed (Grammarly)
        if (
            document.body?.hasAttribute('data-gr-ext-installed') ||
            document.documentElement?.hasAttribute('data-gr-ext-installed')
        ) {
            detected.add('Grammarly');
        }
    } catch {
        /* ignore */
    }
    return Array.from(detected);
};

const EMPTY_VIOLATIONS = {
    tabSwitches: 0,
    fullscreenExits: 0,
    copyPasteAttempts: 0,
    screenshotAttempts: 0,
    devToolsAttempts: 0,
    extensionOverlays: 0,
    totalViolations: 0,
    autoSubmittedByViolation: false
};

const StudentPracticeExamsTab = () => {
    const { token, student } = useStudentAuthStore();
    const showToast = useToastStore((s) => s.show);

    const [loading, setLoading] = useState(true);
    const [categories, setCategories] = useState([]);
    const [exams, setExams] = useState([]);

    // Navigation State
    const [selectedCategoryId, setSelectedCategoryId] = useState(null);
    const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'practice_series' | 'chapter_wise'
    const [searchQuery, setSearchQuery] = useState('');

    // Pre-Exam Sarcastic Briefing + Extension Scan + Fullscreen Gate State
    const [briefingExam, setBriefingExam] = useState(null);
    const [acceptedInstructions, setAcceptedInstructions] = useState(false);
    const [enteringFullscreen, setEnteringFullscreen] = useState(false);
    const [briefingBannerIdx, setBriefingBannerIdx] = useState(0);
    const [detectedExtensions, setDetectedExtensions] = useState([]);
    const [mockDeviceChecks, setMockDeviceChecks] = useState({
        webcam: false,
        mic: false,
        screenshare: false
    });

    // Active Practice Runner State
    const [activeExam, setActiveExam] = useState(null);
    const [currentQIdx, setCurrentQIdx] = useState(0);
    const [responses, setResponses] = useState({});
    const [flaggedIds, setFlaggedIds] = useState({});
    const [secondsLeft, setSecondsLeft] = useState(null);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [fullscreenLost, setFullscreenLost] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [runningCodeTest, setRunningCodeTest] = useState(false);
    const [codeTestResults, setCodeTestResults] = useState({});

    // Anti-Cheat Security State
    const [violations, setViolations] = useState(EMPTY_VIOLATIONS);
    const [securityModal, setSecurityModal] = useState(null); // { type, title, body, total }
    const [screenshotBlackout, setScreenshotBlackout] = useState(false);

    // Review / Results State
    const [reviewAttempt, setReviewAttempt] = useState(null);
    const [reviewExamTitle, setReviewExamTitle] = useState('');

    const autoSubmitFiredRef = useRef(false);
    const violationsRef = useRef(EMPTY_VIOLATIONS);
    const responsesRef = useRef({});
    const elapsedRef = useRef(0);
    const lastViolationAtRef = useRef({});
    const authHeaders = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);

    useEffect(() => {
        responsesRef.current = responses;
    }, [responses]);

    useEffect(() => {
        elapsedRef.current = elapsedSeconds;
    }, [elapsedSeconds]);

    const fetchCatalog = async () => {
        if (!token) return;
        setLoading(true);
        try {
            const res = await axios.get(`${API_BASE}/practice-exams/catalog`, {
                headers: authHeaders
            });
            if (res.data?.success) {
                setCategories(res.data.categories || []);
                setExams(res.data.exams || []);
            }
        } catch (err) {
            showToast(err?.response?.data?.error || 'Failed to load Practice Exams', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCatalog();
        return () => {
            broadcastPracticeExamState(false);
            exitBrowserFullscreen();
        };
    }, [token]);

    // Hide MENTRA whenever the student is in Briefing OR Active Practice Exam
    useEffect(() => {
        broadcastPracticeExamState(Boolean(activeExam || briefingExam));
    }, [activeExam, briefingExam]);

    // Scan for browser extensions whenever Briefing opens
    const runExtensionScan = useCallback(() => {
        const found = scanForUnauthorizedExtensions();
        setDetectedExtensions(found);
        return found;
    }, []);

    useEffect(() => {
        if (briefingExam) {
            runExtensionScan();
        }
    }, [briefingExam, runExtensionScan]);

    /* ─────────────────── Submit Practice Exam (Manual, Timer, or Violation Auto-Submit) ─────────────────── */
    const handleSubmitExam = useCallback(
        async (isAuto = false, autoReason = 'timer') => {
            if (!activeExam || submitting) return;
            if (
                !isAuto &&
                !window.confirm(
                    `Submit "${activeExam.title}" now? You answered ${Object.keys(responsesRef.current).length} of ${activeExam.questions.length} question(s).`
                )
            ) {
                return;
            }

            setSubmitting(true);
            try {
                const payloadViolations = {
                    ...violationsRef.current,
                    autoSubmittedByViolation: autoReason === 'violation'
                };
                const res = await axios.post(
                    `${API_BASE}/practice-exams/exams/${activeExam._id}/submit`,
                    {
                        responses: responsesRef.current,
                        timeTakenSeconds: elapsedRef.current,
                        violations: payloadViolations,
                        paperSessionId: activeExam.paperSessionId || null
                    },
                    { headers: authHeaders }
                );
                if (res.data?.success && res.data.attempt) {
                    setReviewExamTitle(activeExam.title);
                    setReviewAttempt(res.data.attempt);
                    setActiveExam(null);
                    setIsPaused(false);
                    setFullscreenLost(false);
                    setSecurityModal(null);
                    setScreenshotBlackout(false);
                    setSecondsLeft(null);
                    await exitBrowserFullscreen();
                    showToast(
                        autoReason === 'violation'
                            ? 'Exam auto-submitted due to repeated proctoring violations (3 strikes).'
                            : isAuto
                                ? 'Time up! Practice exam auto-submitted.'
                                : 'Practice exam submitted!',
                        autoReason === 'violation' ? 'error' : 'success'
                    );
                    fetchCatalog();
                }
            } catch (err) {
                showToast(err?.response?.data?.error || 'Failed to submit practice exam', 'error');
            } finally {
                setSubmitting(false);
            }
        },
        [activeExam, submitting, authHeaders, showToast]
    );

    /* ─────────────────── Anti-Cheat Violation Logger (With 3-Strike Auto-Submit) ─────────────────── */
    const recordSecurityViolation = useCallback(
        (type, customDetail = '') => {
            if (!activeExam || autoSubmitFiredRef.current) return;

            // Debounce identical violation bursts within 1.5 seconds (e.g., visibilitychange + blur firing together)
            const now = Date.now();
            if (lastViolationAtRef.current[type] && now - lastViolationAtRef.current[type] < 1500) {
                return;
            }
            lastViolationAtRef.current[type] = now;

            const next = {
                ...violationsRef.current,
                [type]: (violationsRef.current[type] || 0) + 1,
                totalViolations: (violationsRef.current.totalViolations || 0) + 1
            };
            violationsRef.current = next;
            setViolations(next);

            const s = activeExam.settings || {};
            const maxStrikes =
                s.maxTabSwitches !== undefined && s.maxTabSwitches !== null
                    ? Number(s.maxTabSwitches)
                    : MAX_VIOLATION_STRIKES;

            const copy = SARCASTIC_VIOLATION_COPY[type] || {
                title: 'Security Violation Detected!',
                body: 'Prohibited action blocked during your practice exam.'
            };

            if (maxStrikes > 0 && next.totalViolations >= maxStrikes) {
                autoSubmitFiredRef.current = true;
                setSecurityModal({
                    type,
                    title: `Strike ${next.totalViolations} / ${maxStrikes} — Exam Auto-Submitting!`,
                    body: `${copy.body} You reached the maximum ${maxStrikes} proctoring strike(s). Submitting your paper now.`,
                    total: next.totalViolations,
                    limit: maxStrikes
                });
                setTimeout(() => {
                    handleSubmitExam(true, 'violation');
                }, 1200);
            } else {
                setSecurityModal({
                    type,
                    title: copy.title,
                    body: customDetail ? `${copy.body} (${customDetail})` : copy.body,
                    total: next.totalViolations,
                    limit: maxStrikes
                });
            }
        },
        [activeExam, handleSubmitExam]
    );

    const triggerScreenshotBlackout = useCallback(() => {
        setScreenshotBlackout(true);
        try {
            navigator.clipboard?.writeText?.('').catch(() => { });
        } catch {
            /* ignore */
        }
        setTimeout(() => setScreenshotBlackout(false), 2600);
    }, []);

    /* ─────────────────── MANUAL-CONFIGURED PROCTORING & ANTI-CHEAT LOCKDOWN EFFECT ─────────────────── */
    useEffect(() => {
        if (!activeExam) return;
        const s = activeExam.settings || {};
        const allowCopyPaste = Boolean(s.allowCopyPaste);
        const blockTabSwitch = s.blockTabSwitch !== false;
        const blockDevTools = s.blockDevTools !== false;
        const blockScreenshots = s.blockScreenshots !== false;
        const blockExtensions = s.blockExtensions !== false;
        const requireFullscreen = s.requireFullscreen !== false;

        // Inject @media print blocker when screenshot/print blocking is enabled
        let styleEl = null;
        if (blockScreenshots) {
            styleEl = document.createElement('style');
            styleEl.id = 'ethnotech-practice-no-print';
            styleEl.textContent = `@media print { html, body { display: none !important; visibility: hidden !important; } }`;
            document.head.appendChild(styleEl);
        }

        const handleVisibilityChange = () => {
            if (!blockTabSwitch) return;
            if (document.visibilityState === 'hidden') {
                if (blockScreenshots) triggerScreenshotBlackout();
                recordSecurityViolation('tabSwitches');
            }
        };

        const handleWindowBlur = () => {
            if (!blockTabSwitch) return;
            if (blockScreenshots) triggerScreenshotBlackout();
            recordSecurityViolation('tabSwitches');
        };

        const handleFullscreenChange = () => {
            if (!requireFullscreen) return;
            if (!isDocumentFullscreen()) {
                setFullscreenLost(true);
                recordSecurityViolation('fullscreenExits');
            } else {
                setFullscreenLost(false);
            }
        };

        const handleCopyCutPaste = (e) => {
            if (allowCopyPaste) return;
            e.preventDefault();
            recordSecurityViolation('copyPasteAttempts');
        };

        const handleContextMenu = (e) => {
            if (allowCopyPaste) return;
            e.preventDefault();
            recordSecurityViolation('copyPasteAttempts', 'Right-click menu disabled');
        };

        const handleDragOrSelect = (e) => {
            if (allowCopyPaste) return;
            const tag = String(e.target?.tagName || '').toLowerCase();
            if (tag === 'input' || tag === 'textarea') return;
            e.preventDefault();
        };

        const handleKeyDown = (e) => {
            const key = String(e.key || '');
            const lower = key.toLowerCase();

            // 1. Screenshot / Snipping Tool / Print / Save
            if (
                blockScreenshots &&
                (key === 'PrintScreen' ||
                    ((e.metaKey || e.ctrlKey) && e.shiftKey && ['s', '3', '4', '5'].includes(lower)) ||
                    ((e.ctrlKey || e.metaKey) && ['p', 's'].includes(lower)))
            ) {
                e.preventDefault();
                triggerScreenshotBlackout();
                recordSecurityViolation('screenshotAttempts');
                return;
            }

            // 2. DevTools shortcuts (F12, Ctrl/Cmd+Shift+I/J/C, Ctrl/Cmd+U)
            if (
                blockDevTools &&
                (key === 'F12' ||
                    ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(lower)) ||
                    ((e.ctrlKey || e.metaKey) && lower === 'u'))
            ) {
                e.preventDefault();
                recordSecurityViolation('devToolsAttempts');
                return;
            }

            // 3. Copy / Cut / Paste / Select All / Find
            if (!allowCopyPaste && (e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 'a', 'f'].includes(lower)) {
                e.preventDefault();
                recordSecurityViolation('copyPasteAttempts');
                return;
            }

            // 4. Alt+Tab attempt
            if (blockTabSwitch && e.altKey && lower === 'tab') {
                e.preventDefault();
                if (blockScreenshots) triggerScreenshotBlackout();
                recordSecurityViolation('tabSwitches');
            }
        };

        const handleKeyUp = (e) => {
            if (blockScreenshots && e.key === 'PrintScreen') {
                triggerScreenshotBlackout();
                recordSecurityViolation('screenshotAttempts');
            }
        };

        // Live MutationObserver + Interval for Browser Extensions & Docked DevTools
        let observer = null;
        if (blockExtensions) {
            observer = new MutationObserver((mutations) => {
                for (const m of mutations) {
                    if (!m.addedNodes?.length) continue;
                    m.addedNodes.forEach((node) => {
                        if (node.nodeType !== 1) return;
                        const tag = String(node.tagName || '').toLowerCase();
                        const id = String(node.id || '').toLowerCase();
                        const cls = typeof node.className === 'string' ? node.className.toLowerCase() : '';
                        const combined = `${tag} ${id} ${cls}`;
                        const zIdx = parseInt(node.style?.zIndex || '0', 10);

                        const matchedSig = KNOWN_EXTENSION_SIGNATURES.find((sig) =>
                            combined.includes(sig)
                        );
                        if (
                            matchedSig ||
                            tag.includes('extension') ||
                            (node.shadowRoot && !id.includes('ethnotech')) ||
                            (zIdx > 9990 && !id.includes('ethnotech'))
                        ) {
                            recordSecurityViolation(
                                'extensionOverlays',
                                matchedSig ? `Detected ${matchedSig}` : 'Injected overlay blocked'
                            );
                        }
                    });
                }
            });
            observer.observe(document.body, { childList: true, subtree: false });
        }

        const securityInterval = setInterval(() => {
            if (blockDevTools) {
                const diffW = window.outerWidth - window.innerWidth;
                const diffH = window.outerHeight - window.innerHeight;
                if (diffW > 170 || diffH > 170) {
                    recordSecurityViolation('devToolsAttempts', 'Docked DevTools detected');
                }
            }
            if (blockExtensions) {
                const extList = scanForUnauthorizedExtensions();
                if (extList.length > 0) {
                    recordSecurityViolation('extensionOverlays', `Active: ${extList.join(', ')}`);
                }
            }
        }, 3500);

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('blur', handleWindowBlur);
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
        document.addEventListener('copy', handleCopyCutPaste);
        document.addEventListener('cut', handleCopyCutPaste);
        document.addEventListener('paste', handleCopyCutPaste);
        document.addEventListener('contextmenu', handleContextMenu);
        document.addEventListener('dragstart', handleDragOrSelect);
        document.addEventListener('selectstart', handleDragOrSelect);
        document.addEventListener('keydown', handleKeyDown, true);
        document.addEventListener('keyup', handleKeyUp, true);

        return () => {
            if (styleEl) styleEl.remove();
            if (observer) observer.disconnect();
            clearInterval(securityInterval);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('blur', handleWindowBlur);
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
            document.removeEventListener('copy', handleCopyCutPaste);
            document.removeEventListener('cut', handleCopyCutPaste);
            document.removeEventListener('paste', handleCopyCutPaste);
            document.removeEventListener('contextmenu', handleContextMenu);
            document.removeEventListener('dragstart', handleDragOrSelect);
            document.removeEventListener('selectstart', handleDragOrSelect);
            document.removeEventListener('keydown', handleKeyDown, true);
            document.removeEventListener('keyup', handleKeyUp, true);
        };
    }, [activeExam, recordSecurityViolation, triggerScreenshotBlackout]);

    // Countdown & Elapsed Timer (STRICTLY PAUSED when isPaused OR fullscreenLost!)
    useEffect(() => {
        if (!activeExam || isPaused || fullscreenLost) return;
        const interval = setInterval(() => {
            setElapsedSeconds((e) => e + 1);
            setSecondsLeft((prev) => {
                if (prev === null) return null;
                if (prev <= 1) {
                    if (!autoSubmitFiredRef.current) {
                        autoSubmitFiredRef.current = true;
                        handleSubmitExam(true, 'timer');
                    }
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(interval);
    }, [activeExam, isPaused, fullscreenLost, handleSubmitExam]);

    const selectedCategory = useMemo(
        () => categories.find((c) => String(c._id) === String(selectedCategoryId)) || null,
        [categories, selectedCategoryId]
    );

    const visibleExams = useMemo(() => {
        if (!selectedCategory) return [];
        return exams.filter((ex) => {
            if (String(ex.categoryId) !== String(selectedCategory._id)) return false;
            if (typeFilter === 'chapter_wise' && ex.examType !== 'chapter_wise') return false;
            if (typeFilter === 'practice_series' && ex.examType === 'chapter_wise') return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                return (
                    ex.title?.toLowerCase().includes(q) ||
                    ex.chapterName?.toLowerCase().includes(q) ||
                    ex.description?.toLowerCase().includes(q)
                );
            }
            return true;
        });
    }, [exams, selectedCategory, typeFilter, searchQuery]);

    /* ─────────────────── Step 1: Load Exam Into Sarcastic Briefing Gate ─────────────────── */
    const handleOpenBriefing = async (examItem) => {
        if (examItem.isLocked) {
            showToast(examItem.lockMessage || 'This practice exam is currently locked.', 'warning');
            return;
        }
        try {
            const res = await axios.get(`${API_BASE}/practice-exams/exams/${examItem._id}/start`, {
                headers: authHeaders
            });
            if (res.data?.success && res.data.exam) {
                const loaded = res.data.exam;
                if (!loaded.questions || loaded.questions.length === 0) {
                    showToast('This practice exam does not have any questions yet.', 'warning');
                    return;
                }
                setReviewAttempt(null);
                setAcceptedInstructions(false);
                setMockDeviceChecks({ webcam: false, mic: false, screenshare: false });
                setBriefingBannerIdx(Math.floor(Math.random() * SARCASTIC_BRIEFING_HEADERS.length));
                setBriefingExam(loaded);
            }
        } catch (err) {
            showToast(err?.response?.data?.error || 'Unable to load practice exam', 'error');
        }
    };

    /* ─────────────────── Step 2: Check Configured Shields, Mock Devices, Fullscreen & Launch ─────────────────── */
    const handleAcceptAndEnterFullscreen = async () => {
        if (!briefingExam || !acceptedInstructions) {
            showToast('Tick "I Accept" first — no skipping the fine print!', 'warning');
            return;
        }

        const bs = briefingExam.settings || {};
        if (bs.blockExtensions !== false) {
            const extFound = runExtensionScan();
            if (extFound.length > 0) {
                showToast(
                    `Disable active browser extensions (${extFound.join(', ')}) and click Re-Scan before starting!`,
                    'error'
                );
                return;
            }
        }

        if (
            (bs.requireWebcam && !mockDeviceChecks.webcam) ||
            (bs.requireMic && !mockDeviceChecks.mic) ||
            (bs.requireScreenshare && !mockDeviceChecks.screenshare)
        ) {
            showToast('Please verify the required proctoring permissions (Camera / Mic / Screenshare) first.', 'warning');
            return;
        }

        setEnteringFullscreen(true);
        try {
            if (bs.requireFullscreen !== false) {
                await requestBrowserFullscreen();
            }
            autoSubmitFiredRef.current = false;
            violationsRef.current = { ...EMPTY_VIOLATIONS };
            lastViolationAtRef.current = {};
            setViolations({ ...EMPTY_VIOLATIONS });
            setSecurityModal(null);
            setScreenshotBlackout(false);
            setActiveExam(briefingExam);
            setBriefingExam(null);
            setCurrentQIdx(0);
            setResponses({});
            setFlaggedIds({});
            setElapsedSeconds(0);
            setIsPaused(false);
            setFullscreenLost(false);
            setSecondsLeft(
                briefingExam.durationMinutes > 0 ? briefingExam.durationMinutes * 60 : null
            );
        } catch {
            showToast(
                'Fullscreen permission was blocked by your browser. Please allow Fullscreen to start the exam.',
                'error'
            );
        } finally {
            setEnteringFullscreen(false);
        }
    };

    const handleReEnterFullscreen = async () => {
        try {
            await requestBrowserFullscreen();
            setFullscreenLost(false);
        } catch {
            showToast('Please allow fullscreen mode to continue the practice exam.', 'error');
        }
    };

    const handleResumeFromPause = async () => {
        try {
            if (!isDocumentFullscreen()) {
                await requestBrowserFullscreen();
            }
            setFullscreenLost(false);
            setIsPaused(false);
        } catch {
            showToast('Please enter fullscreen mode to resume your practice exam.', 'error');
        }
    };

    /* ─────────────────── Load Past Attempt Review ─────────────────── */
    const handleOpenReview = async (attemptId, title = 'Practice Exam') => {
        try {
            const res = await axios.get(`${API_BASE}/practice-exams/attempts/${attemptId}/review`, {
                headers: authHeaders
            });
            if (res.data?.success && res.data.attempt) {
                setReviewExamTitle(res.data.attempt.practiceExamId?.title || title);
                setReviewAttempt(res.data.attempt);
            }
        } catch {
            showToast('Failed to load attempt review', 'error');
        }
    };

    /* ========================================================================
       VIEW 0: SARCASTIC PRE-EXAM BRIEFING, EXTENSION SCAN & FULLSCREEN GATE
       ======================================================================== */
    if (briefingExam) {
        const banner = SARCASTIC_BRIEFING_HEADERS[briefingBannerIdx] || SARCASTIC_BRIEFING_HEADERS[0];
        const instructionLines =
            Array.isArray(briefingExam.instructions) && briefingExam.instructions.length > 0
                ? briefingExam.instructions
                : DEFAULT_SARCASTIC_INSTRUCTIONS;
        const hasExtensions = detectedExtensions.length > 0;

        return (
            <motion.div
                key="practice-briefing-view"
                initial={{ opacity: 0, y: 20, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.34, ease: SMOOTH_EASE }}
                className="max-w-3xl mx-auto space-y-5 pb-10"
            >
                {/* Sarcastic Ethnotech Banner */}
                <div className="bg-gradient-to-r from-[#5899B5] to-[#3D7690] rounded-3xl text-white p-6 sm:p-7 shadow-md space-y-2">
                    <span className="inline-block px-3 py-0.5 rounded-full bg-white/15 border border-white/25 text-[11px] font-medium uppercase tracking-wider">
                        {banner.badge}
                    </span>
                    <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
                        {banner.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
                        {banner.subtitle}
                    </p>
                </div>

                {/* Exam Snapshot Card */}
                <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5 shadow-2xs">
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                        <div>
                            <span className="text-[11px] font-medium uppercase tracking-wider text-[#5899B5]">
                                {briefingExam.categoryName} • Proctored Pre-Exam Check
                            </span>
                            <h3 className="text-xl font-semibold text-slate-900 mt-0.5">
                                {briefingExam.title}
                            </h3>
                            {briefingExam.description && (
                                <p className="text-xs text-slate-500 mt-1">
                                    {briefingExam.description}
                                </p>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => setBriefingExam(null)}
                            className="px-3.5 py-2 rounded-xl border border-slate-200 hover:border-[#5899B5] text-xs font-medium text-slate-600 flex items-center gap-1.5 cursor-pointer"
                        >
                            <ArrowLeft size={14} /> Chicken Out (Back)
                        </button>
                    </div>

                    {/* Key Specs */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
                        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                            <span className="text-[10px] text-slate-400 block">Questions</span>
                            <span className="text-base font-mono font-semibold text-[#3D7690]">
                                {briefingExam.questions.length}
                            </span>
                        </div>
                        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                            <span className="text-[10px] text-slate-400 block">Timer</span>
                            <span className="text-base font-mono font-semibold text-[#3D7690]">
                                {briefingExam.durationMinutes > 0
                                    ? `${briefingExam.durationMinutes} min`
                                    : 'Untimed'}
                            </span>
                        </div>
                        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                            <span className="text-[10px] text-slate-400 block">Total Marks</span>
                            <span className="text-base font-mono font-semibold text-[#3D7690]">
                                {briefingExam.totalMarks}
                            </span>
                        </div>
                        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                            <span className="text-[10px] text-slate-400 block">Strike Limit</span>
                            <span className="text-base font-mono font-semibold text-rose-600">
                                {MAX_VIOLATION_STRIKES} Max
                            </span>
                        </div>
                    </div>

                    {/* Active Anti-Cheat Shields Summary + Browser Extension Scan */}
                    <div
                        className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs ${hasExtensions
                                ? 'bg-rose-50 border-rose-300 text-rose-900'
                                : 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                            }`}
                    >
                        <div className="flex items-start gap-2.5">
                            {hasExtensions ? (
                                <ShieldAlert size={18} className="text-rose-600 shrink-0 mt-0.5" />
                            ) : (
                                <ShieldCheck size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                            )}
                            <div>
                                <div className="font-semibold">
                                    {hasExtensions
                                        ? `Extensions Detected: ${detectedExtensions.join(', ')}`
                                        : 'Browser Environment Clean — Anti-Cheat Shields Armed'}
                                </div>
                                <p className="text-[11px] opacity-85 mt-0.5">
                                    {hasExtensions
                                        ? 'Nice try! Please disable all browser extensions (or open in Incognito with extensions off), then click Re-Scan.'
                                        : 'Enforced during exam: Mandatory Fullscreen • No Tab Switch • No Copy/Paste/Right-Click • Screenshot Blackout • No DevTools • No Extensions.'}
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={runExtensionScan}
                            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:border-[#5899B5] text-[11px] font-medium flex items-center gap-1.5 shrink-0 cursor-pointer self-start sm:self-center"
                        >
                            <RefreshCw size={12} /> Re-Scan
                        </button>
                    </div>

                    {/* Instructions Imported from Excel Sheet 1 */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between">
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#3D7690] flex items-center gap-1.5">
                                <ShieldAlert size={14} /> Official Exam Instructions (Read Before Accepting)
                            </h4>
                            <span className="text-[10px] text-slate-400 font-mono">
                                {instructionLines.length} Rules
                            </span>
                        </div>

                        <ol className="space-y-2.5 text-xs sm:text-[13px] text-slate-700">
                            {instructionLines.map((line, i) => (
                                <li key={i} className="flex items-start gap-2.5">
                                    <span className="w-5 h-5 rounded-full bg-[#5899B5]/15 text-[#3D7690] font-mono text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                                        {i + 1}
                                    </span>
                                    <span className="leading-relaxed">{line}</span>
                                </li>
                            ))}
                        </ol>

                        {briefingExam.settings?.enableNegativeMarking && (
                            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
                                <AlertTriangle size={14} className="shrink-0" />
                                <span>
                                    Careful! Negative marking is active (-{briefingExam.settings.negativeMarkValue} per wrong answer). Guess wisely, not wildly.
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Mock Device Permissions Gate (Camera / Mic / Screenshare when configured by Admin) */}
                    {(briefingExam.settings?.requireWebcam ||
                        briefingExam.settings?.requireMic ||
                        briefingExam.settings?.requireScreenshare) && (
                            <div className="p-4 sm:p-5 rounded-2xl bg-sky-50/60 border border-[#5899B5]/35 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-xs font-bold text-[#3D7690] flex items-center gap-1.5">
                                        <ShieldCheck size={15} /> Proctoring Device Permissions (Mock Verification)
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setMockDeviceChecks({ webcam: true, mic: true, screenshare: true })
                                        }
                                        className="px-3 py-1.5 rounded-lg bg-[#5899B5] hover:bg-[#3D7690] text-white text-[11px] font-semibold cursor-pointer"
                                    >
                                        Verify All Required Devices
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                                    {[
                                        { key: 'requireWebcam', stateKey: 'webcam', label: 'Camera Access', icon: Video },
                                        { key: 'requireMic', stateKey: 'mic', label: 'Microphone Access', icon: Mic },
                                        { key: 'requireScreenshare', stateKey: 'screenshare', label: 'Screen Sharing', icon: Monitor }
                                    ]
                                        .filter((d) => briefingExam.settings?.[d.key])
                                        .map((d) => {
                                            const DevIcon = d.icon;
                                            const ready = mockDeviceChecks[d.stateKey];
                                            return (
                                                <button
                                                    key={d.key}
                                                    type="button"
                                                    onClick={() =>
                                                        setMockDeviceChecks((p) => ({
                                                            ...p,
                                                            [d.stateKey]: !p[d.stateKey]
                                                        }))
                                                    }
                                                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition ${ready
                                                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                                            : 'bg-white border-slate-200 text-slate-700 hover:border-[#5899B5]'
                                                        }`}
                                                >
                                                    <span className="flex items-center gap-2 font-semibold">
                                                        <DevIcon size={14} /> {d.label}
                                                    </span>
                                                    <span className="text-[10.5px] font-bold">
                                                        {ready ? 'Verified' : 'Click to Allow'}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                </div>
                            </div>
                        )}

                    {/* Mandatory "I Accept" Pact Checkbox */}
                    <label
                        className={`flex items-start gap-3 p-4 rounded-2xl border-2 transition cursor-pointer ${acceptedInstructions
                                ? 'bg-[#5899B5]/10 border-[#5899B5] text-slate-900'
                                : 'bg-white border-slate-200 hover:border-[#5899B5]/50 text-slate-700'
                            }`}
                    >
                        <input
                            type="checkbox"
                            checked={acceptedInstructions}
                            onChange={(e) => setAcceptedInstructions(e.target.checked)}
                            className="mt-0.5 w-4 h-4 accent-[#5899B5] cursor-pointer shrink-0"
                        />
                        <span className="text-xs sm:text-[13px] leading-relaxed">
                            <span className="font-semibold text-[#3D7690]">I Accept</span> — I read the instructions above and agree to the exam rules configured by my administrator.
                        </span>
                    </label>

                    {/* Launch Button */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
                        <span className="text-[11px] text-slate-400">
                            {briefingExam.settings?.requireFullscreen !== false
                                ? 'Fullscreen is required to begin. Pause button is available inside the exam.'
                                : 'Ready to start your practice session. Pause button is available inside the exam.'}
                        </span>
                        <button
                            type="button"
                            disabled={
                                !acceptedInstructions ||
                                (briefingExam.settings?.blockExtensions !== false && hasExtensions) ||
                                enteringFullscreen ||
                                (briefingExam.settings?.requireWebcam && !mockDeviceChecks.webcam) ||
                                (briefingExam.settings?.requireMic && !mockDeviceChecks.mic) ||
                                (briefingExam.settings?.requireScreenshare && !mockDeviceChecks.screenshare)
                            }
                            onClick={handleAcceptAndEnterFullscreen}
                            className="px-6 py-3 rounded-2xl bg-[#5899B5] hover:bg-[#3D7690] disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed transition shadow-sm"
                        >
                            {enteringFullscreen ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <Maximize2 size={15} />
                            )}
                            {briefingExam.settings?.requireFullscreen !== false
                                ? 'Enter Fullscreen & Start Practice Exam'
                                : 'Start Practice Exam'}
                        </button>
                    </div>
                </div>
            </motion.div>
        );
    }

    /* ========================================================================
       VIEW 1: ACTIVE PROCTORED FULLSCREEN PRACTICE EXAM RUNNER
       ======================================================================== */
    if (activeExam) {
        const q = activeExam.questions[currentQIdx];
        const qId = String(q._id);
        const curAns = responses[qId];
        const isLowTime = secondsLeft !== null && secondsLeft <= 120;
        const answeredCount = activeExam.questions.filter((item) => {
            const v = responses[String(item._id)];
            return v !== undefined && v !== null && v !== '' && (!Array.isArray(v) || v.length > 0);
        }).length;

        const handleSelectSingle = (optId) => {
            setResponses((prev) => ({ ...prev, [qId]: optId }));
        };

        const handleToggleMulti = (optId) => {
            setResponses((prev) => {
                const existing = Array.isArray(prev[qId]) ? prev[qId] : [];
                const next = existing.includes(optId)
                    ? existing.filter((x) => x !== optId)
                    : [...existing, optId];
                return { ...prev, [qId]: next };
            });
        };

        const watermarkLabel = `${student?.usn || 'STUDENT'} • ${student?.name || 'ETHNOTECH'} • PROTECTED EXAM`;

        return (
            <motion.div
                id="ethnotech-practice-runner"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.28, ease: SMOOTH_EASE }}
                className="fixed inset-0 z-[90] bg-slate-50 overflow-y-auto p-4 sm:p-6 select-none"
            >
                {/* Dynamic Anti-Screenshot Student Watermark Layer */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none fixed inset-0 z-[91] overflow-hidden opacity-[0.045] flex flex-wrap items-center justify-center gap-16 -rotate-12 select-none"
                >
                    {Array.from({ length: 18 }).map((_, idx) => (
                        <span
                            key={idx}
                            className="text-sm font-mono font-semibold text-slate-900 whitespace-nowrap"
                        >
                            {watermarkLabel}
                        </span>
                    ))}
                </div>

                {/* Instant Screenshot / Window-Blur Blackout Curtain */}
                {screenshotBlackout && (
                    <div className="fixed inset-0 z-[120] bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center space-y-3">
                        <ShieldAlert size={42} className="text-rose-400" />
                        <h3 className="text-xl font-semibold">
                            Screen Protected — Capture / Focus Loss Blocked
                        </h3>
                        <p className="text-xs text-slate-300 max-w-md">
                            Screenshots, screen snips, and tab switches are strictly prohibited during Ethnotech Practice Exams.
                        </p>
                    </div>
                )}

                {/* Sarcastic Violation Warning Modal */}
                {securityModal && !screenshotBlackout && (
                    <div className="fixed inset-0 z-[110] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl border-2 border-rose-300 max-w-md w-full p-6 text-center space-y-4 shadow-2xl">
                            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
                                <ShieldAlert size={26} />
                            </div>
                            <div className="space-y-1.5">
                                <span className="inline-block px-3 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-mono font-semibold">
                                    Security Strike {securityModal.total}
                                    {securityModal.limit > 0 ? ` / ${securityModal.limit}` : ' (Warning)'}
                                </span>
                                <h3 className="text-lg font-semibold text-slate-900">
                                    {securityModal.title}
                                </h3>
                                <p className="text-xs text-slate-600 leading-relaxed">
                                    {securityModal.body}
                                </p>
                            </div>
                            {securityModal.total < MAX_VIOLATION_STRIKES && (
                                <button
                                    type="button"
                                    onClick={() => setSecurityModal(null)}
                                    className="w-full py-2.5 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold cursor-pointer"
                                >
                                    Understood — Return To Exam
                                </button>
                            )}
                        </div>
                    </div>
                )}

                <div className="relative z-[92] max-w-6xl mx-auto space-y-5 pb-10">
                    {/* Runner Top Bar */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-medium uppercase tracking-wider text-[#5899B5]">
                                    {activeExam.categoryName} • Proctored Fullscreen
                                </span>
                                <span
                                    className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-medium border ${violations.totalViolations > 0
                                            ? 'bg-rose-50 border-rose-200 text-rose-700'
                                            : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                        }`}
                                >
                                    Strikes: {violations.totalViolations}/{MAX_VIOLATION_STRIKES}
                                </span>
                            </div>
                            <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
                                {activeExam.title}
                            </h2>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <div
                                className={`px-3.5 py-2 rounded-xl border font-mono text-sm font-semibold flex items-center gap-2 ${isPaused || fullscreenLost
                                        ? 'bg-amber-50 border-amber-300 text-amber-700'
                                        : isLowTime
                                            ? 'bg-rose-50 border-rose-300 text-rose-700 animate-pulse'
                                            : 'bg-[#5899B5]/10 border-[#5899B5]/30 text-[#3D7690]'
                                    }`}
                            >
                                <Clock size={15} />
                                {secondsLeft !== null
                                    ? formatTimer(secondsLeft)
                                    : `Elapsed ${formatTimer(elapsedSeconds)}`}
                                {(isPaused || fullscreenLost) && (
                                    <span className="text-[10px] font-sans uppercase px-1.5 py-0.5 rounded bg-amber-200/70">
                                        Paused
                                    </span>
                                )}
                            </div>

                            {/* Pause / Resume Exam Button */}
                            <button
                                type="button"
                                onClick={() =>
                                    isPaused ? handleResumeFromPause() : setIsPaused(true)
                                }
                                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${isPaused
                                        ? 'bg-emerald-600 border-emerald-700 text-white hover:bg-emerald-700'
                                        : 'bg-white border-slate-200 hover:border-[#5899B5] text-slate-700'
                                    }`}
                            >
                                {isPaused ? <Play size={14} /> : <Pause size={14} />}
                                {isPaused ? 'Resume Exam' : 'Pause Exam'}
                            </button>

                            <button
                                type="button"
                                disabled={submitting}
                                onClick={() => handleSubmitExam(false, 'manual')}
                                className="px-4 py-2 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                                {submitting ? 'Submitting...' : 'Submit Practice Exam'}
                            </button>
                        </div>
                    </div>

                    {/* SARCASTIC PAUSED OVERLAY (Hides questions while clock is frozen!) */}
                    {isPaused ? (
                        <div className="bg-white rounded-3xl border border-slate-200 p-10 sm:p-14 text-center max-w-2xl mx-auto space-y-5 shadow-sm">
                            <div className="w-16 h-16 rounded-2xl bg-[#5899B5]/10 border border-[#5899B5]/25 text-[#3D7690] flex items-center justify-center mx-auto">
                                <Pause size={28} />
                            </div>
                            <div className="space-y-2">
                                <span className="text-[11px] font-medium uppercase tracking-wider text-[#5899B5]">
                                    Timer Frozen • Brain Reboot In Progress
                                </span>
                                <h3 className="text-2xl font-semibold text-slate-900">
                                    Practice Exam Paused
                                </h3>
                                <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                                    Grab some water, stretch your neck, or stare dramatically at the ceiling. We safely hid the questions while the clock naps so your brain cannot sneak-solve!
                                </p>
                            </div>

                            <div className="inline-flex items-center gap-4 px-5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-600">
                                <span>
                                    Answered: {answeredCount}/{activeExam.questions.length}
                                </span>
                                <span>•</span>
                                <span>
                                    {secondsLeft !== null
                                        ? `Time Left: ${formatTimer(secondsLeft)}`
                                        : `Elapsed: ${formatTimer(elapsedSeconds)}`}
                                </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={handleResumeFromPause}
                                    className="px-6 py-3 rounded-2xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
                                >
                                    <Play size={15} /> Resume Practice Exam
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleSubmitExam(false, 'manual')}
                                    className="px-5 py-3 rounded-2xl border border-slate-200 hover:border-[#5899B5] text-slate-700 text-xs font-medium cursor-pointer"
                                >
                                    Submit As-Is
                                </button>
                            </div>
                        </div>
                    ) : fullscreenLost ? (
                        /* SARCASTIC FULLSCREEN EXIT GUARD OVERLAY */
                        <div className="bg-white rounded-3xl border border-amber-300 p-10 sm:p-14 text-center max-w-2xl mx-auto space-y-5 shadow-sm">
                            <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
                                <Maximize2 size={28} />
                            </div>
                            <div className="space-y-2">
                                <span className="text-[11px] font-medium uppercase tracking-wider text-amber-700">
                                    Nice Try, Esc Key!
                                </span>
                                <h3 className="text-2xl font-semibold text-slate-900">
                                    Whoa There, Houdini — Fullscreen Required
                                </h3>
                                <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                                    Exiting fullscreen pauses the timer, logs a security strike, and hides your question paper. Jump back into fullscreen to continue solving like a pro.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={handleReEnterFullscreen}
                                    className="px-6 py-3 rounded-2xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
                                >
                                    <Maximize2 size={15} /> Back To Fullscreen & Resume
                                </button>
                                <button
                                    type="button"
                                    onClick={async () => {
                                        if (
                                            window.confirm(
                                                'Exit this practice exam without submitting?'
                                            )
                                        ) {
                                            setActiveExam(null);
                                            setSecondsLeft(null);
                                            setFullscreenLost(false);
                                            setSecurityModal(null);
                                            await exitBrowserFullscreen();
                                        }
                                    }}
                                    className="px-5 py-3 rounded-2xl border border-slate-200 hover:border-rose-300 text-slate-600 hover:text-rose-600 text-xs font-medium cursor-pointer"
                                >
                                    Exit Practice Exam
                                </button>
                            </div>
                        </div>
                    ) : (
                        /* ACTIVE QUESTION PAPER GRID (With Separate MCQ & Coding Section Switcher) */
                        (() => {
                            const mcqIndices = activeExam.questions
                                .map((item, idx) => (item.type !== 'coding' ? idx : -1))
                                .filter((idx) => idx >= 0);
                            const codingIndices = activeExam.questions
                                .map((item, idx) => (item.type === 'coding' ? idx : -1))
                                .filter((idx) => idx >= 0);
                            const hasBothSections = mcqIndices.length > 0 && codingIndices.length > 0;
                            const inCodingSection = q.type === 'coding';

                            return (
                                <div className="space-y-4">
                                    {/* Separate Section Switcher Bar + Active Mock Proctoring Indicators */}
                                    {(hasBothSections ||
                                        activeExam.settings?.requireWebcam ||
                                        activeExam.settings?.requireMic ||
                                        activeExam.settings?.requireScreenshare ||
                                        activeExam.isDynamicRandomPaper) && (
                                            <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    {hasBothSections && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => setCurrentQIdx(mcqIndices[0])}
                                                                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${!inCodingSection
                                                                        ? 'bg-[#5899B5] text-white border-[#5899B5]'
                                                                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#5899B5]'
                                                                    }`}
                                                            >
                                                                Section A: MCQ &amp; Objective ({mcqIndices.length})
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setCurrentQIdx(codingIndices[0])}
                                                                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition inline-flex items-center gap-1.5 cursor-pointer ${inCodingSection
                                                                        ? 'bg-[#5899B5] text-white border-[#5899B5]'
                                                                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#5899B5]'
                                                                    }`}
                                                            >
                                                                <Code2 size={13} />
                                                                Section B: Coding ({codingIndices.length})
                                                            </button>
                                                        </>
                                                    )}
                                                    {activeExam.isDynamicRandomPaper && (
                                                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold">
                                                            Unique Randomized Paper
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                                    {activeExam.settings?.requireWebcam && (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-[#3D7690] font-semibold">
                                                            <Video size={11} /> Cam Active
                                                        </span>
                                                    )}
                                                    {activeExam.settings?.requireMic && (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-[#3D7690] font-semibold">
                                                            <Mic size={11} /> Mic Active
                                                        </span>
                                                    )}
                                                    {activeExam.settings?.requireScreenshare && (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-[#3D7690] font-semibold">
                                                            <Monitor size={11} /> Screen Active
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                                        {/* Left 8 Cols: Active Question Card */}
                                        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col justify-between space-y-6">
                                            <AnimatePresence mode="wait">
                                                <motion.div
                                                    key={qId}
                                                    initial={{ opacity: 0, x: 10 }}
                                                    animate={{ opacity: 1, x: 0 }}
                                                    exit={{ opacity: 0, x: -10 }}
                                                    transition={{ duration: 0.18, ease: SMOOTH_EASE }}
                                                    className="space-y-4"
                                                >
                                                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                                                        <div className="flex items-center gap-2">
                                                            <span className="px-2.5 py-1 rounded-lg bg-[#5899B5]/10 text-[#3D7690] text-xs font-semibold">
                                                                Question {currentQIdx + 1} of{' '}
                                                                {activeExam.questions.length}
                                                            </span>
                                                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-mono">
                                                                {q.points} Mark{q.points > 1 ? 's' : ''}
                                                            </span>
                                                            {q.topicTag && (
                                                                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px]">
                                                                    {q.topicTag}
                                                                </span>
                                                            )}
                                                        </div>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setFlaggedIds((prev) => ({
                                                                    ...prev,
                                                                    [qId]: !prev[qId]
                                                                }))
                                                            }
                                                            className={`px-2.5 py-1 rounded-lg border text-xs font-medium flex items-center gap-1 cursor-pointer ${flaggedIds[qId]
                                                                    ? 'bg-amber-50 border-amber-300 text-amber-700'
                                                                    : 'bg-slate-50 border-slate-200 text-slate-600'
                                                                }`}
                                                        >
                                                            <Flag size={12} />
                                                            {flaggedIds[qId]
                                                                ? 'Marked for Review'
                                                                : 'Mark for Review'}
                                                        </button>
                                                    </div>

                                                    <p className="text-sm sm:text-base font-medium text-slate-900 leading-relaxed whitespace-pre-wrap">
                                                        {q.text}
                                                    </p>

                                                    {q.imageUrl && (
                                                        <img
                                                            src={q.imageUrl}
                                                            alt="Question visual"
                                                            draggable={false}
                                                            className="max-h-60 rounded-xl border border-slate-200 object-contain pointer-events-none"
                                                        />
                                                    )}

                                                    {q.type === 'coding' ? (
                                                        (() => {
                                                            const cd = q.codingDetails || {};
                                                            const allowedLangs =
                                                                Array.isArray(cd.allowedLanguages) && cd.allowedLanguages.filter((l) => ['python', 'javascript'].includes(l)).length > 0
                                                                    ? cd.allowedLanguages.filter((l) => ['python', 'javascript'].includes(l))
                                                                    : ['python', 'javascript'];
                                                            const defaultLang = allowedLangs.includes(cd.defaultLanguage)
                                                                ? cd.defaultLanguage
                                                                : allowedLangs[0];
                                                            const parsedAns =
                                                                curAns && typeof curAns === 'object'
                                                                    ? curAns
                                                                    : {
                                                                        language: defaultLang,
                                                                        code: cd.starterCodes?.[defaultLang] || ''
                                                                    };
                                                            const activeLang = allowedLangs.includes(parsedAns.language)
                                                                ? parsedAns.language
                                                                : defaultLang;
                                                            const activeCode =
                                                                parsedAns.code !== undefined
                                                                    ? parsedAns.code
                                                                    : cd.starterCodes?.[activeLang] || '';
                                                            const sampleCases = Array.isArray(cd.sampleTestCases) ? cd.sampleTestCases : [];
                                                            const runOut = codeTestResults[qId];

                                                            const updateCodeAns = (nextLang, nextCode) => {
                                                                setResponses((prev) => ({
                                                                    ...prev,
                                                                    [qId]: { language: nextLang, code: nextCode }
                                                                }));
                                                            };

                                                            const handleRunSampleTests = async () => {
                                                                if (!activeCode.trim()) return;
                                                                setRunningCodeTest(true);
                                                                try {
                                                                    const res = await axios.post(
                                                                        `${API_BASE}/exam/run-code`,
                                                                        {
                                                                            language: activeLang,
                                                                            code: activeCode,
                                                                            testCases: sampleCases
                                                                        },
                                                                        { headers: authHeaders }
                                                                    );
                                                                    setCodeTestResults((prev) => ({
                                                                        ...prev,
                                                                        [qId]: res.data?.data || { status: 'Completed', results: [] }
                                                                    }));
                                                                } catch (err) {
                                                                    setCodeTestResults((prev) => ({
                                                                        ...prev,
                                                                        [qId]: {
                                                                            status: 'Error',
                                                                            compileError: err?.response?.data?.error || 'Could not execute code.'
                                                                        }
                                                                    }));
                                                                } finally {
                                                                    setRunningCodeTest(false);
                                                                }
                                                            };

                                                            return (
                                                                <div className="space-y-4 pt-2">
                                                                    {cd.title && (
                                                                        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                                                                            <Code2 size={16} className="text-[#3D7690]" />
                                                                            <span>{cd.title}</span>
                                                                        </div>
                                                                    )}

                                                                    {(cd.inputFormat || cd.outputFormat || cd.constraints || cd.example) && (
                                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                                                            {cd.inputFormat && (
                                                                                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                                                                                    <span className="block text-[10px] font-bold uppercase text-slate-400">Input Format</span>
                                                                                    <p className="text-slate-700 mt-1 whitespace-pre-wrap">{cd.inputFormat}</p>
                                                                                </div>
                                                                            )}
                                                                            {cd.outputFormat && (
                                                                                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                                                                                    <span className="block text-[10px] font-bold uppercase text-slate-400">Output Format</span>
                                                                                    <p className="text-slate-700 mt-1 whitespace-pre-wrap">{cd.outputFormat}</p>
                                                                                </div>
                                                                            )}
                                                                            {cd.constraints && (
                                                                                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                                                                                    <span className="block text-[10px] font-bold uppercase text-slate-400">Constraints</span>
                                                                                    <p className="text-slate-800 font-mono mt-1 whitespace-pre-wrap">{cd.constraints}</p>
                                                                                </div>
                                                                            )}
                                                                            {cd.example && (
                                                                                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                                                                                    <span className="block text-[10px] font-bold uppercase text-slate-400">Example</span>
                                                                                    <p className="text-slate-800 font-mono mt-1 whitespace-pre-wrap">{cd.example}</p>
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    )}

                                                                    <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                                                                        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                                                                            <div className="flex items-center gap-2">
                                                                                <span className="text-xs font-semibold text-slate-600">Language:</span>
                                                                                <select
                                                                                    value={activeLang}
                                                                                    onChange={(e) => {
                                                                                        const nextL = e.target.value;
                                                                                        updateCodeAns(
                                                                                            nextL,
                                                                                            cd.starterCodes?.[nextL] || ''
                                                                                        );
                                                                                    }}
                                                                                    className="h-8 px-3 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800"
                                                                                >
                                                                                    {allowedLangs.map((lang) => (
                                                                                        <option key={lang} value={lang}>
                                                                                            {lang.toUpperCase()}
                                                                                        </option>
                                                                                    ))}
                                                                                </select>
                                                                            </div>
                                                                            <div className="flex items-center gap-2 text-xs">
                                                                                {cd.hiddenTestCaseCount > 0 && (
                                                                                    <span className="text-[11px] text-slate-500">
                                                                                        + {cd.hiddenTestCaseCount} hidden test(s) on submit
                                                                                    </span>
                                                                                )}
                                                                                {sampleCases.length > 0 && (
                                                                                    <button
                                                                                        type="button"
                                                                                        disabled={runningCodeTest}
                                                                                        onClick={handleRunSampleTests}
                                                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                                                                                    >
                                                                                        {runningCodeTest ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />}
                                                                                        Run Sample Tests ({sampleCases.length})
                                                                                    </button>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                        <textarea
                                                                            rows={11}
                                                                            value={activeCode}
                                                                            onPaste={(e) => {
                                                                                if (!activeExam.settings?.allowCopyPaste) {
                                                                                    e.preventDefault();
                                                                                    recordSecurityViolation('copyPasteAttempts');
                                                                                }
                                                                            }}
                                                                            onChange={(e) => updateCodeAns(activeLang, e.target.value)}
                                                                            placeholder={`Write your ${activeLang} solution here...`}
                                                                            className="w-full p-4 bg-slate-50/40 text-slate-900 font-mono text-xs leading-6 outline-none resize-y select-text focus:bg-white"
                                                                        />
                                                                    </div>

                                                                    {runOut && (
                                                                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                                                                            <div className="font-semibold text-slate-800">
                                                                                Run Result: {runOut.status}
                                                                                {runOut.totalCount > 0 && ` (${runOut.passedCount}/${runOut.totalCount} sample tests passed)`}
                                                                            </div>
                                                                            {runOut.compileError && (
                                                                                <pre className="p-2.5 rounded-lg bg-rose-50 text-rose-700 font-mono text-[11px] overflow-x-auto">
                                                                                    {runOut.compileError}
                                                                                </pre>
                                                                            )}
                                                                            {Array.isArray(runOut.results) && runOut.results.length > 0 && (
                                                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                                                    {runOut.results.map((r, i) => (
                                                                                        <div
                                                                                            key={i}
                                                                                            className={`p-2.5 rounded-lg border text-[11px] font-mono ${r.passed
                                                                                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                                                                                    : 'bg-rose-50 border-rose-200 text-rose-800'
                                                                                                }`}
                                                                                        >
                                                                                            <div>Case #{i + 1}: {r.passed ? 'PASSED' : 'FAILED'}</div>
                                                                                            {!r.passed && (
                                                                                                <div className="mt-1 text-[10px]">
                                                                                                    Expected: {r.expectedOutput} | Got: {r.actualOutput || r.error || '(empty)'}
                                                                                                </div>
                                                                                            )}
                                                                                        </div>
                                                                                    ))}
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            );
                                                        })()
                                                    ) : q.type === 'numeric' || q.type === 'fill_blank' ? (
                                                        <div className="space-y-1.5 pt-2">
                                                            <label className="text-xs font-medium text-slate-500">
                                                                {q.type === 'numeric'
                                                                    ? 'Enter your numeric answer:'
                                                                    : 'Type your answer:'}
                                                            </label>
                                                            <input
                                                                type={q.type === 'numeric' ? 'number' : 'text'}
                                                                step="any"
                                                                value={curAns || ''}
                                                                onPaste={(e) => {
                                                                    if (!activeExam.settings?.allowCopyPaste) {
                                                                        e.preventDefault();
                                                                        recordSecurityViolation('copyPasteAttempts');
                                                                    }
                                                                }}
                                                                onChange={(e) =>
                                                                    setResponses((prev) => ({
                                                                        ...prev,
                                                                        [qId]: e.target.value
                                                                    }))
                                                                }
                                                                placeholder="Type answer here (paste disabled)..."
                                                                className="w-full max-w-md px-4 py-3 rounded-xl border border-slate-300 focus:border-[#5899B5] text-sm font-mono outline-none select-text"
                                                            />
                                                        </div>
                                                    ) : (
                                                        <div className="space-y-2.5 pt-1">
                                                            {q.type === 'multiple_correct' && (
                                                                <p className="text-[11px] text-[#3D7690] font-medium">
                                                                    Select all options that apply.
                                                                </p>
                                                            )}
                                                            {(q.options || []).map((opt) => {
                                                                const isSelected =
                                                                    q.type === 'multiple_correct'
                                                                        ? Array.isArray(curAns) &&
                                                                        curAns.includes(opt.id)
                                                                        : curAns === opt.id;
                                                                return (
                                                                    <button
                                                                        key={opt.id}
                                                                        type="button"
                                                                        onClick={() =>
                                                                            q.type === 'multiple_correct'
                                                                                ? handleToggleMulti(opt.id)
                                                                                : handleSelectSingle(opt.id)
                                                                        }
                                                                        className={`w-full text-left p-3.5 rounded-xl border-2 flex items-center gap-3 transition-all cursor-pointer ${isSelected
                                                                                ? 'bg-[#5899B5]/10 border-[#5899B5] text-slate-900'
                                                                                : 'bg-white border-slate-200 hover:border-[#5899B5]/50 text-slate-700'
                                                                            }`}
                                                                    >
                                                                        <span
                                                                            className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-mono font-semibold shrink-0 ${isSelected
                                                                                    ? 'bg-[#5899B5] text-white'
                                                                                    : 'bg-slate-100 text-slate-600'
                                                                                }`}
                                                                        >
                                                                            {opt.id}
                                                                        </span>
                                                                        <span className="text-sm">{opt.text}</span>
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </motion.div>
                                            </AnimatePresence>

                                            {/* Navigation Footer */}
                                            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        disabled={currentQIdx === 0}
                                                        onClick={() =>
                                                            setCurrentQIdx((i) => Math.max(0, i - 1))
                                                        }
                                                        className="px-3.5 py-2 rounded-xl border border-slate-200 hover:border-[#5899B5] disabled:opacity-40 text-xs font-medium text-slate-700 flex items-center gap-1 cursor-pointer"
                                                    >
                                                        <ArrowLeft size={14} /> Previous
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setResponses((prev) => {
                                                                const copy = { ...prev };
                                                                delete copy[qId];
                                                                return copy;
                                                            })
                                                        }
                                                        className="px-3 py-2 rounded-xl border border-slate-200 hover:border-rose-300 text-xs text-slate-500 hover:text-rose-600 cursor-pointer"
                                                    >
                                                        Clear Selection
                                                    </button>
                                                </div>

                                                {currentQIdx < activeExam.questions.length - 1 ? (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setCurrentQIdx((i) =>
                                                                Math.min(
                                                                    activeExam.questions.length - 1,
                                                                    i + 1
                                                                )
                                                            )
                                                        }
                                                        className="px-4 py-2 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                                                    >
                                                        Next Question <ArrowRight size={14} />
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSubmitExam(false, 'manual')}
                                                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                                                    >
                                                        Finish & Submit
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        {/* Right 4 Cols: Question Palette & Active Security Shield */}
                                        <div className="lg:col-span-4 space-y-4">
                                            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                                                <div className="flex items-center justify-between">
                                                    <h3 className="text-sm font-semibold text-slate-800">
                                                        Question Navigator
                                                    </h3>
                                                    <span className="text-xs font-mono text-[#3D7690]">
                                                        {answeredCount}/{activeExam.questions.length} Answered
                                                    </span>
                                                </div>

                                                <div className="grid grid-cols-5 gap-2">
                                                    {activeExam.questions.map((item, idx) => {
                                                        const id = String(item._id);
                                                        const val = responses[id];
                                                        const isAns =
                                                            val !== undefined &&
                                                            val !== null &&
                                                            val !== '' &&
                                                            (!Array.isArray(val) || val.length > 0);
                                                        const isFlagged = Boolean(flaggedIds[id]);
                                                        const isCur = idx === currentQIdx;

                                                        return (
                                                            <button
                                                                key={id}
                                                                type="button"
                                                                onClick={() => setCurrentQIdx(idx)}
                                                                className={`h-10 rounded-xl border text-xs font-mono font-semibold transition cursor-pointer ${isCur
                                                                        ? 'border-[#3D7690] ring-2 ring-[#5899B5]/30 bg-[#5899B5] text-white'
                                                                        : isFlagged
                                                                            ? 'bg-amber-50 border-amber-300 text-amber-800'
                                                                            : isAns
                                                                                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                                                                                : 'bg-slate-50 border-slate-200 text-slate-600'
                                                                    }`}
                                                            >
                                                                {idx + 1}
                                                            </button>
                                                        );
                                                    })}
                                                </div>

                                                <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                                                    <span className="flex items-center gap-1.5">
                                                        <span className="w-2.5 h-2.5 rounded-xs bg-emerald-400" />{' '}
                                                        Answered
                                                    </span>
                                                    <span className="flex items-center gap-1.5">
                                                        <span className="w-2.5 h-2.5 rounded-xs bg-amber-400" />{' '}
                                                        Review
                                                    </span>
                                                    <span className="flex items-center gap-1.5">
                                                        <span className="w-2.5 h-2.5 rounded-xs bg-slate-200" />{' '}
                                                        Pending
                                                    </span>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        if (
                                                            window.confirm(
                                                                'Exit this practice exam without submitting?'
                                                            )
                                                        ) {
                                                            setActiveExam(null);
                                                            setSecondsLeft(null);
                                                            setIsPaused(false);
                                                            setFullscreenLost(false);
                                                            setSecurityModal(null);
                                                            await exitBrowserFullscreen();
                                                        }
                                                    }}
                                                    className="w-full py-2 rounded-xl border border-slate-200 hover:border-rose-300 text-xs text-slate-500 hover:text-rose-600 cursor-pointer"
                                                >
                                                    Cancel & Exit Fullscreen
                                                </button>
                                            </div>

                                            {/* Live Proctoring Status Card */}
                                            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 text-[11px] text-slate-600">
                                                <div className="font-semibold text-[#3D7690] flex items-center gap-1.5">
                                                    <ShieldCheck size={14} /> Active Proctoring Shields
                                                </div>
                                                <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                                                    <span className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-100">
                                                        Tab Switch: {activeExam.settings?.blockTabSwitch === false ? 'Off' : violations.tabSwitches}
                                                    </span>
                                                    <span className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-100">
                                                        Copy/Paste: {activeExam.settings?.allowCopyPaste ? 'Allowed' : violations.copyPasteAttempts}
                                                    </span>
                                                    <span className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-100">
                                                        Screenshots: {activeExam.settings?.blockScreenshots === false ? 'Off' : violations.screenshotAttempts}
                                                    </span>
                                                    <span className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-100">
                                                        DevTools/Ext:{' '}
                                                        {activeExam.settings?.blockDevTools === false &&
                                                            activeExam.settings?.blockExtensions === false
                                                            ? 'Off'
                                                            : violations.devToolsAttempts +
                                                            violations.extensionOverlays}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })()
                    )}
                </div>
            </motion.div>
        );
    }

    /* ========================================================================
       VIEW 2: INSTANT RESULTS & QUESTION-BY-QUESTION SOLUTIONS REVIEW
       ======================================================================== */
    if (reviewAttempt) {
        return (
            <motion.div
                key="practice-review-view"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, ease: SMOOTH_EASE }}
                className="space-y-5 pb-10"
            >
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <span className="text-xs font-medium text-[#5899B5]">
                            Practice Attempt #{reviewAttempt.attemptNumber || 1} • Solution Review
                        </span>
                        <h2 className="text-xl font-semibold text-slate-900 mt-0.5">
                            {reviewExamTitle}
                        </h2>
                        {reviewAttempt.violations?.totalViolations > 0 && (
                            <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-[11px]">
                                Proctoring Strikes Logged: {reviewAttempt.violations.totalViolations}
                                {reviewAttempt.violations.autoSubmittedByViolation
                                    ? ' (Auto-Submitted)'
                                    : ''}
                            </span>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => setReviewAttempt(null)}
                        className="px-4 py-2 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                        <ArrowLeft size={14} /> Back to Practice Exams
                    </button>
                </div>

                {/* Score Summary Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div className="bg-white rounded-2xl border border-slate-200 p-4 text-center">
                        <div className="text-xs text-slate-500">Score</div>
                        <div className="text-xl font-mono font-semibold text-[#3D7690] mt-1">
                            {reviewAttempt.score} / {reviewAttempt.totalMarks}
                        </div>
                    </div>
                    <div className="bg-white rounded-2xl border border-slate-200 p-4 text-center">
                        <div className="text-xs text-slate-500">Accuracy</div>
                        <div className="text-xl font-mono font-semibold text-[#3D7690] mt-1">
                            {reviewAttempt.percentage}%
                        </div>
                    </div>
                    <div className="bg-white rounded-2xl border border-emerald-200 p-4 text-center">
                        <div className="text-xs text-emerald-700">Correct</div>
                        <div className="text-xl font-mono font-semibold text-emerald-700 mt-1">
                            {reviewAttempt.correctCount}
                        </div>
                    </div>
                    <div className="bg-white rounded-2xl border border-rose-200 p-4 text-center">
                        <div className="text-xs text-rose-600">Wrong</div>
                        <div className="text-xl font-mono font-semibold text-rose-600 mt-1">
                            {reviewAttempt.wrongCount}
                        </div>
                    </div>
                    <div className="bg-white rounded-2xl border border-slate-200 p-4 text-center">
                        <div className="text-xs text-slate-500">Time Taken</div>
                        <div className="text-xl font-mono font-semibold text-slate-800 mt-1">
                            {formatTimer(reviewAttempt.timeTakenSeconds || 0)}
                        </div>
                    </div>
                </div>

                {/* Detailed Question Review */}
                <div className="space-y-3">
                    {(reviewAttempt.answers || []).map((ans, idx) => (
                        <div
                            key={idx}
                            className={`bg-white rounded-2xl border p-4 sm:p-5 space-y-2.5 text-xs ${ans.isCorrect
                                    ? 'border-emerald-200'
                                    : ans.isSkipped
                                        ? 'border-slate-200'
                                        : 'border-rose-200'
                                }`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-slate-800">
                                    Q{idx + 1}. {ans.questionText}
                                </span>
                                <span
                                    className={`px-2.5 py-0.5 rounded-md font-medium shrink-0 flex items-center gap-1 ${ans.isCorrect
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : ans.isSkipped
                                                ? 'bg-slate-100 text-slate-500'
                                                : 'bg-rose-50 text-rose-700'
                                        }`}
                                >
                                    {ans.isCorrect ? (
                                        <CheckCircle2 size={12} />
                                    ) : ans.isSkipped ? null : (
                                        <XCircle size={12} />
                                    )}
                                    {ans.isCorrect
                                        ? `+${ans.marksObtained}`
                                        : ans.isSkipped
                                            ? 'Skipped'
                                            : `${ans.marksObtained}`}
                                </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                                    <span className="text-slate-400 block text-[10px]">
                                        Your Answer
                                    </span>
                                    <span className="font-mono font-medium text-slate-800">
                                        {ans.isSkipped
                                            ? 'Not Answered'
                                            : Array.isArray(ans.selectedAnswer)
                                                ? ans.selectedAnswer.join(', ')
                                                : String(ans.selectedAnswer)}
                                    </span>
                                </div>
                                <div className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200">
                                    <span className="text-emerald-700 block text-[10px]">
                                        Correct Answer
                                    </span>
                                    <span className="font-mono font-medium text-emerald-800">
                                        {ans.correctAnswerDisplay}
                                    </span>
                                </div>
                            </div>

                            {ans.explanation && (
                                <div className="p-3 rounded-xl bg-[#5899B5]/10 border border-[#5899B5]/25 text-slate-700">
                                    <span className="font-semibold text-[#3D7690]">Explanation: </span>
                                    {ans.explanation}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </motion.div>
        );
    }

    /* ========================================================================
       VIEW 3: STUDENT CATEGORIES & CATEGORY EXAMS DIRECTORY
       ======================================================================== */
    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, ease: SMOOTH_EASE }}
            className="space-y-6 pb-10"
        >
            {/* Header */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#5899B5]/10 border border-[#5899B5]/25 text-[#3D7690] text-xs font-medium">
                        <Layers size={13} /> Proctored Practice Arena
                    </span>
                    <h1 className="text-2xl font-semibold text-slate-900 mt-1.5">
                        {selectedCategory ? selectedCategory.name : 'Practice Exams'}
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        {selectedCategory
                            ? selectedCategory.description
                            : 'Select a category below to take Practice Series (Exam 1..N) or Chapter-Wise timed assessments.'}
                    </p>
                </div>

                {selectedCategory && (
                    <button
                        type="button"
                        onClick={() => {
                            setSelectedCategoryId(null);
                            setTypeFilter('all');
                            setSearchQuery('');
                        }}
                        className="px-4 py-2 rounded-xl border border-slate-200 hover:border-[#5899B5] text-xs font-medium text-slate-700 flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                    >
                        <ArrowLeft size={14} /> All Categories
                    </button>
                )}
            </div>

            <AnimatePresence mode="wait">
                {loading ? (
                    <motion.div
                        key="practice-loading"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="bg-white rounded-2xl border border-slate-200 p-16 flex items-center justify-center gap-2 text-slate-500 text-sm"
                    >
                        <Loader2 size={20} className="animate-spin text-[#5899B5]" />
                        Loading Practice Exams...
                    </motion.div>
                ) : !selectedCategory ? (
                    /* LEVEL 1: CATEGORIES GRID */
                    <motion.div
                        key="practice-categories-grid"
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.28, ease: SMOOTH_EASE }}
                    >
                        {categories.length === 0 ? (
                            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-14 text-center space-y-2">
                                <p className="text-sm font-medium text-slate-700">
                                    No Practice Exam categories allotted yet
                                </p>
                                <p className="text-xs text-slate-500">
                                    Once your admin publishes practice categories for your college or batch, they will appear here.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {categories.map((cat, idx) => {
                                    const IconComp = ICON_MAP[cat.iconName] || BookOpen;
                                    return (
                                        <motion.div
                                            key={cat._id}
                                            initial={{ opacity: 0, y: 16, scale: 0.985 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            transition={{
                                                duration: 0.28,
                                                delay: Math.min(idx * 0.045, 0.28),
                                                ease: SMOOTH_EASE
                                            }}
                                            className="group bg-white rounded-2xl border border-slate-200 hover:border-[#5899B5] p-5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                                        >
                                            <div className="space-y-3">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="w-11 h-11 rounded-xl bg-[#5899B5]/10 border border-[#5899B5]/25 text-[#3D7690] group-hover:bg-[#5899B5] group-hover:text-white flex items-center justify-center transition-colors">
                                                        <IconComp size={20} />
                                                    </div>
                                                    {cat.isLocked ? (
                                                        <span className="px-2.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-medium flex items-center gap-1">
                                                            <Lock size={11} /> Locked
                                                        </span>
                                                    ) : (
                                                        <span className="px-2.5 py-0.5 rounded-md bg-[#5899B5]/10 text-[#3D7690] text-[11px] font-mono font-medium">
                                                            {cat.passedCount}/{cat.examCount} Passed
                                                        </span>
                                                    )}
                                                </div>

                                                <div>
                                                    <h3 className="text-base font-semibold text-slate-900">
                                                        {cat.name}
                                                    </h3>
                                                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                                                        {cat.description || 'Timed practice assessments and chapter drills.'}
                                                    </p>
                                                </div>

                                                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                                                    <span className="px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200">
                                                        {cat.seriesCount} Practice Exams
                                                    </span>
                                                    <span className="px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200">
                                                        {cat.chapterWiseCount} Chapter-Wise
                                                    </span>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => setSelectedCategoryId(cat._id)}
                                                className="mt-4 w-full py-2.5 px-4 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition"
                                            >
                                                Explore {cat.name} <ArrowRight size={14} />
                                            </button>
                                        </motion.div>
                                    );
                                })}
                            </div>
                        )}
                    </motion.div>
                ) : (
                    /* LEVEL 2: EXAMS INSIDE CATEGORY */
                    <motion.div
                        key={`practice-cat-${selectedCategory._id}`}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.28, ease: SMOOTH_EASE }}
                        className="space-y-4"
                    >
                        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                                {[
                                    { id: 'all', label: 'All Exams' },
                                    { id: 'practice_series', label: 'Practice Series (Exam 1..N)' },
                                    { id: 'chapter_wise', label: 'Chapter-Wise Exams' }
                                ].map((t) => (
                                    <button
                                        key={t.id}
                                        type="button"
                                        onClick={() => setTypeFilter(t.id)}
                                        className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition ${typeFilter === t.id
                                                ? 'bg-[#5899B5] text-white border-[#3D7690]'
                                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#5899B5]'
                                            }`}
                                    >
                                        {t.label}
                                    </button>
                                ))}
                            </div>

                            <div className="relative w-full sm:w-72">
                                <Search
                                    size={14}
                                    className="text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                                />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search practice exam or chapter..."
                                    className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-[#5899B5]"
                                />
                            </div>
                        </div>

                        {visibleExams.length === 0 ? (
                            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center text-xs text-slate-500">
                                No matching practice exams available in this view yet.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {visibleExams.map((ex, idx) => {
                                    const stats = ex.studentStats || {};
                                    const limitReached =
                                        ex.maxAttempts > 0 && stats.attemptsUsed >= ex.maxAttempts;

                                    return (
                                        <motion.div
                                            key={ex._id}
                                            initial={{ opacity: 0, y: 14, scale: 0.985 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            transition={{
                                                duration: 0.26,
                                                delay: Math.min(idx * 0.03, 0.24),
                                                ease: SMOOTH_EASE
                                            }}
                                            className={`bg-white rounded-2xl border p-5 flex flex-col justify-between transition-all ${ex.isLocked
                                                    ? 'border-amber-200 bg-amber-50/20'
                                                    : 'border-slate-200 hover:border-[#5899B5] hover:shadow-md hover:-translate-y-0.5'
                                                }`}
                                        >
                                            <div className="space-y-3">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="px-2.5 py-0.5 rounded-md bg-[#5899B5]/10 text-[#3D7690] text-[10px] font-medium uppercase">
                                                        {ex.examType === 'chapter_wise'
                                                            ? `Chapter ${ex.chapterNumber || ''}`
                                                            : ex.examType === 'demo'
                                                                ? 'Demo'
                                                                : `Practice #${ex.seriesNumber || 1}`}
                                                    </span>

                                                    {ex.isLocked ? (
                                                        <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-medium flex items-center gap-1">
                                                            <Lock size={10} /> Locked
                                                        </span>
                                                    ) : stats.bestPercentage !== null &&
                                                        stats.bestPercentage !== undefined ? (
                                                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-mono font-medium">
                                                            Best: {stats.bestPercentage}%
                                                        </span>
                                                    ) : (
                                                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[10px]">
                                                            {ex.difficulty}
                                                        </span>
                                                    )}
                                                </div>

                                                <div>
                                                    <h3 className="text-base font-semibold text-slate-900">
                                                        {ex.title}
                                                    </h3>
                                                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                                                        {ex.description || 'Timed proctored practice exam.'}
                                                    </p>
                                                </div>

                                                <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-600">
                                                    <span className="px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-1">
                                                        <Clock size={11} className="text-[#5899B5]" />
                                                        {ex.durationMinutes > 0
                                                            ? `${ex.durationMinutes} min`
                                                            : 'Untimed'}
                                                    </span>
                                                    <span className="px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200">
                                                        {ex.questionCount} Qs • {ex.totalMarks} Marks
                                                    </span>
                                                    <span className="px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-1">
                                                        <RotateCcw size={11} className="text-[#5899B5]" />
                                                        {ex.maxAttempts > 0
                                                            ? `${stats.attemptsUsed || 0}/${ex.maxAttempts} Used`
                                                            : `${stats.attemptsUsed || 0} Attempts (Unlimited)`}
                                                    </span>
                                                </div>

                                                {ex.isLocked && ex.lockMessage && (
                                                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex items-start gap-1.5">
                                                        <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                                                        <span>{ex.lockMessage}</span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="pt-4 mt-4 border-t border-slate-100 flex items-center gap-2">
                                                {ex.isLocked ? (
                                                    <button
                                                        type="button"
                                                        disabled
                                                        className="flex-1 py-2 px-3 rounded-xl bg-slate-100 text-slate-400 text-xs font-medium flex items-center justify-center gap-1.5 cursor-not-allowed"
                                                    >
                                                        <Lock size={13} /> Locked by Admin
                                                    </button>
                                                ) : limitReached ? (
                                                    <button
                                                        type="button"
                                                        disabled
                                                        className="flex-1 py-2 px-3 rounded-xl bg-slate-100 text-slate-500 text-xs font-medium cursor-not-allowed"
                                                    >
                                                        Max Attempts Used
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenBriefing(ex)}
                                                        className="flex-1 py-2 px-3 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition"
                                                    >
                                                        <Play size={13} />
                                                        {stats.attemptsUsed > 0
                                                            ? 'Retake Practice'
                                                            : 'Start Practice'}
                                                    </button>
                                                )}

                                                {stats.lastAttemptId && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleOpenReview(stats.lastAttemptId, ex.title)
                                                        }
                                                        className="p-2 rounded-xl border border-slate-200 hover:border-[#5899B5] text-[#3D7690] cursor-pointer"
                                                        title="Review Last Attempt"
                                                    >
                                                        <Eye size={15} />
                                                    </button>
                                                )}
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

export default StudentPracticeExamsTab;
