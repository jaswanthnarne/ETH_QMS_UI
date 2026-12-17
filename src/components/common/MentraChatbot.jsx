import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import {
    X,
    Send,
    Compass,
    RotateCcw,
    ArrowRight,
    Copy,
    Check,
    Maximize2,
    Minimize2,
    RefreshCw,
    GripHorizontal
} from 'lucide-react';
import useAuthStore from '../../store/authStore';
import useStudentAuthStore from '../../store/studentAuthStore';
import { generateMentraResponse } from '../../utils/mentraEngine';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const BOT_BTN_SIZE = 64;
const EDGE_MARGIN = 16;
const POSITION_STORAGE_KEY = 'mentra_bot_position_v1';

const QUICK_PROMPTS_STUDENT = [
    'My attendance status',
    'Show my progress',
    'My exam scores',
    'Placement eligibility',
    'Explain Binary Search',
    'Python chapters'
];

const QUICK_PROMPTS_STAFF = [
    'Platform summary',
    'Explain Dijkstra',
    'Compare sorting algorithms',
    'Python chapters',
    'Big-O complexity table',
    'TCS coding questions'
];

const clampToViewport = (x, y) => {
    if (typeof window === 'undefined') return { x: 20, y: 20 };
    const maxX = Math.max(EDGE_MARGIN, window.innerWidth - BOT_BTN_SIZE - EDGE_MARGIN);
    const maxY = Math.max(EDGE_MARGIN, window.innerHeight - BOT_BTN_SIZE - EDGE_MARGIN);
    return {
        x: Math.min(maxX, Math.max(EDGE_MARGIN, Math.round(x))),
        y: Math.min(maxY, Math.max(EDGE_MARGIN, Math.round(y)))
    };
};

const getDefaultBotPos = () => {
    if (typeof window === 'undefined') return { x: 24, y: 24 };
    return clampToViewport(
        window.innerWidth - BOT_BTN_SIZE - 22,
        window.innerHeight - BOT_BTN_SIZE - 22
    );
};

