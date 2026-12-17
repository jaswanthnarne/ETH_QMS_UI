/**
 * MENTRA — ₹0 Instant LMS Awareness & Curriculum Intelligence Engine
 * Combines live MongoDB user context (attendance, exams, placements, todos, batch, profile)
 * with instant local indexing over:
 *   - 66 AlgoPlay DSA Visualizers (complexities, pseudocode, 5-language code)
 *   - 8 ByteBase Language Tracks × 10 Chapters (80 chapters / 800 sub-topics)
 *   - Code2Career Company Coding Questions & Hints
 *   - Platform Navigation & Live Progress Telemetry
 */

import {
    ALL_ALGOPLAY_TOPICS,
    BIG_O_REFERENCE_TABLE,
    SORTING_COMPARISON_TABLE
} from '../data/algoPlayCatalogData';
import { ALL_LANGUAGE_TRACKS } from '../data/languageCurriculumData';
import { ALL_COMPANY_QUESTIONS, COMPANIES_CATALOG } from '../data/companyQuestions';

const normalize = (str = '') =>
    String(str)
        .toLowerCase()
        .replace(/[^a-z0-9+#.\s-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

const STOP_WORDS = new Set([
    'what', 'is', 'the', 'a', 'an', 'of', 'for', 'in', 'to', 'how', 'do', 'i', 'my',
    'me', 'tell', 'about', 'can', 'you', 'please', 'explain', 'give', 'show', 'with',
    'on', 'at', 'are', 'and', 'or', 'from', 'by', 'it', 'this', 'that', 'help', 'want',
    'need', 'get', 'see', 'check', 'view', 'find', 'does', 'work', 'works', 'code', 'example'
]);

const tokenize = (str = '') =>
    normalize(str)
        .split(' ')
        .filter((w) => w.length > 1 && !STOP_WORDS.has(w));

/* ─────────────── Helper: Read Local Student Progress (Code2Career, AlgoPlay, ByteBase) ─────────────── */
export const getLocalLearningSnapshot = (studentOrUser) => {
    const usn = studentOrUser?.usn || 'guest';
    const actorId = studentOrUser?._id || studentOrUser?.usn || 'guest';

    // 1. Code2Career solved
    let solvedCount = 0;
    try {
        const raw = localStorage.getItem(`eth_company_arena_solved_${usn}`);
        const arr = raw ? JSON.parse(raw) : [];
        solvedCount = Array.isArray(arr) ? arr.length : 0;
    } catch {
        solvedCount = 0;
    }

    // 2. AlgoPlay visited & completed
    let algoVisited = 0;
    let algoCompleted = 0;
    let recentAlgos = [];
    try {
        const raw = localStorage.getItem('algoplay_progress_v1');
        const map = raw ? JSON.parse(raw) : {};
        Object.values(map).forEach((entry) => {
            if (entry?.status === 'completed') {
                algoCompleted++;
                algoVisited++;
            } else if (entry?.status === 'in-progress') {
                algoVisited++;
            }
        });
        const rec = localStorage.getItem('algoplay_recent_visited_v1');
        recentAlgos = rec ? JSON.parse(rec) : [];
    } catch {
        /* ignore */
    }

    // 3. ByteBase chapters completed
    let chaptersCompleted = 0;
    let totalChapters = 0;
    try {
        const raw = localStorage.getItem(`eth_bytebase_progress_${actorId}`);
        const map = raw ? JSON.parse(raw) : {};
        ALL_LANGUAGE_TRACKS.forEach((track) => {
            const chs = track.chapters || [];
            chs.forEach((ch) => {
                totalChapters++;
                let subDone = 0;
                for (let t = 1; t <= 10; t++) {
                    if (map[`${track.slug}:ch${ch.chapterNumber}:t${t}`]) subDone++;
                }
                if (map[`${track.slug}:${ch.chapterNumber}`] || subDone === 10) {
                    chaptersCompleted++;
                }
            });
        });
    } catch {
        totalChapters = 80;
    }

    return {
        solvedCount,
        totalQuestions: ALL_COMPANY_QUESTIONS?.length || 100,
        algoVisited,
        algoCompleted,
        totalAlgos: ALL_ALGOPLAY_TOPICS.length || 66,
        recentAlgos,
        chaptersCompleted,
        totalChapters: totalChapters || 80
    };
};

/* ─────────────── Route Builder Based on Role ─────────────── */
const buildNavPath = (role, target, prefix = '') => {
    const isStudent = role === 'student';
    const isTrainer = role === 'trainer';

    if (isStudent) {
        const map = {
            dashboard: '/student/dashboard?tab=dashboard',
            attendance: '/student/dashboard?tab=attendance',
            exams: '/student/dashboard?tab=enter-exam',
            'practice-exams': '/student/dashboard?tab=practice-exams',
            placements: '/student/dashboard?tab=placement',
            todo: '/student/dashboard?tab=todo',
            profile: '/student/dashboard?tab=profile',
            security: '/student/dashboard?tab=security',
            'study-material': '/student/dashboard?tab=study-material',
            code2career: '/student/dashboard?tab=company-arena',
            bytebase: '/student/dashboard?tab=bytebase',
            algoplay: '/student/dashboard?tab=algoplay',
            blogs: '/student/dashboard?tab=blogs',
            games: '/student/dashboard?tab=games',
            'type-speed': '/student/dashboard?tab=type-speed',
            'meta-batch': '/student/dashboard?tab=meta-batch'
        };
        return map[target] || '/student/dashboard?tab=dashboard';
    }

    if (isTrainer) {
        const map = {
            dashboard: '/dashboard',
            attendance: '/trainer/attendance',
            exams: '/trainer/exams',
            'practice-exams': '/trainer/practice-exams',
            batches: '/trainer/batches',
            'study-material': '/trainer/study-materials',
            bytebase: '/trainer/bytebase',
            algoplay: '/trainer/algoplay',
            blogs: '/trainer/blogs',
            analytics: '/analytics'
        };
        return map[target] || '/dashboard';
    }

    const map = {
        dashboard: `${prefix}/dashboard`,
        attendance: `${prefix}/admin/attendance`,
        exams: `${prefix}/admin/exams`,
        'practice-exams': `${prefix}/admin/practice-exams`,
        placements: `${prefix}/placement/dashboard`,
        code2career: `${prefix}/admin/company-arena`,
        bytebase: `${prefix}/admin/bytebase`,
        algoplay: `${prefix}/admin/algoplay`,
        blogs: `${prefix}/blogs`,
        analytics: `${prefix}/analytics`,
        colleges: '/admin/colleges',
        courses: `${prefix}/admin/courses`
    };
    return map[target] || `${prefix}/dashboard`;
};

/* ─────────────── Detect Preferred Code Language from Query ─────────────── */
const detectRequestedLang = (q) => {
    if (/\b(c\+\+|cpp)\b/.test(q)) return 'cpp';
    if (/\bjava\b/.test(q) && !/\bjavascript\b/.test(q)) return 'java';
    if (/\b(javascript|js)\b/.test(q)) return 'javascript';
    if (/\bc\b/.test(q) && !/\bc\+\+\b/.test(q)) return 'c';
    return 'python';
};

/* ─────────────── Find Best Matching AlgoPlay Topic ─────────────── */
const findBestAlgoTopic = (rawQuery) => {
    const q = normalize(rawQuery);
    const tokens = tokenize(rawQuery);
    let best = null;
    let bestScore = 0;

    for (const topic of ALL_ALGOPLAY_TOPICS) {
        const titleNorm = normalize(topic.title || topic.name);
        const slugNorm = normalize(topic.slug).replace(/-/g, ' ');
        let score = 0;

        if (q.includes(titleNorm) || q.includes(slugNorm)) score += 100;
        if (titleNorm === q || slugNorm === q) score += 50;

        const titleTokens = titleNorm.split(' ');
        for (const tk of tokens) {
            if (titleTokens.includes(tk)) score += 22;
            else if (titleNorm.includes(tk) && tk.length >= 3) score += 12;
            else if (normalize(topic.shortDesc).includes(tk) && tk.length >= 4) score += 4;
        }

        // Common DSA aliases
        if (topic.slug === 'bfs' && (q.includes('breadth first') || /\bbfs\b/.test(q))) score += 90;
        if (topic.slug === 'dfs' && (q.includes('depth first') || /\bdfs\b/.test(q))) score += 90;
        if (topic.slug === 'binary-search-trees' && /\bbst\b/.test(q)) score += 85;
        if (topic.slug === 'avl-trees' && /\bavl\b/.test(q)) score += 85;
        if (topic.slug === 'disjoint-set-union' && (q.includes('union find') || /\bdsu\b/.test(q))) score += 85;
        if (topic.slug === 'dynamic-programming' && (/\bdp\b/.test(q) || q.includes('knapsack') || q.includes('memoization'))) score += 80;
        if (topic.slug === 'lowest-common-ancestor' && /\blca\b/.test(q)) score += 85;
        if (topic.slug === 'fenwick-trees' && (/\bbit\b/.test(q) || q.includes('binary indexed'))) score += 85;
        if (topic.slug === 'dijkstra' && q.includes('shortest path')) score += 40;
        if (topic.slug === 'singly-linked-list' && q.includes('linked list') && !q.includes('doubly') && !q.includes('circular')) score += 65;

        if (score > bestScore) {
            bestScore = score;
            best = topic;
        }
    }

    return bestScore >= 22 ? best : null;
};

/* ─────────────── Find Best Matching ByteBase Track / Chapter ─────────────── */
const findBestByteBaseMatch = (rawQuery) => {
    const q = normalize(rawQuery);
    const tokens = tokenize(rawQuery);

    // 1. Check direct language track match
    const langAliases = {
        python: ['python', 'py'],
        c: ['c language', 'c programming', 'pointers in c', 'in c'],
        java: ['java', 'jvm', 'jdk'],
        cpp: ['c++', 'cpp', 'stl'],
        javascript: ['javascript', 'js', 'es6', 'dom', 'async await', 'promises'],
        html: ['html', 'html5', 'semantic tags', 'forms'],
        css: ['css', 'css3', 'flexbox', 'grid layout'],
        oops: ['oops', 'oop', 'object oriented', 'polymorphism', 'encapsulation', 'inheritance', 'abstraction']
    };

    let matchedTrack = null;
    for (const track of ALL_LANGUAGE_TRACKS) {
        const aliases = langAliases[track.slug] || [track.slug];
        if (
            aliases.some((a) => new RegExp(`\\b${a.replace(/[+#.]/g, '\\$&')}\\b`).test(q)) ||
            q.includes(normalize(track.name))
        ) {
            matchedTrack = track;
            break;
        }
    }

    // 2. Search chapters across matched track (or all tracks if chapter topic mentioned)
    const searchPool = matchedTrack ? [matchedTrack] : ALL_LANGUAGE_TRACKS;
    let bestChapter = null;
    let bestChapterTrack = null;
    let bestChScore = 0;

    for (const track of searchPool) {
        for (const ch of track.chapters || []) {
            const titleNorm = normalize(ch.title);
            const sumNorm = normalize(ch.summary || '');
            let score = 0;

            if (q.includes(titleNorm)) score += 90;
            for (const tk of tokens) {
                if (tk === track.slug || tk === 'chapter' || tk === 'chapters') continue;
                if (titleNorm.includes(tk) && tk.length >= 3) score += 20;
                else if (sumNorm.includes(tk) && tk.length >= 4) score += 7;
            }
            if (score > bestChScore) {
                bestChScore = score;
                bestChapter = ch;
                bestChapterTrack = track;
            }
        }
    }

    if (bestChScore >= 20 && bestChapter) {
        return { type: 'chapter', track: bestChapterTrack, chapter: bestChapter };
    }
    if (matchedTrack) {
        return { type: 'track', track: matchedTrack };
    }
    return null;
};

/* ─────────────── Find Best Matching Code2Career Company / Problem ─────────────── */
const findBestCode2CareerMatch = (rawQuery) => {
    const q = normalize(rawQuery);
    const tokens = tokenize(rawQuery);

    // Company check
    for (const comp of COMPANIES_CATALOG || []) {
        const compName = normalize(comp.name);
        const compId = normalize(comp.id);
        if (q.includes(compName) || new RegExp(`\\b${compId}\\b`).test(q)) {
            const qs = (ALL_COMPANY_QUESTIONS || []).filter(
                (item) => normalize(item.company) === compId || normalize(item.company) === compName
            );
            return { type: 'company', company: comp, questions: qs };
        }
    }

    // Specific coding question check
    let bestQ = null;
    let bestScore = 0;
    for (const item of ALL_COMPANY_QUESTIONS || []) {
        const tNorm = normalize(item.title);
        let score = 0;
        if (q.includes(tNorm)) score += 100;
        for (const tk of tokens) {
            if (tNorm.includes(tk) && tk.length >= 3) score += 18;
        }
        if (score > bestScore) {
            bestScore = score;
            bestQ = item;
        }
    }

    if (bestScore >= 32 && bestQ) {
        return { type: 'question', question: bestQ };
    }
    return null;
};

/* ============================================================================
   MAIN MENTRA INSTANT LMS AWARENESS RESPONSE GENERATOR
   ============================================================================ */
export const generateMentraResponse = (rawQuery, { context, role = 'student', prefix = '', actor = null }) => {
    const q = normalize(rawQuery);
    const isStudent = role === 'student';
    const userName = context?.actor?.name || actor?.name || actor?.firstName || 'there';
    const localProgress = getLocalLearningSnapshot(actor || context?.actor);

    // 1. GREETING / IDENTITY
    if (/^(hi|hello|hey|good morning|good afternoon|good evening|hii|yo|namaste)\b/.test(q) || q.includes('who are you') || q.includes('what can you do') || q === 'help') {
        return {
            title: `Hello ${userName.split(' ')[0]}! I'm MENTRA`,
            text: isStudent
                ? `I'm your instant, zero-latency LMS mentor for Ethnotech Academy. I have live awareness of your attendance, exams, placement eligibility, to-do deadlines, all 66 AlgoPlay algorithms, 80 ByteBase chapters, and Code2Career company coding problems.`
                : `I'm MENTRA, your Ethnotech Academy LMS assistant. I can show live platform stats, explain any of the 66 AlgoPlay algorithms or 80 ByteBase chapters, and jump you directly to any admin or trainer workspace.`,
            bullets: isStudent
                ? [
                      'Ask "What is my attendance?" to see your 75% safety margin',
                      'Ask "Show my progress" for Questions Solved, Algos Visited & Chapters Completed',
                      'Ask "Explain Merge Sort" or "Dijkstra time complexity" for instant DSA notes + code',
                      'Ask "Python chapters" or "TCS coding questions" to study faster'
                  ]
                : [
                      'Ask "Platform summary" for live Colleges, Batches, Students & Active Exams counts',
                      'Ask about any of the 66 AlgoPlay visualizers or 80 ByteBase chapters',
                      'Ask "Open attendance", "Open exams", or "Open ByteBase" for quick jumps'
                  ],
            actions: isStudent
                ? [
                      { label: 'Open AlgoPlay', path: buildNavPath(role, 'algoplay', prefix) },
                      { label: 'Open ByteBase', path: buildNavPath(role, 'bytebase', prefix) },
                      { label: 'Open Code2Career', path: buildNavPath(role, 'code2career', prefix) }
                  ]
                : [
                      { label: 'Analytics', path: buildNavPath(role, 'analytics', prefix) },
                      { label: 'AlgoPlay', path: buildNavPath(role, 'algoplay', prefix) },
                      { label: 'ByteBase', path: buildNavPath(role, 'bytebase', prefix) }
                  ]
        };
    }

    // 2. THANKS / GOODBYE
    if (/^(thanks|thank you|thx|awesome|cool|great|bye|goodbye)\b/.test(q)) {
        return {
            title: 'Happy Learning!',
            text: `You're always welcome, ${userName.split(' ')[0]}! Keep up the consistency — I'm right here in the corner whenever you want to check your stats or revise a concept.`
        };
    }

    // 3. LIVE STUDENT ATTENDANCE AWARENESS
    if (isStudent && /\b(attendance|absent|present|75|condonation|bunk|skip|sessions)\b/.test(q)) {
        const att = context?.attendance;
        if (!att || att.totalSessions === 0) {
            return {
                title: 'Live Attendance Status',
                text: `No attendance sessions have been recorded for your batch yet. Once your trainer marks sessions, I'll track your percentage and 75% threshold automatically.`,
                actions: [{ label: 'View Attendance Log', path: buildNavPath(role, 'attendance', prefix) }]
            };
        }

        const ruleAdvice =
            att.percentage >= 75
                ? `You are safely above the 75% requirement! You can miss up to ${att.safeSkipsRemaining} upcoming session(s) and still stay at or above 75%.`
                : `You are currently below 75%. Attending the next ${att.classesNeededFor75} consecutive session(s) will bring you back to 75%.`;

        return {
            title: `Attendance Overview — ${att.percentage}%`,
            text: `You have attended ${att.attended} out of ${att.totalSessions} total sessions. ${ruleAdvice}`,
            metrics: [
                { label: 'Attendance', value: `${att.percentage}%` },
                { label: 'Attended', value: `${att.attended}/${att.totalSessions}` },
                {
                    label: att.percentage >= 75 ? 'Safe Skips' : 'Need Next',
                    value: att.percentage >= 75 ? `${att.safeSkipsRemaining} classes` : `${att.classesNeededFor75} classes`
                }
            ],
            bullets: (att.recent || []).slice(0, 3).map(
                (r) => `${r.module || 'Session'}: ${r.topic || 'Class'} — ${String(r.status || '').toUpperCase()}`
            ),
            actions: [{ label: 'Open Attendance Tab', path: buildNavPath(role, 'attendance', prefix) }]
        };
    }

    // 3.5 PRACTICE EXAMS (Demo, Aptitude, Soft Skills, Chapter-Wise)
    if (/\b(practice exam|practice exams|practice test|aptitude|soft skills|demo exam|chapter wise|mock test)\b/.test(q)) {
        return {
            title: 'Practice Exams Arena',
            text: 'Practice Exams is a dedicated self-paced assessment hub organized by categories (Demo, Aptitude, Soft Skills, Logical Reasoning, and Chapter-Wise drills) with timed practice, attempt limits, and instant solution reviews.',
            actions: [{ label: 'Open Practice Exams', path: buildNavPath(role, 'practice-exams', prefix) }]
        };
    }

    // 4. LIVE STUDENT EXAMS, SCORES & CERTIFICATES AWARENESS
    if (isStudent && /\b(exam|exams|test|quiz|score|scores|result|results|marks|certificate|live exam)\b/.test(q)) {
        const ex = context?.exams;
        const liveCount = ex?.liveExams?.length || 0;
        const bullets = [];

        if (liveCount > 0) {
            ex.liveExams.slice(0, 3).forEach((le) => {
                bullets.push(
                    `LIVE: ${le.title} (${le.duration} min, ${le.totalMarks} marks) — ${le.isStarted ? 'Started Now' : 'Waiting for Trainer'}`
                );
            });
        } else {
            bullets.push('No unattempted live exams are active right now.');
        }

        if (ex?.recent?.length > 0) {
            ex.recent.slice(0, 3).forEach((a) => {
                bullets.push(`Recent: ${a.title} — ${a.score}/${a.totalMarks} (${a.percentage}% • ${String(a.result).toUpperCase()})`);
            });
        }

        return {
            title: 'Live Exams & Assessment Scores',
            text: `You have completed ${ex?.completedCount || 0} assessment(s) with ${ex?.passedCount || 0} passed, averaging ${ex?.avgPercentage || 0}% (Best: ${ex?.bestPercentage || 0}%).`,
            metrics: [
                { label: 'Live Exams', value: String(liveCount) },
                { label: 'Avg Score', value: `${ex?.avgPercentage || 0}%` },
                { label: 'Best Score', value: `${ex?.bestPercentage || 0}%` }
            ],
            bullets,
            actions: [{ label: 'Go to Exam Portal', path: buildNavPath(role, 'exams', prefix) }]
        };
    }

    // 5. LIVE STUDENT PLACEMENTS & ELIGIBILITY AWARENESS
    if (isStudent && /\b(placement|placements|drive|drives|job|jobs|eligible|eligibility|package|ctc|campus drive|apply)\b/.test(q)) {
        const pl = context?.placements;
        const drives = pl?.drives || [];

        return {
            title: 'Campus Placements & Eligibility',
            text: `There are ${pl?.totalDrives || 0} active placement drive(s) for your campus: you are eligible for ${pl?.eligibleCount || 0} and have applied to ${pl?.appliedCount || 0}.`,
            metrics: [
                { label: 'Active Drives', value: String(pl?.totalDrives || 0) },
                { label: 'Eligible', value: String(pl?.eligibleCount || 0) },
                { label: 'Applied', value: String(pl?.appliedCount || 0) }
            ],
            bullets:
                drives.length > 0
                    ? drives.slice(0, 4).map((d) =>
                          `${d.company} — ${d.title} (${d.salaryPackage}) • ${
                              d.isApplied ? 'Applied' : d.eligible ? 'Eligible' : `Ineligible (${d.reasons[0] || 'Criteria'})`
                          }`
                      )
                    : ['No active campus placement drives are published for your college right now.'],
            actions: [{ label: 'Open Placements', path: buildNavPath(role, 'placements', prefix) }]
        };
    }

    // 6. STUDENT PROGRESS SUMMARY (Code2Career + AlgoPlay + ByteBase Graphs)
    if (isStudent && /\b(progress|summary|stats|status|dashboard|how am i doing|mastery|my report)\b/.test(q)) {
        const attPct = context?.attendance?.percentage ?? 0;
        return {
            title: `Live Progress Snapshot — ${userName.split(' ')[0]}`,
            text: `Here is your real-time Ethnotech LMS mastery snapshot synced across Code2Career, AlgoPlay, ByteBase, and Academics:`,
            metrics: [
                { label: 'Questions Solved', value: `${localProgress.solvedCount}/${localProgress.totalQuestions}` },
                { label: 'Algos Visited', value: `${localProgress.algoVisited}/${localProgress.totalAlgos}` },
                { label: 'Chapters Done', value: `${localProgress.chaptersCompleted}/${localProgress.totalChapters}` }
            ],
            bullets: [
                `Attendance: ${attPct}% (${context?.attendance?.attended || 0}/${context?.attendance?.totalSessions || 0} sessions)`,
                `Exams Passed: ${context?.exams?.passedCount || 0}/${context?.exams?.completedCount || 0} (Avg ${context?.exams?.avgPercentage || 0}%)`,
                `Pending To-Dos: ${context?.todos?.pendingCount || 0} task(s) | Eligible Drives: ${context?.placements?.eligibleCount || 0}`
            ],
            actions: [
                { label: 'Code2Career', path: buildNavPath(role, 'code2career', prefix) },
                { label: 'AlgoPlay', path: buildNavPath(role, 'algoplay', prefix) },
                { label: 'ByteBase', path: buildNavPath(role, 'bytebase', prefix) }
            ]
        };
    }

    // 7. STUDENT TO-DO TASKS & DEADLINES
    if (isStudent && /\b(todo|to-do|task|tasks|deadline|deadlines|pending)\b/.test(q)) {
        const td = context?.todos;
        return {
            title: 'Your To-Do Tasks & Deadlines',
            text: `You have ${td?.pendingCount || 0} pending task(s) (${td?.overdueCount || 0} overdue) and ${td?.completedCount || 0} completed task(s).`,
            bullets:
                td?.topPending?.length > 0
                    ? td.topPending.map((t) => `${t.isPriority ? '[Priority] ' : ''}${t.title}`)
                    : ['All caught up! You have zero pending tasks right now.'],
            actions: [{ label: 'Manage To-Do List', path: buildNavPath(role, 'todo', prefix) }]
        };
    }

    // 8. STUDENT PROFILE, BATCH, TRAINER, CGPA, RESUME
    if (isStudent && /\b(profile|resume|cgpa|backlog|backlogs|batch|trainer|instructor|course|usn|skills|my info)\b/.test(q)) {
        const a = context?.actor || {};
        return {
            title: `${a.name || 'Student'} • Academic Profile`,
            text: `USN: ${a.usn || 'N/A'} | Batch: ${a.batchName || 'N/A'} | Course: ${a.courseName || 'N/A'} | Trainer: ${a.trainerName || 'N/A'}.`,
            metrics: [
                { label: 'CGPA', value: String(a.cgpa || 'N/A') },
                { label: 'Backlogs', value: String(a.backlogs ?? 0) },
                { label: 'Resume', value: a.hasResume ? 'Uploaded' : 'Missing' }
            ],
            bullets: [
                `Skills: ${a.skills?.length ? a.skills.join(', ') : 'No skills added yet'}`,
                a.profileMissing?.length
                    ? `Action Needed: Please complete ${a.profileMissing.join(', ')} to maximize placement readiness.`
                    : 'Profile Status: 100% Complete and Placement Ready!'
            ],
            actions: [
                { label: 'Update Profile', path: buildNavPath(role, 'profile', prefix) },
                { label: 'Meta Batch', path: buildNavPath(role, 'meta-batch', prefix) }
            ]
        };
    }

    // 9. STAFF / ADMIN / TRAINER LIVE PLATFORM OVERVIEW
    if (!isStudent && /\b(summary|stats|overview|status|count|how many|students|colleges|batches|platform)\b/.test(q)) {
        const st = context?.stats || {};
        return {
            title: 'Live Ethnotech LMS Platform Telemetry',
            text: `Here is the real-time snapshot across the Ethnotech Academy database:`,
            metrics: [
                { label: 'Colleges', value: String(st.collegesCount ?? 0) },
                { label: 'Batches', value: String(st.batchesCount ?? 0) },
                { label: 'Active Students', value: String(st.studentsCount ?? 0) }
            ],
            bullets: [
                `Total Assessments Created: ${st.examsCount ?? 0} (${st.activeKeysCount ?? 0} active live exam keys)`,
                `Active Placement Drives: ${st.activeJobsCount ?? 0}`,
                `Built-in Interactive Curriculum: 66 AlgoPlay Visualizers + 80 ByteBase Chapters (800 sub-topics)`
            ],
            actions: [
                { label: 'Analytics', path: buildNavPath(role, 'analytics', prefix) },
                { label: 'AlgoPlay', path: buildNavPath(role, 'algoplay', prefix) },
                { label: 'ByteBase', path: buildNavPath(role, 'bytebase', prefix) }
            ]
        };
    }

    // 10. BIG-O COMPLEXITY TABLE & SORTING COMPARISON MATRIX
    if (/\b(big o|big-o|time complexity chart|complexity table|asymptotic)\b/.test(q)) {
        return {
            title: 'Big-O Time Complexity Quick Reference',
            text: 'Here is how algorithm runtimes scale from fastest to slowest (for n = 1,000 items):',
            bullets: BIG_O_REFERENCE_TABLE.map(
                (r) => `${r.notation} (${r.name}) — ${r.opsAt1000 || r.opsAtN1000} • e.g., ${r.example}`
            ),
            actions: [{ label: 'Open AlgoPlay Reference', path: buildNavPath(role, 'algoplay', prefix) }]
        };
    }

    if (/\b(compare sort|sorting comparison|best sorting|fastest sort|stable sort|sorting algorithms)\b/.test(q)) {
        return {
            title: 'Sorting Algorithms Master Comparison',
            text: 'Comparison of key sorting algorithms available in AlgoPlay:',
            bullets: SORTING_COMPARISON_TABLE.slice(0, 7).map(
                (s) => `${s.name}: Avg ${s.average || s.avg} | Worst ${s.worst} | Space ${s.space} | Stable: ${s.stable === true || s.stable === 'Yes' ? 'Yes' : 'No'}`
            ),
            actions: [{ label: 'Visualize Sorting in AlgoPlay', path: buildNavPath(role, 'algoplay', prefix) }]
        };
    }

    // 11. SPECIFIC ALGOPLAY ALGORITHM / DATA STRUCTURE LOOKUP (66 TOPICS!)
    const algoTopic = findBestAlgoTopic(rawQuery);
    if (algoTopic) {
        const lang = detectRequestedLang(q);
        const wantsCode = /\b(code|program|implement|implementation|syntax|python|java|cpp|c\+\+|javascript|js)\b/.test(q);
        const codeSnippet = algoTopic.codeExamples?.[lang] || algoTopic.codeExamples?.python || '';

        return {
            title: `${algoTopic.title} (${algoTopic.categoryLabel})`,
            text: `${algoTopic.overview?.what || algoTopic.shortDesc} ${algoTopic.overview?.why || ''}`.trim(),
            metrics: [
                { label: 'Best Time', value: algoTopic.complexity?.timeBest || 'O(1)' },
                { label: 'Average Time', value: algoTopic.complexity?.timeAvg || 'O(n)' },
                { label: 'Space', value: algoTopic.complexity?.space || 'O(1)' }
            ],
            bullets: [
                ...(algoTopic.pseudocode || []).slice(0, 4),
                algoTopic.overview?.whenToUse ? `When to use: ${algoTopic.overview.whenToUse}` : null
            ].filter(Boolean),
            code: wantsCode || codeSnippet ? { lang: lang.toUpperCase(), snippet: codeSnippet } : null,
            actions: [{ label: `Visualize ${algoTopic.title} in AlgoPlay`, path: buildNavPath(role, 'algoplay', prefix) }]
        };
    }

    // 12. SPECIFIC BYTEBASE LANGUAGE OR CHAPTER LOOKUP (8 LANGUAGES × 10 CHAPTERS!)
    const byteMatch = findBestByteBaseMatch(rawQuery);
    if (byteMatch) {
        if (byteMatch.type === 'chapter') {
            const { track, chapter } = byteMatch;
            return {
                title: `${track.name} — Ch. ${chapter.chapterNumber}: ${chapter.title}`,
                text: chapter.summary || chapter.overview?.slice(0, 240) || `Interactive chapter inside ByteBase ${track.name}.`,
                metrics: [
                    { label: 'Track', value: track.name },
                    { label: 'Level', value: chapter.difficulty || 'Core' },
                    { label: 'Read Time', value: chapter.duration || '15 min' }
                ],
                bullets: (chapter.keyPoints || []).slice(0, 4),
                code: chapter.syntaxSummaryCode
                    ? { lang: track.name, snippet: chapter.syntaxSummaryCode }
                    : null,
                actions: [{ label: `Read in ByteBase (${track.name})`, path: buildNavPath(role, 'bytebase', prefix) }]
            };
        }

        const { track } = byteMatch;
        return {
            title: `ByteBase Track: ${track.name} (${track.chapters?.length || 10} Chapters)`,
            text: track.description || track.tagline,
            bullets: (track.chapters || []).slice(0, 6).map(
                (c) => `Chapter ${c.chapterNumber}: ${c.title} (${c.difficulty})`
            ),
            actions: [{ label: `Start ${track.name} in ByteBase`, path: buildNavPath(role, 'bytebase', prefix) }]
        };
    }

    // 13. CODE2CAREER COMPANY OR CODING PROBLEM LOOKUP
    const codeMatch = findBestCode2CareerMatch(rawQuery);
    if (codeMatch) {
        if (codeMatch.type === 'company') {
            const { company, questions } = codeMatch;
            const easy = questions.filter((x) => x.difficulty === 'Easy').length;
            const med = questions.filter((x) => x.difficulty === 'Medium').length;
            const hard = questions.filter((x) => x.difficulty === 'Hard').length;
            return {
                title: `Code2Career: ${company.name} Prep Track`,
                text: `${company.name} has ${questions.length} curated interview coding problem(s) in Code2Career with an in-browser Python 3 & JS compiler.`,
                metrics: [
                    { label: 'Easy', value: String(easy) },
                    { label: 'Medium', value: String(med) },
                    { label: 'Hard', value: String(hard) }
                ],
                bullets: questions.slice(0, 4).map((x) => `${x.title} [${x.difficulty}] — ${x.topic || 'DSA'}`),
                actions: [{ label: `Solve ${company.name} Problems`, path: buildNavPath(role, 'code2career', prefix) }]
            };
        }

        const prob = codeMatch.question;
        return {
            title: `Code2Career Problem: ${prob.title}`,
            text: prob.description?.slice(0, 260) || `Practice ${prob.title} with real test cases in Code2Career.`,
            metrics: [
                { label: 'Company', value: String(prob.company || 'Top Tech').toUpperCase() },
                { label: 'Difficulty', value: prob.difficulty || 'Medium' },
                { label: 'Topic', value: prob.topic || 'DSA' }
            ],
            bullets: prob.hint ? [`Hint: ${prob.hint}`] : ['Open Code2Career to run Python 3 or JavaScript against live test cases.'],
            actions: [{ label: 'Solve in Code2Career', path: buildNavPath(role, 'code2career', prefix) }]
        };
    }

    // 14. DIRECT LMS NAVIGATION SHORTCUTS
    if (/\b(blog|blogs|article|articles)\b/.test(q)) {
        const recent = context?.blogs || [];
        return {
            title: 'Ethnotech Academy Blogs',
            text: 'Read curated technical articles, placement experiences, and study guides in the Blogs hub.',
            bullets: recent.length > 0 ? recent.map((b) => `${b.title} (${b.category || 'Tech'})`) : ['Explore newly published engineering & career posts.'],
            actions: [{ label: 'Open Blogs Hub', path: buildNavPath(role, 'blogs', prefix) }]
        };
    }

    if (/\b(algoplay|visualizer|visualiser|dsa|data structure|algorithm)\b/.test(q)) {
        return {
            title: 'AlgoPlay Interactive DSA Visualizer',
            text: `AlgoPlay features 66 interactive step-by-step visualizers covering Arrays, Linked Lists, Stacks, Queues, Trees, Graphs, Sorting, Searching, Recursion, Backtracking, and Dynamic Programming.`,
            actions: [{ label: 'Launch AlgoPlay', path: buildNavPath(role, 'algoplay', prefix) }]
        };
    }

    if (/\b(bytebase|language|chapter|chapters|learn coding)\b/.test(q)) {
        return {
            title: 'ByteBase Programming Hub',
            text: `ByteBase includes 8 full language tracks (Python, C, Java, C++, JavaScript, HTML5, CSS3, OOPs) with 10 chapters × 10 deep-dive sub-topics each (800 modules total).`,
            actions: [{ label: 'Open ByteBase', path: buildNavPath(role, 'bytebase', prefix) }]
        };
    }

    if (/\b(code2career|coding arena|compiler|practice coding|leetcode)\b/.test(q)) {
        return {
            title: 'Code2Career Company Coding Arena',
            text: `Practice company-specific coding questions from TCS, Infosys, Wipro, Accenture, Amazon, Google, and more using our zero-setup in-browser Python 3 & JavaScript compiler.`,
            actions: [{ label: 'Open Code2Career', path: buildNavPath(role, 'code2career', prefix) }]
        };
    }

    if (isStudent && /\b(study material|notes|pdf|handout|brain game|type speed|typing|password|security)\b/.test(q)) {
        const target = /\b(brain game|game)\b/.test(q)
            ? { label: 'Open Brain Games', path: buildNavPath(role, 'games', prefix), name: 'Brain Games' }
            : /\b(type|typing|wpm)\b/.test(q)
              ? { label: 'Open Type Speed', path: buildNavPath(role, 'type-speed', prefix), name: 'Type Speed Arena' }
              : /\b(password|security)\b/.test(q)
                ? { label: 'Account Security', path: buildNavPath(role, 'security', prefix), name: 'Account Security' }
                : { label: 'Open Study Material', path: buildNavPath(role, 'study-material', prefix), name: 'Study Material' };
        return {
            title: target.name,
            text: `You can jump straight to ${target.name} using the shortcut button below.`,
            actions: [{ label: target.label, path: target.path }]
        };
    }

    // 15. SMART HELPFUL FALLBACK WITH SUGGESTIONS
    return {
        title: "I'm Here to Help with Your LMS!",
        text: `I didn't find an exact match for "${rawQuery}", but I can instantly answer questions about your live LMS records or any topic across our curriculum.`,
        bullets: isStudent
            ? [
                  'Live Student Data: "My attendance", "My exam scores", "Placement eligibility", "My progress"',
                  'AlgoPlay DSA (66 topics): "Explain Binary Search", "Merge Sort complexity", "Dijkstra code in Python"',
                  'ByteBase (80 chapters): "Python chapters", "Pointers in C", "OOPs polymorphism"',
                  'Code2Career: "TCS coding questions", "Amazon problems"'
              ]
            : [
                  'Live Stats: "Platform summary" for Colleges, Batches, Students & Active Exams',
                  'AlgoPlay DSA: "Explain AVL Trees", "Quick Sort complexity"',
                  'ByteBase: "Java chapters", "CSS Flexbox"'
              ],
        actions: [
            { label: 'AlgoPlay', path: buildNavPath(role, 'algoplay', prefix) },
            { label: 'ByteBase', path: buildNavPath(role, 'bytebase', prefix) },
            { label: 'Dashboard', path: buildNavPath(role, 'dashboard', prefix) }
        ]
    };
};
