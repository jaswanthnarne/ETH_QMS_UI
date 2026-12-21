import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import {
    ArrowRight,
    ClipboardList,
    Code2,
    BookOpen,
    Briefcase,
    ChevronDown,
    CheckCircle2,
    Clock,
    ShieldCheck,
    Terminal,
    Users,
    CalendarCheck,
    Award,
    Play,
    BarChart3,
    Star,
    Layers
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import HeroErpWindow from '../components/landing/HeroErpWindow';
import {
    HeadingSvgStyles,
    CoderAvatarSvg,
    GraduateAvatarSvg,
    SupportAvatarSvg
} from '../components/landing/HeadingSvgs';

/* ───────────────────────── Institutional ERP Data ───────────────────────── */

const COLLEGES = [
    {
        id: 'mitm',
        code: 'MITM',
        name: 'MIT Mysore',
        sub: 'Maharaja Inst. of Technology',
        logo: 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://mitmysore.in&size=128',
        fallbackLogo: 'https://www.google.com/s2/favicons?domain=mitmysore.in&sz=128',
    },
    {
        id: 'parul',
        code: 'PU',
        name: 'Parul University',
        sub: 'Vadodara · NAAC A++',
        logo: 'https://upload.wikimedia.org/wikipedia/en/8/86/Parul_University_logo.svg',
        fallbackLogo: 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://paruluniversity.ac.in&size=128',
    },
    {
        id: 'vtu',
        code: 'VTU',
        name: 'VTU Belagavi',
        sub: 'Visvesvaraya Tech. University',
        logo: 'https://upload.wikimedia.org/wikipedia/en/a/a0/Visvesvaraya_Technological_University_logo.png',
        fallbackLogo: 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://vtu.ac.in&size=128',
    },
    {
        id: 'psg',
        code: 'PSG',
        name: 'PSG Tech',
        sub: 'Coimbatore · Autonomous',
        logo: 'https://upload.wikimedia.org/wikipedia/ta/6/6c/PSG_College_of_Technology_logo.jpg',
        fallbackLogo: 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://www.psgtech.edu&size=128',
    },
    {
        id: 'nmit',
        code: 'NMIT',
        name: 'NMIT Bengaluru',
        sub: 'Nitte Meenakshi Inst. of Tech',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/8/83/NMIT-Logo.svg',
        fallbackLogo: 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://www.nmit.ac.in&size=128',
    },
    {
        id: 'fisat',
        code: 'FISAT',
        name: 'FISAT Kochi',
        sub: 'Federal Inst. of Science & Tech',
        logo: 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://fisat.ac.in&size=128',
        fallbackLogo: 'https://www.google.com/s2/favicons?domain=fisat.ac.in&sz=128',
    },
    {
        id: 'bmsit',
        code: 'BMSIT',
        name: 'BMSIT Bengaluru',
        sub: 'BMS Inst. of Technology',
        logo: 'https://upload.wikimedia.org/wikipedia/en/6/65/B.M.S._Institute_of_Technology_and_Management_logo.png',
        fallbackLogo: 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://bmsit.ac.in&size=128',
    },
    {
        id: 'msrit',
        code: 'MSRIT',
        name: 'Ramaiah Inst. of Tech',
        sub: 'MSRIT Bengaluru · Autonomous',
        logo: 'https://upload.wikimedia.org/wikipedia/en/5/5a/Ramaiah_Institutions_Logo.png',
        fallbackLogo: 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://www.msrit.edu&size=128',
    },
    {
        id: 'rvce',
        code: 'RVCE',
        name: 'RV College of Engg.',
        sub: 'RVCE Bengaluru · Autonomous',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/1/1f/New_RV_College_logo.png',
        fallbackLogo: 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://www.rvce.edu.in&size=128',
    },
    {
        id: 'kiit',
        code: 'KIIT',
        name: 'KIIT University',
        sub: 'Bhubaneswar · Deemed Univ.',
        logo: 'https://upload.wikimedia.org/wikipedia/en/e/ef/KIIT_logo.svg',
        fallbackLogo: 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://kiit.ac.in&size=128',
    },
    {
        id: 'tce',
        code: 'TCE',
        name: 'TCE Gadag',
        sub: 'Tontadarya College of Engg.',
        logo: 'https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://www.tcegadag.org&size=128',
        fallbackLogo: 'https://www.google.com/s2/favicons?domain=tcegadag.org&sz=128',
    },
];

const ERP_MODULES = [
    {
        code: 'MODULE 01',
        tag: 'Fullscreen Lock',
        icon: ClipboardList,
        title: 'Proctored Exam Engine',
        desc: 'Run scheduled MCQ and coding assessments across entire engineering batches with mandatory fullscreen enforcement, tab-switch telemetry, and auto-resume.',
        meta: 'MCQ + Coding Sections',
    },
    {
        code: 'MODULE 02',
        tag: '5 Languages',
        icon: Code2,
        title: 'Multi-Language Coding Lab',
        desc: 'Built-in browser IDE supporting Python 3, JavaScript, Java, C++, and C with live public sample test execution and automated private test evaluation.',
        meta: 'Public & Private Cases',
    },
    {
        code: 'MODULE 03',
        tag: '2,900+ Questions',
        icon: BookOpen,
        title: 'Practice Exam Arena',
        desc: 'Structured 50-question practice exams and chapter-wise drills spanning Quantitative Aptitude, Logical Reasoning, Soft Skills, and technical foundations.',
        meta: 'Pause, Resume & Review',
    },
    {
        code: 'MODULE 04',
        tag: 'Live Sync',
        icon: CalendarCheck,
        title: 'Session-Wise Attendance',
        desc: 'Course and batch attendance logged directly by campus trainers so students always see verified percentages and eligibility thresholds in real time.',
        meta: '75% Eligibility Tracking',
    },
    {
        code: 'MODULE 05',
        tag: 'Instant Reports',
        icon: BarChart3,
        title: 'Analytics & Scorecards',
        desc: 'Immediate post-submission scorecards, step-by-step explanations, topic-level accuracy metrics, and live batch & college leaderboards.',
        meta: 'Topic-Wise Breakdown',
    },
    {
        code: 'MODULE 06',
        tag: 'Direct Apply',
        icon: Briefcase,
        title: 'Campus Placement Cell',
        desc: 'Eligible company openings shared by partner college placement officers with transparent criteria and streamlined student applications.',
        meta: 'Verified Skill Profiles',
    },
];

const SHOWCASE_TABS = [
    {
        id: 'exams',
        label: 'Exam Engine',
        icon: ClipboardList,
        eyebrow: 'Scheduled Batch Assessments',
        title: 'Strict fullscreen exams with MCQ and Coding sections.',
        desc: 'Trainers publish timed exams straight to your college batch. Attempts run inside a locked fullscreen session with continuous auto-save, violation logging, and instant post-exam review.',
        bullets: [
            'Separate MCQ and Coding sections inside one unified exam window',
            'Mandatory fullscreen enforcement with live focus & tab tracking',
            'Automatic answer sync if campus Wi-Fi drops mid-assessment',
        ],
    },
    {
        id: 'coding',
        label: 'Coding Compiler',
        icon: Code2,
        eyebrow: 'Multi-Language Execution Sandbox',
        title: 'Write, compile, and verify code directly in the portal.',
        desc: 'Solve real placement and DSA problems in Python 3, JavaScript, Java, C++, or C. Test against public examples immediately and submit for server-side private test grading.',
        bullets: [
            'Instant execution against public sample inputs and outputs',
            'Automated hidden test-case evaluation with mark breakdown',
            'Clean split view for constraints, examples, and editorial solutions',
        ],
    },
    {
        id: 'practice',
        label: 'Practice Series',
        icon: BookOpen,
        eyebrow: 'Self-Paced Skill Building',
        title: '50-question practice exams and chapter-wise drills.',
        desc: 'Build speed and accuracy between classes across Aptitude, Logical Reasoning, Soft Skills, and Demo sets — with configurable timers, pause/resume, and full answer reviews.',
        bullets: [
            '58 structured sets with 50 curated questions in every paper',
            'Dedicated chapter-wise practice alongside full-length mock tests',
            'Detailed answer keys immediately available after completion',
        ],
    },
    {
        id: 'placements',
        label: 'Attendance & Drives',
        icon: Briefcase,
        eyebrow: 'Campus Career Readiness',
        title: 'Live session attendance and eligible hiring drives.',
        desc: 'Track course-wise attendance percentage, monitor your batch leaderboard standing, and apply directly to campus placement opportunities posted for your cohort.',
        bullets: [
            'Session-by-session attendance synced from your classroom trainer',
            'Verified average score and batch rank updated after every test',
            'Direct applications for eligible campus hiring drives',
        ],
    },
];

const SCALE_METRICS = [
    { value: '2.7 Lakh+', label: 'Engineering students trained across India' },
    { value: '80+', label: 'Partner colleges & autonomous institutions' },
    { value: '15,000+', label: 'Students placed across hiring partners' },
    { value: '4.8 / 5', label: 'Verified Google rating from student cohorts' },
];

const STEPS = [
    {
        num: '01',
        title: 'College Batch Provisioning',
        desc: 'Your department or training coordinator maps your USN to your semester batch, courses, and assessment calendar automatically.',
    },
    {
        num: '02',
        title: 'Daily Labs & Proctored Exams',
        desc: 'Sign in on the Student Portal to access classroom notes, complete 50-question practice sets, and take scheduled MCQ & coding assessments.',
    },
    {
        num: '03',
        title: 'Verified Standing & Placements',
        desc: 'Review score analytics, maintain 75%+ session attendance, climb your batch leaderboard, and apply directly to eligible hiring drives.',
    },
];

const TRACKS = [
    {
        num: '01',
        group: 'AI, Machine Learning & Data Science',
        tag: 'CSE · AI & ML · DS',
        items: [
            'Machine Learning & Deep Learning',
            'Generative AI & Prompt Engineering',
            'Natural Language Processing (NLP)',
            'Data Analytics with Python & SQL',
        ],
    },
    {
        num: '02',
        group: 'Full-Stack & Software Engineering',
        tag: 'CSE · ISE · MCA',
        items: [
            'Java, Python & C++ Core Programming',
            'Data Structures & Algorithms (DSA)',
            'React, Node.js & REST APIs',
            'Relational & NoSQL Databases',
        ],
    },
    {
        num: '03',
        group: 'Cyber Security & Network Defense',
        tag: 'Cyber Security · IT',
        items: [
            'Ethical Hacking & Penetration Testing',
            'Network Defense & SOC Fundamentals',
            'Web Application Security (OWASP)',
            'Cryptography & Identity Security',
        ],
    },
    {
        num: '04',
        group: 'Cloud Computing & DevOps',
        tag: 'Cloud · Infrastructure',
        items: [
            'AWS & Azure Core Architecture',
            'Linux Administration & Shell Scripting',
            'Docker Containers & CI/CD Pipelines',
            'Cloud Security & Observability',
        ],
    },
    {
        num: '05',
        group: 'VLSI, Embedded Systems & IoT',
        tag: 'ECE · EEE · Mechatronics',
        items: [
            'Embedded C & Microcontrollers',
            'Digital Design & Verilog HDL',
            'IoT Sensors, Protocols & Edge Data',
            'PCB Design & Hardware Labs',
        ],
    },
    {
        num: '06',
        group: 'Aptitude, LSRW & Placement Prep',
        tag: 'All Branches',
        items: [
            'Quantitative Aptitude & Data Interpretation',
            'Logical & Analytical Reasoning',
            'Verbal Ability & LSRW Communication',
            'Company Mock Drives, GD & Interviews',
        ],
    },
];

const TESTIMONIALS = [
    {
        name: 'Karthik Rao',
        college: 'MIT Mysore',
        role: 'B.E. Computer Science',
        body: 'The weekly assessments on the portal showed me exactly which topics needed work. By the time placement drives arrived, the actual aptitude and coding rounds felt familiar.',
    },
    {
        name: 'Priya Anand',
        college: 'Parul University',
        role: 'B.Tech Information Technology',
        body: 'Having explanations immediately after every test made revision fast and structured. Our trainer reviewed the batch analytics in the next class and cleared every doubt.',
    },
    {
        name: 'Sanjay Gowda',
        college: 'TCE Gadag',
        role: 'B.E. Electronics & Comm.',
        body: 'My hostel Wi-Fi dropped in the middle of a mock drive and I resumed from the exact same question with all my answers intact. That reliability saved my entire attempt.',
    },
];

const FAQS = [
    {
        q: 'What is my password for the first login?',
        a: 'Your default password is your college code in lowercase followed by @3!. For example, if your college code is MITM, your default password is mitm@3!. You can update it anytime from your dashboard.',
    },
    {
        q: 'Where do I sign in to access my batch dashboard and exams?',
        a: 'Click the "Student Login" button in the top navigation bar or hero section to open the dedicated Student Sign In page (/login), then log in with your college USN or registered mobile number.',
    },
    {
        q: 'Why can I not see an assessment my trainer announced?',
        a: 'Assessments appear automatically once published for your mapped batch. If a scheduled exam is not visible at the start time, verify with your trainer that your USN is mapped to that batch.',
    },
    {
        q: 'What happens if my internet disconnects during an assessment?',
        a: 'Your MCQ answers and code drafts are continuously saved. Log back in with the same account within the active exam window to resume from where you left off.',
    },
    {
        q: 'Can I take proctored exams from a mobile phone?',
        a: 'You can check schedules, attendance, and study material on mobile, but proctored assessments and coding labs require a laptop or desktop browser in fullscreen mode.',
    },
];

/* ───────────────────────── Reusable Helpers ───────────────────────── */

const CollegeLogoImg = ({ logo, fallbackLogo, name }) => {
    const [src, setSrc] = useState(logo);
    return (
        <div className="w-9 h-9 rounded-lg bg-white border border-slate-200/90 p-1 flex items-center justify-center shrink-0 overflow-hidden">
            <img
                src={src}
                alt={`${name} logo`}
                onError={() => {
                    if (fallbackLogo && src !== fallbackLogo) setSrc(fallbackLogo);
                }}
                className="w-full h-full object-contain"
                loading="lazy"
            />
        </div>
    );
};

const CampusPhoto = ({ name, alt, className = '' }) => {
    const [src, setSrc] = useState(`/assets/campus/hd/${name}.jpg`);
    const tried = useRef(0);
    const onError = () => {
        tried.current += 1;
        if (tried.current === 1) setSrc(`/assets/campus/hd/${name}.png`);
        else if (tried.current === 2) setSrc(`/assets/campus/${name}.jpg`);
    };
    return (
        <img
            src={src}
            alt={alt}
            onError={onError}
            loading="lazy"
            decoding="async"
            className={`w-full h-full object-cover ${className}`}
        />
    );
};

const FaqItem = ({ q, a }) => {
    const [open, setOpen] = useState(false);
    return (
        <div className="border-b border-slate-200">
            <button
                type="button"
                onClick={() => setOpen(!open)}
                className="w-full flex items-center justify-between gap-6 py-5 text-left cursor-pointer group"
            >
                <span className="text-[15.5px] font-medium text-slate-900 group-hover:text-[#004AAD] transition-colors">
                    {q}
                </span>
                <ChevronDown
                    size={18}
                    className={`shrink-0 text-slate-400 transition-transform duration-200 ${
                        open ? 'rotate-180 text-[#004AAD]' : ''
                    }`}
                />
            </button>
            {open && (
                <p className="pb-5 pr-8 text-[14.5px] text-slate-600 leading-relaxed">{a}</p>
            )}
        </div>
    );
};

/* ───────────────────────── Interactive Tabbed ERP Screens ───────────────────────── */

const ShowcasePreview = ({ activeTab }) => {
    if (activeTab === 'coding') {
        return (
            <div className="rounded-2xl overflow-hidden border border-slate-800 bg-[#0B1220] text-slate-100 shadow-lg">
                <div className="flex items-center justify-between px-5 h-11 bg-[#111B2E] border-b border-slate-800 text-xs">
                    <div className="flex items-center gap-2 text-slate-300 font-medium">
                        <Terminal size={14} className="text-sky-400" />
                        <span>Section B · Coding Problem 1 of 2</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded bg-slate-800 text-sky-300 font-mono text-[11px]">
                            Python 3
                        </span>
                        <span className="px-2.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono text-[11px]">
                            28:14 left
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12">
                    <div className="md:col-span-5 p-5 border-b md:border-b-0 md:border-r border-slate-800 space-y-3 text-xs">
                        <span className="inline-block px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 font-medium">
                            Arrays · Medium · 25 Marks
                        </span>
                        <h4 className="text-sm font-semibold text-white">
                            Subarray Sum Equals Target
                        </h4>
                        <p className="text-slate-400 leading-relaxed">
                            Given an integer array <code className="text-slate-200">nums</code> and target{' '}
                            <code className="text-slate-200">k</code>, return the count of contiguous subarrays summing to{' '}
                            <code className="text-slate-200">k</code>.
                        </p>
                        <div className="rounded-lg bg-[#111B2E] border border-slate-800 p-3 font-mono text-[11px] space-y-1 text-slate-300">
                            <div>
                                <span className="text-slate-500">Input: </span>nums = [1, 2, 3], k = 3
                            </div>
                            <div>
                                <span className="text-slate-500">Output: </span>2
                            </div>
                        </div>
                    </div>

                    <div className="md:col-span-7 flex flex-col justify-between">
                        <pre className="p-5 font-mono text-[12px] leading-6 text-slate-200 overflow-x-auto">
{`def count_subarrays(nums, k):
    prefix = {0: 1}
    curr = count = 0
    for n in nums:
        curr += n
        count += prefix.get(curr - k, 0)
        prefix[curr] = prefix.get(curr, 0) + 1
    return count`}
                        </pre>

                        <div className="px-5 py-3.5 bg-[#0F172A] border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3 text-xs">
                                <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                                    <CheckCircle2 size={14} /> Public Tests: 2/2 Passed
                                </span>
                                <span className="text-slate-500">·</span>
                                <span className="text-slate-400 font-mono">42 ms</span>
                            </div>
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#004AAD] text-white text-xs font-semibold">
                                <Play size={12} /> Run &amp; Save
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (activeTab === 'practice') {
        return (
            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                <div className="px-5 h-11 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">Practice Exams · Category Arena</span>
                    <span className="font-mono text-slate-500">58 Sets · 2,900 Questions</span>
                </div>
                <div className="p-5 sm:p-6 space-y-5">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {[
                            { name: 'Aptitude', count: '15 Sets', active: true },
                            { name: 'Logical', count: '15 Sets', active: false },
                            { name: 'Soft Skills', count: '14 Sets', active: false },
                            { name: 'Demo', count: '14 Sets', active: false },
                        ].map((cat) => (
                            <div
                                key={cat.name}
                                className={`rounded-xl px-3.5 py-2.5 border ${
                                    cat.active
                                        ? 'bg-[#004AAD] border-[#004AAD] text-white'
                                        : 'bg-[#F8FAFC] border-slate-200 text-slate-700'
                                }`}
                            >
                                <p className="text-xs font-semibold">{cat.name}</p>
                                <p className={`text-[11px] mt-0.5 ${cat.active ? 'text-sky-100' : 'text-slate-500'}`}>
                                    {cat.count}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                        {[
                            { title: 'Practice Exam 1 · Quantitative Aptitude', meta: '50 Questions · 60 min', status: 'Completed · 88%' },
                            { title: 'Chapter 3 · Time, Speed & Distance', meta: '50 Questions · 45 min', status: 'Paused · Q24' },
                            { title: 'Chapter 4 · Percentages & Profit-Loss', meta: '50 Questions · 45 min', status: 'Start Drill' },
                        ].map((item) => (
                            <div key={item.title} className="px-4 py-3.5 bg-white flex items-center justify-between gap-4">
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold text-slate-900 truncate">{item.title}</p>
                                    <p className="text-xs text-slate-500 mt-0.5">{item.meta}</p>
                                </div>
                                <span className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#004AAD]/[0.08] text-[#004AAD]">
                                    {item.status}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    if (activeTab === 'placements') {
        return (
            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                <div className="px-5 h-11 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">Attendance &amp; Placement Cell</span>
                    <span className="text-emerald-700 font-semibold">Placement Eligible</span>
                </div>
                <div className="p-5 sm:p-6 space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="rounded-xl border border-slate-200 p-4 bg-[#F8FAFC]">
                            <div className="flex items-center justify-between text-xs">
                                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                                    <CalendarCheck size={14} className="text-[#004AAD]" />
                                    Overall Attendance
                                </span>
                                <span className="font-mono font-semibold text-emerald-700">92.4%</span>
                            </div>
                            <div className="mt-3 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                                <div className="h-full w-[92%] rounded-full bg-[#004AAD]" />
                            </div>
                            <p className="mt-2.5 text-[11.5px] text-slate-500">
                                49 of 53 sessions attended · Above 75% criterion
                            </p>
                        </div>

                        <div className="rounded-xl border border-slate-200 p-4 bg-[#F8FAFC]">
                            <div className="flex items-center justify-between text-xs">
                                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                                    <Award size={14} className="text-[#004AAD]" />
                                    Batch Standing
                                </span>
                                <span className="font-mono font-semibold text-[#004AAD]">Rank #5</span>
                            </div>
                            <p className="mt-2 text-2xl font-semibold text-slate-950 font-mono">84.6%</p>
                            <p className="mt-1 text-[11.5px] text-slate-500">
                                Average across 16 completed assessments
                            </p>
                        </div>
                    </div>

                    <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
                        {[
                            { role: 'Associate Software Engineer', company: 'Campus Hiring Drive · Batch 2026', pkg: '6.5 LPA', tag: 'Eligible' },
                            { role: 'Data Analyst Intern', company: 'Analytics Partner Cohort', pkg: '25k / mo', tag: 'Applied' },
                        ].map((job) => (
                            <div key={job.role} className="px-4 py-3.5 bg-white flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-sm font-semibold text-slate-900">{job.role}</p>
                                    <p className="text-xs text-slate-500 mt-0.5">{job.company}</p>
                                </div>
                                <div className="flex items-center gap-2.5 shrink-0">
                                    <span className="text-xs font-mono font-semibold text-slate-700">{job.pkg}</span>
                                    <span
                                        className={`text-xs font-semibold px-2.5 py-1 rounded-md ${
                                            job.tag === 'Eligible'
                                                ? 'bg-[#004AAD] text-white'
                                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        }`}
                                    >
                                        {job.tag}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
            <div className="px-5 h-11 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between text-xs">
                <span className="font-mono text-slate-600">erp.ethnotech.in/exams/live</span>
                <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                    <ShieldCheck size={14} /> Fullscreen Proctored
                </span>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
                <div className="rounded-xl border border-[#004AAD]/25 bg-[#F4F8FD] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                            <span className="px-2.5 py-0.5 rounded bg-[#004AAD] text-white">Section A: 30 MCQs</span>
                            <span className="px-2.5 py-0.5 rounded bg-[#0B192C] text-white">Section B: 2 Coding</span>
                        </div>
                        <h4 className="text-base font-semibold text-slate-950">
                            Java, Data Structures &amp; Problem Solving — Unit Test 3
                        </h4>
                        <p className="text-xs text-slate-600 flex items-center gap-3">
                            <span className="inline-flex items-center gap-1">
                                <Clock size={13} className="text-[#004AAD]" /> 60 Minutes
                            </span>
                            <span>·</span>
                            <span>Fullscreen &amp; Tab-Switch Enforced</span>
                        </p>
                    </div>
                    <Link
                        to="/login"
                        className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#004AAD] hover:bg-[#003882] text-white text-xs font-semibold transition-colors"
                    >
                        Launch Exam <ArrowRight size={14} />
                    </Link>
                </div>

                <div className="rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
                    {[
                        { name: 'Aptitude & Reasoning — Weekly Mock 4', meta: '50 Questions · Solution Unlocked', score: '88%' },
                        { name: 'SQL Queries & Database Normalization', meta: '30 MCQs + 1 Lab · Reviewed', score: '92%' },
                        { name: 'Verbal Ability & LSRW Diagnostic', meta: '40 Questions · Reviewed', score: '82%' },
                    ].map((row) => (
                        <div key={row.name} className="px-4 py-3.5 flex items-center justify-between gap-4 text-xs bg-white">
                            <div className="min-w-0">
                                <p className="font-semibold text-slate-800 truncate">{row.name}</p>
                                <p className="text-slate-500 mt-0.5">{row.meta}</p>
                            </div>
                            <span className="font-mono text-sm font-semibold text-[#004AAD] shrink-0">
                                {row.score}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

/* ───────────────────────── Landing Page ───────────────────────── */

const StudentEntry = () => {
    const [collegeList, setCollegeList] = useState(COLLEGES);
    const [activeTab, setActiveTab] = useState('exams');

    useEffect(() => {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
        axios
            .get(`${apiUrl}/student/colleges`)
            .then((res) => {
                const dbColleges = res.data?.data || [];
                if (!dbColleges.length) return;
                setCollegeList((prev) => {
                    const updated = prev.map((item) => {
                        const match = dbColleges.find(
                            (d) =>
                                d.logoUrl &&
                                (d.code?.toLowerCase() === item.code?.toLowerCase() ||
                                    d.name?.toLowerCase().includes(item.name.toLowerCase()))
                        );
                        return match ? { ...item, logo: match.logoUrl } : item;
                    });
                    const extras = dbColleges
                        .filter(
                            (d) =>
                                d.logoUrl &&
                                !prev.some(
                                    (item) =>
                                        d.code?.toLowerCase() === item.code?.toLowerCase() ||
                                        d.name?.toLowerCase().includes(item.name.toLowerCase())
                                )
                        )
                        .map((d) => ({
                            id: d._id,
                            code: d.code,
                            name: d.name,
                            sub: d.address || 'Partner Institution',
                            logo: d.logoUrl,
                            fallbackLogo: d.logoUrl,
                        }));
                    return [...extras, ...updated];
                });
            })
            .catch(() => {});
    }, []);

    const activeShowcase = SHOWCASE_TABS.find((t) => t.id === activeTab) || SHOWCASE_TABS[0];

    return (
        <PublicLayout>
            <HeadingSvgStyles />
            <div className="bg-white text-slate-900 overflow-x-hidden">
                {/* ═════════════ 1. ENTERPRISE CAMPUS ERP HERO ═════════════ */}
                <section className="relative pt-[104px] pb-16 sm:pt-[116px] sm:pb-20 lg:pt-[124px] lg:pb-24 bg-gradient-to-b from-[#F4F8FD] via-[#FAFBFD] to-white border-b border-slate-200/80">
                    {/* Subtle Architectural ERP Grid Backdrop */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:28px_28px] opacity-35 [mask-image:linear-gradient(to_bottom,black_55%,transparent_100%)]"
                    />

                    <div className="relative w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 xl:px-20">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 xl:gap-16 items-center">
                            {/* Left 6 Cols: ERP Value Prop & Primary Student Login CTA */}
                            <div className="lg:col-span-6 space-y-7">
                                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200/90 shadow-2xs text-xs font-semibold text-[#004AAD]">
                                    <Layers size={14} />
                                    <span>Ethnotech Campus ERP · Skill India &amp; NSDC Partner</span>
                                </div>

                                <h1 className="text-4xl sm:text-5xl xl:text-[54px] font-semibold tracking-[-0.03em] leading-[1.08] text-slate-950">
                                    The unified campus ERP for training, proctored exams, and placements.
                                </h1>

                                <p className="text-base sm:text-[17px] text-slate-600 leading-relaxed max-w-xl">
                                    Built for engineering colleges across India. Sign in with your USN to attempt scheduled MCQ and coding exams, drill 50-question practice papers, track live attendance, and apply to campus hiring drives.
                                </p>

                                <div className="flex flex-wrap items-center gap-4 pt-1">
                                    <Link
                                        to="/login"
                                        className="inline-flex items-center justify-center gap-2.5 h-12 px-7 rounded-xl bg-[#004AAD] hover:bg-[#003882] text-white text-[15px] font-semibold shadow-[0_10px_24px_-8px_rgba(0,74,173,0.5)] transition-colors"
                                    >
                                        Student Portal Login
                                        <ArrowRight size={16} />
                                    </Link>
                                    <a
                                        href="#modules"
                                        className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-white border border-slate-300 hover:border-slate-400 hover:bg-slate-50 text-slate-800 text-[15px] font-medium transition-colors"
                                    >
                                        Explore ERP Modules
                                    </a>
                                </div>

                                {/* Institutional Accreditation & Key Trust Strip */}
                                <div className="pt-6 border-t border-slate-200/90 flex flex-wrap items-center gap-6">
                                    <div className="flex items-center gap-3">
                                        <div className="h-10 px-2.5 rounded-lg bg-white border border-slate-200/90 flex items-center justify-center">
                                            <img
                                                src="/assets/Skill-India-1.png"
                                                alt="Skill India"
                                                className="h-7 w-auto object-contain"
                                            />
                                        </div>
                                        <div className="h-10 px-2.5 rounded-lg bg-white border border-slate-200/90 flex items-center justify-center">
                                            <img
                                                src="/assets/NSDC.png"
                                                alt="NSDC National Skill Development Corporation"
                                                className="h-7 w-auto object-contain"
                                            />
                                        </div>
                                    </div>
                                    <div className="h-8 w-px bg-slate-200 hidden sm:block" />
                                    <div className="text-xs text-slate-600 leading-snug">
                                        <p className="font-semibold text-slate-900">2.7 Lakh+ Students · 80+ Colleges</p>
                                        <p className="text-slate-500 mt-0.5">15,000+ campus placements delivered</p>
                                    </div>
                                </div>
                            </div>

                            {/* Right 6 Cols: Interactive OS-Style ERP Workspace Window */}
                            <div className="lg:col-span-6">
                                <HeroErpWindow />
                            </div>
                        </div>
                    </div>
                </section>

                {/* ═════════════ 2. PARTNER UNIVERSITIES TRUST BAR ═════════════ */}
                <section className="bg-white border-b border-slate-200/80">
                    <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 xl:px-20 py-7 flex flex-col md:flex-row md:items-center gap-4 md:gap-10">
                        <div className="shrink-0">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                                Partner Institutions
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">Deployed across 80+ campuses</p>
                        </div>
                        <div className="relative flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]">
                            <div className="flex w-max [--gap:1rem] [--duration:42s] gap-[var(--gap)] hover:[animation-play-state:paused]">
                                {[0, 1].map((k) => (
                                    <div
                                        key={k}
                                        className="flex shrink-0 gap-[var(--gap)] animate-marquee"
                                        aria-hidden={k === 1}
                                    >
                                        {collegeList.map((c, i) => (
                                            <div
                                                key={`${k}-${c.id}-${i}`}
                                                className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200/90 whitespace-nowrap"
                                            >
                                                <CollegeLogoImg
                                                    logo={c.logo}
                                                    fallbackLogo={c.fallbackLogo}
                                                    name={c.name}
                                                />
                                                <div className="leading-tight">
                                                    <span className="block text-xs font-semibold text-slate-800">
                                                        {c.name}
                                                    </span>
                                                    <span className="block text-[11px] text-slate-500">
                                                        {c.sub}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* ═════════════ 3. CORE ERP MODULES GRID ═════════════ */}
                <section id="modules" className="scroll-mt-20 py-16 sm:py-20 lg:py-24 bg-[#F8FAFC] border-b border-slate-200/80">
                    <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 xl:px-20">
                        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-12">
                            <div className="max-w-2xl space-y-2.5">
                                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#004AAD]">
                                    Core ERP Architecture
                                </p>
                                <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-950">
                                    Six integrated modules powering every semester.
                                </h2>
                                <p className="text-[15.5px] text-slate-600 leading-relaxed">
                                    From scheduled batch exams and coding sandboxes to attendance logs and placement applications — everything operates inside one connected platform.
                                </p>
                            </div>
                            <Link
                                to="/features"
                                className="self-start lg:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-[#004AAD] text-sm font-semibold text-slate-800 hover:text-[#004AAD] transition-colors shrink-0"
                            >
                                Explore all features <ArrowRight size={15} />
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
                            {ERP_MODULES.map((mod) => (
                                <div
                                    key={mod.code}
                                    className="bg-white rounded-2xl border border-slate-200/90 hover:border-[#004AAD]/40 hover:shadow-[0_14px_34px_-18px_rgba(11,25,44,0.16)] p-7 flex flex-col justify-between transition-all duration-200"
                                >
                                    <div>
                                        <div className="flex items-center justify-between gap-3 mb-6">
                                            <div className="w-11 h-11 rounded-xl bg-[#004AAD]/[0.08] text-[#004AAD] flex items-center justify-center shrink-0">
                                                <mod.icon size={20} />
                                            </div>
                                            <span className="text-[11px] font-mono font-semibold text-slate-400">
                                                {mod.code}
                                            </span>
                                        </div>

                                        <h3 className="text-lg font-semibold text-slate-950 tracking-tight">
                                            {mod.title}
                                        </h3>
                                        <p className="mt-2.5 text-[14.5px] text-slate-600 leading-relaxed">
                                            {mod.desc}
                                        </p>
                                    </div>

                                    <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
                                        <span className="font-medium text-slate-500">{mod.meta}</span>
                                        <span className="px-2.5 py-0.5 rounded-md bg-[#F4F8FD] text-[#004AAD] font-semibold">
                                            {mod.tag}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ═════════════ 4. INTERACTIVE ERP WORKSPACE EXPLORER ═════════════ */}
                <section id="workspace" className="scroll-mt-20 py-16 sm:py-20 lg:py-24 bg-white">
                    <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 xl:px-20">
                        <div className="flex items-center gap-5 max-w-3xl pb-10">
                            <CoderAvatarSvg />
                            <div className="space-y-2">
                                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#004AAD]">
                                    Interactive Platform Tour
                                </p>
                                <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-950">
                                    Inspect how each student workspace runs in real time.
                                </h2>
                            </div>
                        </div>

                        {/* Elevated ERP Tabbed Container */}
                        <div className="rounded-3xl border border-slate-200/90 bg-white shadow-[0_24px_60px_-28px_rgba(11,25,44,0.14)] overflow-hidden">
                            {/* Tab Strip */}
                            <div className="px-6 sm:px-8 lg:px-10 py-4 bg-[#F8FAFC] border-b border-slate-200 flex flex-wrap items-center gap-2.5">
                                {SHOWCASE_TABS.map((tab) => {
                                    const isActive = tab.id === activeTab;
                                    return (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => setActiveTab(tab.id)}
                                            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                                                isActive
                                                    ? 'bg-[#004AAD] text-white shadow-xs'
                                                    : 'bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:text-slate-950'
                                            }`}
                                        >
                                            <tab.icon size={15} />
                                            {tab.label}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Padded Split Stage */}
                            <div className="p-6 sm:p-8 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                                <div className="lg:col-span-5 space-y-5">
                                    <p className="text-xs font-semibold uppercase tracking-wider text-[#004AAD]">
                                        {activeShowcase.eyebrow}
                                    </p>
                                    <h3 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-slate-950 leading-snug">
                                        {activeShowcase.title}
                                    </h3>
                                    <p className="text-[15px] text-slate-600 leading-relaxed">
                                        {activeShowcase.desc}
                                    </p>
                                    <ul className="space-y-3 pt-1 text-[14px] text-slate-700">
                                        {activeShowcase.bullets.map((b) => (
                                            <li key={b} className="flex items-start gap-2.5">
                                                <CheckCircle2
                                                    size={17}
                                                    className="text-[#004AAD] mt-0.5 shrink-0"
                                                />
                                                <span>{b}</span>
                                            </li>
                                        ))}
                                    </ul>
                                    <div className="pt-3">
                                        <Link
                                            to="/login"
                                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
                                        >
                                            Sign in to Student Portal <ArrowRight size={15} />
                                        </Link>
                                    </div>
                                </div>

                                <div className="lg:col-span-7">
                                    <ShowcasePreview activeTab={activeTab} />
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ═════════════ 5. INSTITUTIONAL SCALE & WORKFLOW (DEEP ERP NAVY) ═════════════ */}
                <section id="how-it-works" className="scroll-mt-20 py-16 sm:py-20 lg:py-24 bg-[#0B192C] text-white">
                    <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 xl:px-20 space-y-14">
                        {/* Institutional Metrics Row */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                            {SCALE_METRICS.map((m) => (
                                <div
                                    key={m.label}
                                    className="rounded-2xl bg-white/[0.04] border border-white/10 p-6 space-y-1.5"
                                >
                                    <p className="text-3xl font-semibold font-mono text-white">
                                        {m.value}
                                    </p>
                                    <p className="text-xs sm:text-[13px] text-slate-300 leading-relaxed">
                                        {m.label}
                                    </p>
                                </div>
                            ))}
                        </div>

                        {/* Workflow Header & 3-Step Flow */}
                        <div className="pt-4 border-t border-white/10">
                            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10 pt-8">
                                <div className="flex items-center gap-5 max-w-3xl">
                                    <GraduateAvatarSvg dark />
                                    <div className="space-y-2">
                                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sky-400">
                                            How It Works
                                        </p>
                                        <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
                                            From college enrollment to placement offers in three steps.
                                        </h2>
                                    </div>
                                </div>
                                <Link
                                    to="/how-it-works"
                                    className="self-start lg:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-white/15 bg-white/[0.05] hover:bg-white/[0.1] text-sm font-medium text-white transition-colors shrink-0"
                                >
                                    Read full student guide <ArrowRight size={15} />
                                </Link>
                            </div>

                            <ol className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {STEPS.map((s) => (
                                    <li
                                        key={s.num}
                                        className="rounded-2xl bg-white/[0.04] border border-white/10 p-7 space-y-3"
                                    >
                                        <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-md bg-sky-400/15 text-sky-300 text-xs font-mono font-semibold">
                                            STEP {s.num}
                                        </span>
                                        <h3 className="text-lg font-semibold text-white tracking-tight pt-1">
                                            {s.title}
                                        </h3>
                                        <p className="text-[14.5px] text-slate-300 leading-relaxed">
                                            {s.desc}
                                        </p>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </div>
                </section>

                {/* ═════════════ 6. CURRICULUM & TRAINING TRACKS ═════════════ */}
                <section id="tracks" className="scroll-mt-20 py-16 sm:py-20 lg:py-24 bg-white">
                    <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 xl:px-20">
                        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-12">
                            <div className="max-w-2xl space-y-2.5">
                                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#004AAD]">
                                    Curriculum Directory
                                </p>
                                <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-950">
                                    Structured engineering tracks mapped to your department.
                                </h2>
                            </div>
                            <Link
                                to="/tracks"
                                className="self-start lg:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 hover:border-[#004AAD] text-sm font-semibold text-slate-800 hover:text-[#004AAD] transition-colors shrink-0"
                            >
                                Browse all 9 tracks <ArrowRight size={15} />
                            </Link>
                        </div>

                        <div className="rounded-2xl border border-slate-200 overflow-hidden grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 bg-slate-200 gap-px">
                            {TRACKS.map((t) => (
                                <div
                                    key={t.group}
                                    className="p-7 sm:p-8 bg-white hover:bg-[#F8FAFC] transition-colors flex flex-col justify-between"
                                >
                                    <div>
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="text-xs font-mono font-semibold text-slate-400">
                                                {t.num}
                                            </span>
                                            <span className="text-[11px] font-semibold text-[#004AAD] bg-[#004AAD]/[0.07] px-2.5 py-0.5 rounded-md">
                                                {t.tag}
                                            </span>
                                        </div>
                                        <h3 className="mt-4 text-lg font-semibold text-slate-950 tracking-tight">
                                            {t.group}
                                        </h3>
                                        <ul className="mt-4 space-y-2.5">
                                            {t.items.map((item) => (
                                                <li
                                                    key={item}
                                                    className="flex items-start gap-2.5 text-sm text-slate-600"
                                                >
                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#004AAD] mt-2 shrink-0" />
                                                    <span>{item}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ═════════════ 7. LIFE AT ETHNOTECH CAMPUS GALLERY ═════════════ */}
                <section id="campus" className="scroll-mt-20 py-16 sm:py-20 lg:py-24 bg-[#F8FAFC] border-y border-slate-200/80">
                    <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 xl:px-20">
                        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10">
                            <div className="max-w-2xl space-y-2.5">
                                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#004AAD]">
                                    Life at Ethnotech Academy
                                </p>
                                <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-950">
                                    Inside our partner college classrooms and technical labs.
                                </h2>
                            </div>
                            <Link
                                to="/campus-life"
                                className="self-start lg:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-slate-400 text-sm font-semibold text-slate-800 transition-colors shrink-0"
                            >
                                Explore Campus Life <ArrowRight size={15} />
                            </Link>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 md:grid-rows-2 gap-4 sm:gap-5 md:h-[520px]">
                            {[
                                {
                                    name: 'classroom',
                                    alt: 'Trainer teaching programming in a classroom',
                                    cls: 'col-span-2 md:row-span-2',
                                    cap: 'Live classroom coding sessions',
                                },
                                { name: 'team', alt: 'Students collaborating on laptops', cap: 'Peer learning pods' },
                                { name: 'lab', alt: 'Students in the innovation lab', cap: 'Hands-on technical labs' },
                                { name: 'outdoor', alt: 'Students discussing outdoors on campus', cap: 'Campus community' },
                                { name: 'office', alt: 'Ethnotech Academy studio', cap: 'Career mentorship' },
                            ].map((p) => (
                                <figure
                                    key={p.name}
                                    className={`group relative rounded-2xl overflow-hidden border border-slate-200/80 bg-slate-200 ${p.cls || ''}`}
                                >
                                    <CampusPhoto
                                        name={p.name}
                                        alt={p.alt}
                                        className="transition-transform duration-500 group-hover:scale-[1.03]"
                                    />
                                    <figcaption className="absolute bottom-0 inset-x-0 px-4 py-3.5 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent text-xs sm:text-sm font-medium text-white">
                                        {p.cap}
                                    </figcaption>
                                </figure>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ═════════════ 8. STUDENT REVIEWS & FAQ ═════════════ */}
                <section className="py-16 sm:py-20 lg:py-24 bg-white">
                    <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 xl:px-20 space-y-20">
                        {/* Testimonials */}
                        <div>
                            <div className="max-w-2xl pb-10 space-y-2.5">
                                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#004AAD]">
                                    Student Feedback
                                </p>
                                <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-950">
                                    Trusted by learners across partner universities.
                                </h2>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-7">
                                {TESTIMONIALS.map((t) => (
                                    <figure
                                        key={t.name}
                                        className="flex flex-col justify-between bg-[#F8FAFC] rounded-2xl p-7 border border-slate-200/90"
                                    >
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-1 text-amber-500">
                                                {[0, 1, 2, 3, 4].map((star) => (
                                                    <Star key={star} size={14} className="fill-amber-400 text-amber-400" />
                                                ))}
                                            </div>
                                            <blockquote className="text-[15px] text-slate-700 leading-relaxed">
                                                &ldquo;{t.body}&rdquo;
                                            </blockquote>
                                        </div>
                                        <figcaption className="mt-7 pt-5 border-t border-slate-200 flex items-center gap-3.5">
                                            <span className="w-10 h-10 rounded-full bg-[#004AAD] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                                                {t.name
                                                    .split(' ')
                                                    .map((n) => n[0])
                                                    .join('')}
                                            </span>
                                            <div>
                                                <p className="text-sm font-semibold text-slate-950">{t.name}</p>
                                                <p className="text-xs text-slate-500">
                                                    {t.role} · {t.college}
                                                </p>
                                            </div>
                                        </figcaption>
                                    </figure>
                                ))}
                            </div>
                        </div>

                        {/* FAQ Section */}
                        <div id="faq" className="scroll-mt-20 pt-16 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
                            <div className="lg:col-span-4 space-y-4">
                                <SupportAvatarSvg />
                                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#004AAD]">
                                    Help &amp; Support
                                </p>
                                <h2 className="text-3xl font-semibold tracking-tight text-slate-950">
                                    Frequently asked questions
                                </h2>
                                <p className="text-[15px] text-slate-600 leading-relaxed">
                                    Quick answers on first-time passwords, exam availability, and resuming interrupted sessions.
                                </p>
                                <div className="pt-2">
                                    <Link
                                        to="/faq"
                                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#004AAD] hover:underline"
                                    >
                                        View all FAQs <ArrowRight size={15} />
                                    </Link>
                                </div>
                            </div>

                            <div className="lg:col-span-8 border-t border-slate-200">
                                {FAQS.map((f) => (
                                    <FaqItem key={f.q} {...f} />
                                ))}
                            </div>
                        </div>

                        {/* Closing Student Login Banner */}
                        <div className="rounded-3xl bg-[#004AAD] text-white p-8 sm:p-12 lg:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                            <div className="max-w-2xl space-y-2.5">
                                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-200">
                                    Student Learning Portal
                                </p>
                                <h2 className="text-2xl sm:text-3xl lg:text-[36px] font-semibold tracking-tight leading-tight">
                                    Ready to enter your scheduled exam or practice arena?
                                </h2>
                                <p className="text-[15px] text-sky-100/90 leading-relaxed">
                                    Sign in with your college USN or registered mobile number on the dedicated Student Login page.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-3.5 shrink-0">
                                <Link
                                    to="/login"
                                    className="inline-flex items-center justify-center gap-2 h-12 px-7 rounded-xl bg-white hover:bg-slate-100 text-[#004AAD] text-[15px] font-semibold transition-colors"
                                >
                                    Go to Student Login <ArrowRight size={16} />
                                </Link>
                                <Link
                                    to="/team"
                                    className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl border border-white/25 bg-white/10 hover:bg-white/15 text-white text-[15px] font-medium transition-colors"
                                >
                                    <Users size={16} /> LMS Team
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </PublicLayout>
    );
};

export default StudentEntry;