const MentraChatbot = ({ prefix = '' }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, token: staffToken } = useAuthStore();
    const { student, token: studentToken } = useStudentAuthStore();

    // Strict Exam-Page Protection: NEVER show or open MENTRA when an exam (official or practice) is active
    const [isPracticeExamActive, setIsPracticeExamActive] = useState(() => {
        try {
            return sessionStorage.getItem('eth_practice_exam_active') === '1';
        } catch {
            return false;
        }
    });

    useEffect(() => {
        const onPracticeToggle = (e) => {
            const active = Boolean(e?.detail?.active);
            setIsPracticeExamActive(active);
            if (active) setIsOpen(false);
        };
        window.addEventListener('ethnotech:practice-exam-state', onPracticeToggle);
        return () => window.removeEventListener('ethnotech:practice-exam-state', onPracticeToggle);
    }, []);

    const isExamRoute = useMemo(() => {
        if (isPracticeExamActive) return true;
        const path = String(location.pathname || '').toLowerCase();
        const search = String(location.search || '').toLowerCase();
        return (
            path.startsWith('/exam/') ||
            path === '/exam' ||
            path.startsWith('/resume') ||
            path.includes('/take-exam') ||
            path.includes('/live-exam') ||
            search.includes('exammode=true')
        );
    }, [location.pathname, location.search, isPracticeExamActive]);

    const isStudent = Boolean(student);
    const activeRole = isStudent ? 'student' : user?.role || 'student';
    const activeToken = isStudent ? studentToken : staffToken;
    const activeActor = isStudent ? student : user;
    const actorName = isStudent
        ? student?.name?.split(' ')[0] || 'Student'
        : user?.firstName || 'Admin';

    const storageKey = `mentra_chat_history_${activeActor?._id || activeActor?.usn || 'user'}`;

    const [isOpen, setIsOpen] = useState(false);
    const [isExpanded, setIsExpanded] = useState(false);
    const [inputText, setInputText] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [lmsContext, setLmsContext] = useState(null);
    const [contextLoading, setContextLoading] = useState(false);
    const [copiedMsgId, setCopiedMsgId] = useState(null);
    const [showTooltip, setShowTooltip] = useState(true);

    // Draggable Bot Position State (persisted per browser)
    const [botPos, setBotPos] = useState(() => {
        try {
            const raw = localStorage.getItem(POSITION_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
                    return clampToViewport(parsed.x, parsed.y);
                }
            }
        } catch {
            /* ignore */
        }
        return getDefaultBotPos();
    });
    const [isDragging, setIsDragging] = useState(false);

    const dragMetaRef = useRef({
        active: false,
        startPointerX: 0,
        startPointerY: 0,
        startBotX: 0,
        startBotY: 0,
        moved: false
    });

    const buildWelcomeMessage = useCallback(
        () => ({
            id: 'mentra-welcome',
            sender: 'mentra',
            timestamp: new Date().toISOString(),
            title: `Hi ${actorName}! I'm MENTRA`,
            text: isStudent
                ? `Your Instant LMS Awareness assistant is online. Ask me about your live attendance, exam scores, placement eligibility, to-do list, or any of the 66 AlgoPlay algorithms & 80 ByteBase chapters.`
                : `Your Instant LMS Awareness assistant is online. Ask me for a live platform summary, or explore any AlgoPlay algorithm, ByteBase chapter, or Code2Career prep track.`,
            bullets: [],
            actions: []
        }),
        [actorName, isStudent]
    );

    const [messages, setMessages] = useState(() => {
        try {
            const raw = sessionStorage.getItem(storageKey);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
        } catch {
            /* ignore */
        }
        return [buildWelcomeMessage()];
    });

    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    // Force-close immediately if navigating into an exam page
    useEffect(() => {
        if (isExamRoute && isOpen) {
            setIsOpen(false);
        }
    }, [isExamRoute, isOpen]);

    // Keep bot clamped cleanly inside viewport on browser resize
    useEffect(() => {
        const handleResize = () => {
            setBotPos((prev) => clampToViewport(prev.x, prev.y));
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Persist position whenever drag ends
    const saveBotPos = useCallback((pos) => {
        try {
            localStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify(pos));
        } catch {
            /* ignore */
        }
    }, []);

    // Unified Pointer Drag Handlers (Mouse + Touch)
    const startDrag = (e) => {
        // Ignore right-click or clicks on action buttons inside header
        if (e.button !== undefined && e.button !== 0) return;
        dragMetaRef.current = {
            active: true,
            startPointerX: e.clientX,
            startPointerY: e.clientY,
            startBotX: botPos.x,
            startBotY: botPos.y,
            moved: false
        };
        setIsDragging(true);
    };

    useEffect(() => {
        const handlePointerMove = (e) => {
            if (!dragMetaRef.current.active) return;
            const dx = e.clientX - dragMetaRef.current.startPointerX;
            const dy = e.clientY - dragMetaRef.current.startPointerY;
            if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
                dragMetaRef.current.moved = true;
            }
            const next = clampToViewport(
                dragMetaRef.current.startBotX + dx,
                dragMetaRef.current.startBotY + dy
            );
            setBotPos(next);
        };

        const handlePointerUp = () => {
            if (!dragMetaRef.current.active) return;
            dragMetaRef.current.active = false;
            setIsDragging(false);
            setBotPos((latest) => {
                saveBotPos(latest);
                return latest;
            });
        };

        window.addEventListener('pointermove', handlePointerMove);
        window.addEventListener('pointerup', handlePointerUp);
        window.addEventListener('pointercancel', handlePointerUp);
        return () => {
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('pointerup', handlePointerUp);
            window.removeEventListener('pointercancel', handlePointerUp);
        };
    }, [saveBotPos]);

    // Auto-hide initial floating greeting bubble after 8 seconds
    useEffect(() => {
        const t = setTimeout(() => setShowTooltip(false), 8000);
        return () => clearTimeout(t);
    }, []);

    // Persist chat messages per session
    useEffect(() => {
        try {
            sessionStorage.setItem(storageKey, JSON.stringify(messages.slice(-40)));
        } catch {
            /* ignore */
        }
    }, [messages, storageKey]);

    // Auto-scroll to newest message
    useEffect(() => {
        if (isOpen) {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
            setTimeout(() => inputRef.current?.focus(), 120);
        }
    }, [messages, isOpen, isTyping]);

    // Fetch live LMS Context snapshot from MongoDB
    const fetchLiveContext = async () => {
        if (!activeToken) return;
        setContextLoading(true);
        try {
            const res = await axios.get(`${API_BASE}/mentra/context`, {
                headers: { Authorization: `Bearer ${activeToken}` }
            });
            if (res.data?.success && res.data.context) {
                setLmsContext(res.data.context);
            }
        } catch {
            /* graceful fallback to client-side curriculum + localStorage telemetry */
        } finally {
            setContextLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen && activeToken && !lmsContext) {
            fetchLiveContext();
        }
    }, [isOpen, activeToken]);

    const quickPrompts = useMemo(
        () => (isStudent ? QUICK_PROMPTS_STUDENT : QUICK_PROMPTS_STAFF),
        [isStudent]
    );

    const handleSendMessage = async (textOverride = null) => {
        const query = String(textOverride ?? inputText).trim();
        if (!query) return;

        const userMsg = {
            id: `u-${Date.now()}`,
            sender: 'user',
            text: query,
            timestamp: new Date().toISOString()
        };

        setMessages((prev) => [...prev, userMsg]);
        if (!textOverride) setInputText('');
        setIsTyping(true);

        let currentCtx = lmsContext;
        if (!currentCtx && activeToken) {
            try {
                const res = await axios.get(`${API_BASE}/mentra/context`, {
                    headers: { Authorization: `Bearer ${activeToken}` }
                });
                if (res.data?.success && res.data.context) {
                    currentCtx = res.data.context;
                    setLmsContext(currentCtx);
                }
            } catch {
                /* continue with local curriculum engine */
            }
        }

        setTimeout(() => {
            const reply = generateMentraResponse(query, {
                context: currentCtx,
                role: activeRole,
                prefix,
                actor: activeActor
            });

            setMessages((prev) => [
                ...prev,
                {
                    id: `m-${Date.now()}`,
                    sender: 'mentra',
                    timestamp: new Date().toISOString(),
                    ...reply
                }
            ]);
            setIsTyping(false);
        }, 220);
    };

    const handleResetChat = () => {
        setMessages([buildWelcomeMessage()]);
        fetchLiveContext();
    };

    const handleCopyCode = (msgId, snippet) => {
        navigator.clipboard?.writeText(snippet);
        setCopiedMsgId(msgId);
        setTimeout(() => setCopiedMsgId(null), 1500);
    };

    // Never render if not logged in OR if on any exam page
    if (!activeActor || isExamRoute) return null;

    // Smart viewport-aware chat drawer anchoring relative to current botPos
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const drawerWidth = isExpanded ? Math.min(540, vw - 24) : Math.min(400, vw - 24);
    const drawerHeight = isExpanded ? Math.min(680, vh - 110) : Math.min(550, vh - 110);

    const openAbove = botPos.y > vh / 2;
    const rawDrawerLeft =
        botPos.x + BOT_BTN_SIZE / 2 > vw / 2
            ? botPos.x + BOT_BTN_SIZE - drawerWidth
            : botPos.x;
    const drawerLeft = Math.min(vw - drawerWidth - 12, Math.max(12, rawDrawerLeft));
    const drawerTop = openAbove
        ? Math.max(12, botPos.y - drawerHeight - 12)
        : Math.min(vh - drawerHeight - 12, botPos.y + BOT_BTN_SIZE + 12);

    const tooltipOnLeft = botPos.x > vw / 2;

    return (
        <div className="font-['Inter']">
            {/* Smart-Positioned Chat Drawer Window */}
            {isOpen && (
                <div
                    style={{
                        left: `${drawerLeft}px`,
                        top: `${drawerTop}px`,
                        width: `${drawerWidth}px`,
                        height: `${drawerHeight}px`
                    }}
                    className="fixed z-[80] bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col"
                >
                    {/* Header (also acts as a Drag Handle!) */}
                    <div
                        onPointerDown={startDrag}
                        className={`bg-gradient-to-r from-[#5899B5] to-[#3D7690] text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0 select-none touch-none ${
                            isDragging ? 'cursor-grabbing' : 'cursor-grab'
                        }`}
                        title="Drag to move MENTRA anywhere on screen"
                    >
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="relative shrink-0">
                                <img
                                    src="/assets/mentra-avatar.png"
                                    alt="MENTRA"
                                    draggable={false}
                                    className="w-11 h-11 rounded-full bg-white p-0.5 object-contain shadow-sm"
                                />
                                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#3D7690]" />
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                    <h3 className="text-sm font-semibold tracking-wide truncate">
                                        MENTRA
                                    </h3>
                                    <span className="px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider rounded-md bg-white/20 text-white">
                                        LMS Guide
                                    </span>
                                    <GripHorizontal size={13} className="opacity-70 ml-0.5" />
                                </div>
                                <p className="text-[11px] text-blue-100 truncate">
                                    {contextLoading
                                        ? 'Syncing live LMS telemetry...'
                                        : 'Instant LMS Awareness • Drag to move'}
                                </p>
                            </div>
                        </div>

                        <div
                            className="flex items-center gap-1 shrink-0"
                            onPointerDown={(e) => e.stopPropagation()}
                        >
                            <button
                                type="button"
                                onClick={fetchLiveContext}
                                title="Refresh Live LMS Data"
                                className="p-1.5 rounded-xl hover:bg-white/15 transition cursor-pointer"
                            >
                                <RefreshCw
                                    size={15}
                                    className={contextLoading ? 'animate-spin' : ''}
                                />
                            </button>
                            <button
                                type="button"
                                onClick={handleResetChat}
                                title="Clear Conversation"
                                className="p-1.5 rounded-xl hover:bg-white/15 transition cursor-pointer"
                            >
                                <RotateCcw size={15} />
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsExpanded((e) => !e)}
                                title={isExpanded ? 'Compact Size' : 'Expand Window'}
                                className="p-1.5 rounded-xl hover:bg-white/15 transition cursor-pointer hidden sm:inline-flex"
                            >
                                {isExpanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                title="Close MENTRA"
                                className="p-1.5 rounded-xl hover:bg-white/15 transition cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    </div>

                    {/* Messages Scroll Area */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/70">
                        {messages.map((msg) => {
                            const isUser = msg.sender === 'user';
                            if (isUser) {
                                return (
                                    <div key={msg.id} className="flex justify-end">
                                        <div className="max-w-[82%] bg-[#5899B5] text-white px-3.5 py-2.5 rounded-2xl rounded-br-md text-xs leading-relaxed shadow-2xs">
                                            {msg.text}
                                        </div>
                                    </div>
                                );
                            }

                            return (
                                <div key={msg.id} className="flex items-start gap-2.5">
                                    <img
                                        src="/assets/mentra-avatar.png"
                                        alt="MENTRA"
                                        className="w-8 h-8 rounded-full bg-white border border-[#5899B5]/30 p-0.5 object-contain shrink-0 mt-0.5"
                                    />
                                    <div className="max-w-[86%] bg-white border border-slate-200/90 rounded-2xl rounded-tl-md p-3.5 shadow-2xs space-y-2.5 text-xs text-slate-700">
                                        {msg.title && (
                                            <div className="text-[13px] font-semibold text-[#3D7690]">
                                                {msg.title}
                                            </div>
                                        )}
                                        {msg.text && (
                                            <p className="leading-relaxed text-slate-600">
                                                {msg.text}
                                            </p>
                                        )}

                                        {/* Structured Live Metrics Strip */}
                                        {Array.isArray(msg.metrics) && msg.metrics.length > 0 && (
                                            <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                                                {msg.metrics.map((m, i) => (
                                                    <div
                                                        key={i}
                                                        className="p-2 rounded-xl bg-slate-50 border border-slate-200/80 text-center"
                                                    >
                                                        <div className="text-[10px] text-slate-400 truncate">
                                                            {m.label}
                                                        </div>
                                                        <div className="text-xs font-mono font-semibold text-[#3D7690] mt-0.5 truncate">
                                                            {m.value}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {/* Key Points / Live Lists */}
                                        {Array.isArray(msg.bullets) && msg.bullets.length > 0 && (
                                            <ul className="space-y-1 text-[11.5px] text-slate-600 pl-1">
                                                {msg.bullets.map((b, i) => (
                                                    <li key={i} className="flex items-start gap-1.5">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-[#5899B5] mt-1.5 shrink-0" />
                                                        <span className="leading-snug">{b}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}

                                        {/* Code Block with Copy */}
                                        {msg.code?.snippet && (
                                            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-900">
                                                <div className="flex items-center justify-between px-3 py-1.5 bg-slate-800/90 text-[10px] font-mono text-slate-300">
                                                    <span>{msg.code.lang || 'CODE'}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleCopyCode(msg.id, msg.code.snippet)
                                                        }
                                                        className="flex items-center gap-1 hover:text-white cursor-pointer"
                                                    >
                                                        {copiedMsgId === msg.id ? (
                                                            <>
                                                                <Check size={11} className="text-emerald-400" /> Copied
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Copy size={11} /> Copy
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                                <pre className="p-3 text-[11px] font-mono text-slate-100 overflow-x-auto max-h-44 leading-relaxed">
                                                    <code>{msg.code.snippet}</code>
                                                </pre>
                                            </div>
                                        )}

                                        {/* Direct LMS Action Jump Pills */}
                                        {Array.isArray(msg.actions) && msg.actions.length > 0 && (
                                            <div className="flex flex-wrap gap-1.5 pt-1">
                                                {msg.actions.map((act, i) => (
                                                    <button
                                                        key={i}
                                                        type="button"
                                                        onClick={() => {
                                                            navigate(act.path);
                                                            if (window.innerWidth < 640) setIsOpen(false);
                                                        }}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#5899B5]/10 hover:bg-[#5899B5] text-[#3D7690] hover:text-white border border-[#5899B5]/25 text-[11px] font-medium transition-colors cursor-pointer"
                                                    >
                                                        <span>{act.label}</span>
                                                        <ArrowRight size={11} />
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}

                        {/* Typing Indicator */}
                        {isTyping && (
                            <div className="flex items-center gap-2.5">
                                <img
                                    src="/assets/mentra-avatar.png"
                                    alt="MENTRA"
                                    className="w-8 h-8 rounded-full bg-white border border-[#5899B5]/30 p-0.5 object-contain shrink-0"
                                />
                                <div className="bg-white border border-slate-200 px-3.5 py-2.5 rounded-2xl rounded-tl-md flex items-center gap-1.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#5899B5] animate-bounce" />
                                    <span
                                        className="w-1.5 h-1.5 rounded-full bg-[#5899B5] animate-bounce"
                                        style={{ animationDelay: '120ms' }}
                                    />
                                    <span
                                        className="w-1.5 h-1.5 rounded-full bg-[#5899B5] animate-bounce"
                                        style={{ animationDelay: '240ms' }}
                                    />
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Quick Suggestion Chips */}
                    <div className="px-3.5 py-2 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto shrink-0">
                        <Compass size={13} className="text-[#5899B5] shrink-0" />
                        {quickPrompts.map((prompt) => (
                            <button
                                key={prompt}
                                type="button"
                                onClick={() => handleSendMessage(prompt)}
                                className="px-2.5 py-1 rounded-full bg-slate-50 hover:bg-[#5899B5]/10 text-slate-600 hover:text-[#3D7690] border border-slate-200/80 hover:border-[#5899B5]/40 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer"
                            >
                                {prompt}
                            </button>
                        ))}
                    </div>

                    {/* Input Composer */}
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleSendMessage();
                        }}
                        className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
                    >
                        <input
                            ref={inputRef}
                            type="text"
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            placeholder="Ask MENTRA about attendance, DSA, chapters..."
                            className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5899B5] text-xs text-slate-800 outline-none transition-colors"
                        />
                        <button
                            type="submit"
                            disabled={!inputText.trim() || isTyping}
                            className="p-2.5 rounded-xl bg-[#5899B5] hover:bg-[#3D7690] disabled:opacity-45 text-white transition-colors cursor-pointer shrink-0"
                            title="Send message"
                        >
                            <Send size={15} />
                        </button>
                    </form>
                </div>
            )}

            {/* Freely Draggable Floating MENTRA Avatar Launcher Button */}
            <div
                style={{
                    left: `${botPos.x}px`,
                    top: `${botPos.y}px`
                }}
                className="fixed z-[81] select-none touch-none"
            >
                {!isOpen && showTooltip && !isDragging && (
                    <button
                        type="button"
                        onClick={() => {
                            setShowTooltip(false);
                            setIsOpen(true);
                        }}
                        className={`hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white border border-[#5899B5]/35 shadow-lg text-xs text-slate-700 hover:border-[#5899B5] transition-all cursor-pointer whitespace-nowrap absolute top-1/2 -translate-y-1/2 ${
                            tooltipOnLeft ? 'right-[74px]' : 'left-[74px]'
                        }`}
                    >
                        <span className="font-semibold text-[#3D7690]">Ask MENTRA</span>
                        <span className="text-slate-500">• Drag anywhere</span>
                    </button>
                )}

                <button
                    type="button"
                    onPointerDown={startDrag}
                    onClick={() => {
                        if (dragMetaRef.current.moved) {
                            dragMetaRef.current.moved = false;
                            return;
                        }
                        setShowTooltip(false);
                        setIsOpen((prev) => !prev);
                    }}
                    aria-label="Toggle or drag MENTRA Assistant"
                    title="Click to open MENTRA • Drag anywhere to move"
                    className={`group relative w-16 h-16 rounded-full bg-white p-1 border-2 border-[#5899B5] shadow-xl flex items-center justify-center transition-shadow ${
                        isDragging
                            ? 'cursor-grabbing scale-105 shadow-2xl ring-4 ring-[#5899B5]/25'
                            : 'cursor-grab hover:shadow-2xl hover:scale-105'
                    }`}
                >
                    <img
                        src="/assets/mentra-avatar.png"
                        alt="MENTRA Chatbot"
                        draggable={false}
                        className="w-full h-full rounded-full object-contain pointer-events-none"
                    />
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center pointer-events-none">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                    </span>
                </button>
            </div>
        </div>
    );
};

export default MentraChatbot;
