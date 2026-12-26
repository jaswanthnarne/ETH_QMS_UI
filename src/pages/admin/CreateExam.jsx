import { useState, useEffect, useRef } from 'react';
import { Plus, Trash2, CheckCircle2, ChevronRight, ChevronLeft, Loader2, Clock, Target, Send, AlertCircle, ChevronDown, Bot, FileSpreadsheet, Upload, Download, X, Database, Users, Video, Mic, Monitor, ShieldAlert, CheckSquare, FileText, Code2, Globe, SlidersHorizontal, Layers } from 'lucide-react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import useAuthStore from '../../store/authStore';
import useCollegeStore from '../../store/collegeStore';
import { ConfirmModal, AlertModal, AIUploadModal } from '../../components/Modals';
import CodingSectionStudio from '../../components/admin/CodingSectionStudio';
import ExamQuestionBankConnectorModal from '../../components/admin/ExamQuestionBankConnectorModal';
import PaperSectionModeCard from '../../components/admin/PaperSectionModeCard';
import { ALL_LANGUAGE_IDS, DEFAULT_STARTER_CODES, createDefaultCodingDetails } from '../../utils/codingLanguages';

const QUESTION_TYPES = [
    { id: 'single_correct', label: 'Single Correct', description: 'One correct answer from multiple options' },
    { id: 'multiple_correct', label: 'Multiple Correct', description: 'Multiple correct answers allowed' },
    { id: 'true_false', label: 'True / False', description: 'Binary choice question' },
    { id: 'fill_blank', label: 'Fill in the Blank', description: 'Student types the answer' },
    { id: 'numeric', label: 'Numeric', description: 'Numeric value as the answer' },
];

const getDefaultQuestion = (type = 'single_correct', codingPolicy = null) => ({
    id: Date.now() + Math.random(),
    type,
    text: '',
    options: type === 'true_false' ? ['True', 'False'] : (type === 'fill_blank' || type === 'numeric' || type === 'coding') ? [] : ['', '', '', ''],
    correctAnswer: '',
    correctAnswers: [],
    marks: type === 'coding' ? 10 : 5,
    sectionIndex: 0,
    ...(type === 'coding' ? { codingDetails: createDefaultCodingDetails(codingPolicy) } : {})
});

const QuestionEditor = ({ question, index, onChange, onRemove, total, sections, enableSections }) => {
    const q = question;
    const typeInfo = QUESTION_TYPES.find(t => t.id === q.type);

    const handleTypeChange = (newType) => {
        const updated = { ...q, type: newType, correctAnswer: '', correctAnswers: [] };
        if (newType === 'true_false') updated.options = ['True', 'False'];
        else if (newType === 'fill_blank' || newType === 'numeric' || newType === 'coding') updated.options = [];
        else if (q.options.length === 0 || newType !== q.type) updated.options = ['', '', '', ''];
        if (newType === 'coding') {
            updated.codingDetails = q.codingDetails || createDefaultCodingDetails();
            if (!q.marks || q.marks === 5) updated.marks = 10;
        }
        onChange(q.id, null, updated);
    };

    const handleOptionChange = (i, value) => {
        const newOpts = [...q.options];
        newOpts[i] = value;
        onChange(q.id, 'options', newOpts);
    };

    const toggleMultipleCorrect = (opt) => {
        const current = q.correctAnswers || [];
        const next = current.includes(opt) ? current.filter(a => a !== opt) : [...current, opt];
        onChange(q.id, 'correctAnswers', next);
    };

    // Validation
    const errors = [];
    if (!q.text.trim()) errors.push('Question text is required');
    if (q.type === 'single_correct') {
        if (q.options.some(o => !o.trim())) errors.push('All options must be filled');
        if (!q.correctAnswer) errors.push('Select the correct answer');
    }
    if (q.type === 'multiple_correct') {
        if (q.options.some(o => !o.trim())) errors.push('All options must be filled');
        if (!q.correctAnswers?.length) errors.push('Select at least one correct answer');
    }
    if (q.type === 'true_false' && !q.correctAnswer) errors.push('Select True or False');
    if (q.type === 'fill_blank' && !q.correctAnswer.trim()) errors.push('Enter the correct answer');
    if (q.type === 'numeric' && q.correctAnswer === '') errors.push('Enter the numeric answer');
    if (q.type === 'coding') {
        const validCases = (q.codingDetails?.testCases || []).filter(tc => String(tc.expectedOutput ?? '').trim() !== '');
        if (validCases.length === 0) errors.push('Add at least one test case with expected output');
        if (q.codingDetails?.languageMode === 'specific' && (!q.codingDetails?.allowedLanguages || q.codingDetails.allowedLanguages.length === 0)) {
            errors.push('Select at least one allowed language');
        }
    }

    return (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            {/* Header */}
            <div className="px-5 py-3 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <span className="w-7 h-7 bg-[#5899B5] text-white rounded-md flex items-center justify-center text-xs font-bold">{index + 1}</span>
                    <span className="text-sm font-medium text-slate-500">Question {index + 1} of {total}</span>
                </div>
                <div className="flex items-center gap-3">
                    {errors.length > 0 && <span className="text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded-md flex items-center gap-1"><AlertCircle size={12} />{errors.length} issue{errors.length > 1 ? 's' : ''}</span>}
                    <button onClick={() => onRemove(q.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors" title="Remove question"><Trash2 size={16} /></button>
                </div>
            </div>

            <div className="p-5 space-y-5">
                {/* Question Type Selector */}
                <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-slate-700 mb-2">Question Type</label>
                        <select value={q.type} onChange={(e) => handleTypeChange(e.target.value)} className="w-full h-11 px-4 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:bg-white focus:border-[#5899B5]">
                            {QUESTION_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                        </select>
                        <p className="text-xs text-slate-400 mt-1.5">{typeInfo?.description}</p>
                    </div>
                    {enableSections && (
                        <div className="flex-1">
                            <label className="block text-sm font-medium text-slate-700 mb-2">Section</label>
                            <select value={q.sectionIndex || 0} onChange={(e) => onChange(q.id, 'sectionIndex', parseInt(e.target.value) || 0)} className="w-full h-11 px-4 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:bg-white focus:border-[#5899B5]">
                                {sections && sections.length > 0 ? (
                                    sections.map((s, sIdx) => <option key={sIdx} value={sIdx}>{s.name}</option>)
                                ) : (
                                    <option value="0">General</option>
                                )}
                            </select>
                            <p className="text-xs text-slate-400 mt-1.5">Assign to exam section</p>
                        </div>
                    )}
                    <div className="w-32">
                        <label className="block text-sm font-medium text-slate-700 mb-2">Marks</label>
                        <input type="number" min="1" className="w-full h-11 px-4 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-center focus:bg-white focus:border-[#5899B5]" value={q.marks} onChange={(e) => onChange(q.id, 'marks', parseInt(e.target.value) || 1)} />
                    </div>
                </div>

                {/* Question Text */}
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                        {q.type === 'coding' ? 'Coding Problem Statement *' : 'Question Text'}
                    </label>
                    <textarea
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:bg-white focus:border-[#5899B5] outline-none resize-y min-h-[80px]"
                        placeholder={q.type === 'coding' ? 'Describe the coding problem clearly, including what to read from stdin and print to stdout...' : 'Enter your question here...'}
                        value={q.text}
                        onChange={(e) => onChange(q.id, 'text', e.target.value)}
                    />
                </div>

                {/* Options for MCQ types */}
                {(q.type === 'single_correct' || q.type === 'multiple_correct') && (
                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <label className="text-sm font-medium text-slate-700">{q.type === 'multiple_correct' ? 'Options (select all correct)' : 'Options (select correct answer)'}</label>
                            {q.options.length < 6 && <button onClick={() => onChange(q.id, 'options', [...q.options, ''])} className="text-xs text-[#5899B5] font-semibold hover:underline">+ Add Option</button>}
                        </div>
                        {q.options.map((opt, i) => (
                            <div key={i} className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${q.type === 'single_correct' ? (q.correctAnswer === opt && opt !== '' ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-slate-200 hover:border-slate-300')
                                    : (q.correctAnswers?.includes(opt) && opt !== '' ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-slate-200 hover:border-slate-300')
                                }`}>
                                {q.type === 'single_correct' ? (
                                    <button type="button" onClick={() => opt.trim() && onChange(q.id, 'correctAnswer', opt)} className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${q.correctAnswer === opt && opt !== '' ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300 hover:border-[#5899B5]'}`}>
                                        {q.correctAnswer === opt && opt !== '' && <CheckCircle2 size={12} />}
                                    </button>
                                ) : (
                                    <button type="button" onClick={() => opt.trim() && toggleMultipleCorrect(opt)} className={`w-5 h-5 rounded flex items-center justify-center flex-shrink-0 border-2 transition-colors ${q.correctAnswers?.includes(opt) && opt !== '' ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300 hover:border-[#5899B5]'}`}>
                                        {q.correctAnswers?.includes(opt) && opt !== '' && <CheckCircle2 size={12} />}
                                    </button>
                                )}
                                <input className="flex-1 bg-transparent border-none text-sm outline-none placeholder:text-slate-400" placeholder={`Option ${String.fromCharCode(65 + i)}`} value={opt} onChange={(e) => handleOptionChange(i, e.target.value)} />
                                {q.options.length > 2 && <button onClick={() => { const newOpts = q.options.filter((_, idx) => idx !== i); onChange(q.id, 'options', newOpts); }} className="p-1 text-slate-300 hover:text-red-500"><Trash2 size={14} /></button>}
                            </div>
                        ))}
                    </div>
                )}

                {/* True/False */}
                {q.type === 'true_false' && (
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700">Select Correct Answer</label>
                        <div className="flex gap-3">
                            {['True', 'False'].map(val => (
                                <button key={val} type="button" onClick={() => onChange(q.id, 'correctAnswer', val)} className={`flex-1 py-3 rounded-lg border text-sm font-semibold transition-all ${q.correctAnswer === val ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}>{val}</button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Fill in the Blank */}
                {q.type === 'fill_blank' && (
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Correct Answer</label>
                        <input className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:bg-white focus:border-[#5899B5] outline-none" placeholder="Type the exact correct answer..." value={q.correctAnswer} onChange={(e) => onChange(q.id, 'correctAnswer', e.target.value)} />
                        <p className="text-xs text-slate-400 mt-1">Student's answer will be matched against this (case-insensitive)</p>
                    </div>
                )}

                {/* Numeric */}
                {q.type === 'numeric' && (
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Correct Numeric Answer</label>
                        <input type="number" step="any" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:bg-white focus:border-[#5899B5] outline-none" placeholder="Enter the correct number..." value={q.correctAnswer} onChange={(e) => onChange(q.id, 'correctAnswer', e.target.value)} />
                        <p className="text-xs text-slate-400 mt-1">Only numeric values will be accepted from students</p>
                    </div>
                )}
            </div>
        </div>
    );
};

const CreateExam = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { id } = useParams();
    const isEditing = !!id;
    const { token, user } = useAuthStore();
    const { selectedCollegeId } = useCollegeStore();
    const urlCollegeMatch = location.pathname.match(/\/college\/([a-f0-9]+)/);
    const urlCollegeId = urlCollegeMatch ? urlCollegeMatch[1] : null;
    const effectiveCollegeId = urlCollegeId || selectedCollegeId;
    const redirectPath = user?.role === 'trainer'
        ? '/trainer/exams'
        : (effectiveCollegeId ? `/college/${effectiveCollegeId}/admin/exams` : '/admin/exams');

    useEffect(() => {
        if (user && ['regional_manager', 'asst_rm'].includes(user.role)) {
            navigate(redirectPath);
        }
    }, [user, navigate, redirectPath]);

    const [step, setStep] = useState(1);
    const [colleges, setColleges] = useState([]);
    const [courses, setCourses] = useState([]);
    const [loadingCourses, setLoadingCourses] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [validationErrors, setValidationErrors] = useState([]);
    
    const [showAIOptions, setShowAIOptions] = useState(false);
    const [confirmState, setConfirmState] = useState({ open: false });
    const [alertState, setAlertState] = useState({ open: false });
    const [bulkImport, setBulkImport] = useState({ open: false, loading: false, file: null, result: null });
    const [overwriteQuestions, setOverwriteQuestions] = useState(true);
    const bulkFileRef = useRef(null);

    // Question Bank Connector state (Course + Modules + Programming Inclusion/Exclusion)
    const [bankOpen, setBankOpen] = useState(false);
    const [bankDefaultProgMode, setBankDefaultProgMode] = useState('include');
    const [courseBankModules, setCourseBankModules] = useState([]);
    const [loadingCourseModules, setLoadingCourseModules] = useState(false);

    // Batch selection state
    const [availableBatches, setAvailableBatches] = useState([]);
    const [loadingBatches, setLoadingBatches] = useState(false);
    const [selectedBatches, setSelectedBatches] = useState([]);

    const [examData, setExamData] = useState({
        title: '', collegeId: effectiveCollegeId || (user?.role === 'college_admin' ? user.collegeId : ''),
        courseId: '', department: '', duration: 60, passingPercentage: 40, instructions: '',
        scheduledDate: new Date().toISOString().slice(0, 16),
        expiryDate: '',
        sections: [],
        questionBankBlueprint: null,
        dynamicBankPaper: {
            enabled: false,
            mcqMode: 'fixed',
            codingMode: 'fixed',
            sourceCollegeId: '',
            sourceCourseId: '',
            sourceCourseName: '',
            selectedModules: [],
            objectiveCategories: ['sca', 'mca', 'fib', 'numeric', 'true_false'],
            difficulty: '',
            mcqCount: 10,
            mcqMarks: 2,
            codingCount: 1,
            codingMarks: 10
        },
        settings: { shuffleQuestions: true, showResultImmediately: true, allowReview: true, collectEmail: true, collectMobile: true, collectDepartment: true, enableCertificate: false, enableSections: false, enableNegativeMarking: false, negativeMarkValue: 0.25, randomizeQuestions: false, randomQuestionCount: 0, requireWebcam: false, requireMic: false, requireScreenshare: false, allowDownloadMarksheet: true, allowDownloadResponseMatrix: true, allowDownloadQuestionPaper: true, allowSkip: false }
    });

    const [questions, setQuestions] = useState([getDefaultQuestion()]);
    const [defaultCodingPolicy, setDefaultCodingPolicy] = useState({
        languageMode: 'all',
        allowedLanguages: [...ALL_LANGUAGE_IDS],
        defaultLanguage: 'python'
    });

    useEffect(() => {
        if (user?.role === 'trainer' && !user?.canManageExams) {
            navigate('/trainer/exams', { replace: true });
        }
    }, [user?.role, user?.canManageExams, navigate]);

    useEffect(() => {
        if (!token || !user) return;
        if ((['super_admin', 'ops_admin', 'ast_ops_admin', 'college_admin'].includes(user.role) || user.role === 'trainer') && !isEditing) {
            axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/colleges`, { headers: { Authorization: `Bearer ${token}` } })
                .then(res => setColleges(res.data.data))
                .catch(() => { });
        }
    }, [token, user, isEditing]);

    useEffect(() => { if (!examData.collegeId) return; setLoadingCourses(true); axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/colleges/${examData.collegeId}/courses`, { headers: { Authorization: `Bearer ${token}` } }).then(res => { setCourses(res.data.data); setLoadingCourses(false); }).catch(() => setLoadingCourses(false)); }, [examData.collegeId, token]);

    // Fetch batches when collegeId changes
    useEffect(() => {
        if (!examData.collegeId || !token) { setAvailableBatches([]); return; }
        setLoadingBatches(true);
        axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/colleges/${examData.collegeId}/batches`, { headers: { Authorization: `Bearer ${token}` } })
            .then(res => setAvailableBatches(res.data.data || []))
            .catch(() => setAvailableBatches([]))
            .finally(() => setLoadingBatches(false));
    }, [examData.collegeId, token]);

    // Auto-fetch Course Question Bank Modules summary when Course changes
    useEffect(() => {
        if (!examData.courseId || !token) {
            setCourseBankModules([]);
            return;
        }
        let cancelled = false;
        setLoadingCourseModules(true);
        const params = examData.collegeId ? `?collegeId=${examData.collegeId}` : '';
        axios
            .get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/question-bank/course-modules/${examData.courseId}${params}`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then((res) => {
                if (!cancelled && res.data?.success) {
                    setCourseBankModules(res.data.data?.modules || []);
                }
            })
            .catch(() => {
                if (!cancelled) setCourseBankModules([]);
            })
            .finally(() => {
                if (!cancelled) setLoadingCourseModules(false);
            });
        return () => {
            cancelled = true;
        };
    }, [examData.courseId, examData.collegeId, token]);

    // Data load for editing
    useEffect(() => {
        if (!isEditing || !token) return;
        const loadExam = async () => {
            try {
                const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/exams/${id}`, { headers: { Authorization: `Bearer ${token}` } });
                const { exam, questions: fetchedQs } = res.data.data;

                // If admin or trainer, fetch colleges so the select isn't empty
                if (['super_admin', 'ops_admin', 'ast_ops_admin', 'college_admin', 'trainer'].includes(user?.role)) {
                    const cRes = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/colleges`, { headers: { Authorization: `Bearer ${token}` } });
                    setColleges(cRes.data.data);
                }

                setExamData({
                    title: exam.title,
                    collegeId: exam.collegeId,
                    courseId: exam.courseId,
                    department: exam.department || '',
                    duration: exam.duration,
                    totalMarks: exam.totalMarks,
                    passingPercentage: exam.passingPercentage || 40,
                    instructions: exam.instructions || '',
                    scheduledDate: exam.scheduledDate ? new Date(exam.scheduledDate).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16),
                    expiryDate: exam.expiryDate ? new Date(exam.expiryDate).toISOString().slice(0, 16) : '',
                    sections: exam.sections || [],
                    questionBankBlueprint: exam.questionBankBlueprint || null,
                    dynamicBankPaper: {
                        enabled: false,
                        mcqMode: 'fixed',
                        codingMode: 'fixed',
                        sourceCollegeId: '',
                        sourceCourseId: '',
                        sourceCourseName: '',
                        selectedModules: [],
                        objectiveCategories: ['sca', 'mca', 'fib', 'numeric', 'true_false'],
                        difficulty: '',
                        mcqCount: 10,
                        mcqMarks: 2,
                        codingCount: 1,
                        codingMarks: 10,
                        ...(exam.dynamicBankPaper || {})
                    },
                    settings: {
                        shuffleQuestions: true, showResultImmediately: true, allowReview: true, 
                        collectEmail: true, collectMobile: true, collectDepartment: true, enableCertificate: false, enableSections: false, enableNegativeMarking: false, negativeMarkValue: 0.25, randomizeQuestions: false, randomQuestionCount: 0,
                        requireWebcam: false, requireMic: false, requireScreenshare: false,
                        allowDownloadMarksheet: true, allowDownloadResponseMatrix: true, allowDownloadQuestionPaper: true,
                        allowSkip: false,
                        ...(exam.settings || {})
                    }
                });
                // Pre-select targeted batches when editing
                if (exam.batches && exam.batches.length > 0) {
                    setSelectedBatches(exam.batches.map(b => (b && typeof b === 'object') ? b._id || b : b));
                }

                if (fetchedQs && fetchedQs.length > 0) {
                    setQuestions(fetchedQs.map(q => ({
                        id: q._id,
                        type: q.type,
                        text: q.text,
                        options: q.options?.choices?.map(c => c.text) || [],
                        correctAnswer: q.type === 'multiple_correct' ? '' : q.correctAnswerText || (q.options?.choices?.find(c => c.isCorrect)?.text || ''),
                        correctAnswers: q.type === 'multiple_correct' ? q.options?.choices?.filter(c => c.isCorrect).map(c => c.text) : [],
                        marks: q.points,
                        sectionIndex: q.sectionIndex || 0,
                        sourceBankId: q.sourceBankId || null,
                        sourceCourseId: q.sourceCourseId || null,
                        sourceModuleNumber: q.sourceModuleNumber || null,
                        sourceModuleName: q.sourceModuleName || '',
                        ...(q.type === 'coding' ? { codingDetails: { ...createDefaultCodingDetails(), ...(q.codingDetails || {}) } } : {})
                    })));
                }
            } catch (error) {
                console.error('Load exam error:', error);
                setAlertState({
                    open: true,
                    title: 'Load Failed',
                    message: 'Technical difficulties loading the assessment. Redirecting...',
                    type: 'error'
                });
                setTimeout(() => navigate(redirectPath), 2000);
            }
        };
        loadExam();
    }, [isEditing, id, token, navigate, user, redirectPath]);

    const getActiveQuestionsForPublish = () => {
        const dbp = examData.dynamicBankPaper || {};
        const mcqMode = dbp.mcqMode || 'fixed';
        const codingMode = dbp.codingMode || 'fixed';
        const mcqs = questions.filter((q) => q.type !== 'coding');
        const codings = questions.filter((q) => q.type === 'coding');
        // Exclude untouched blank MCQ placeholder when exam has Coding OR MCQ is random/none
        const isOnlyBlankMcq =
            (codings.length > 0 || mcqMode !== 'fixed' || codingMode === 'random') &&
            mcqs.length === 1 &&
            !mcqs[0].text.trim() &&
            !mcqs[0].correctAnswer &&
            (!mcqs[0].correctAnswers || mcqs[0].correctAnswers.length === 0);
        const effectiveMcqs = mcqMode === 'fixed' ? (isOnlyBlankMcq ? [] : mcqs) : [];
        const effectiveCodings = codingMode === 'fixed' ? codings : [];
        return { effectiveMcqs, codings: effectiveCodings, combined: [...effectiveMcqs, ...effectiveCodings], mcqMode, codingMode };
    };

    const getComputedExamTotals = () => {
        const { effectiveMcqs, codings, mcqMode, codingMode } = getActiveQuestionsForPublish();
        const dbp = examData.dynamicBankPaper || {};
        const mcqTotalQs = mcqMode === 'random' ? Math.max(0, Number(dbp.mcqCount) || 0) : effectiveMcqs.length;
        const mcqTotalMarks =
            mcqMode === 'random'
                ? mcqTotalQs * Math.max(1, Number(dbp.mcqMarks) || 2)
                : effectiveMcqs.reduce((s, q) => s + (parseInt(q.marks) || 0), 0);
        const codingTotalQs = codingMode === 'random' ? Math.max(0, Number(dbp.codingCount) || 0) : codings.length;
        const codingTotalMarks =
            codingMode === 'random'
                ? codingTotalQs * Math.max(1, Number(dbp.codingMarks) || 10)
                : codings.reduce((s, q) => s + (parseInt(q.marks) || 0), 0);
        return {
            mcqMode,
            codingMode,
            mcqTotalQs,
            mcqTotalMarks,
            codingTotalQs,
            codingTotalMarks,
            totalQs: mcqTotalQs + codingTotalQs,
            totalMarks: mcqTotalMarks + codingTotalMarks
        };
    };

    const validateAll = () => {
        const errs = [];
        if (!examData.title.trim()) errs.push('Exam title is required');
        if (!examData.collegeId) errs.push('Select a college');
        if (!examData.courseId) errs.push('Select a course');
        if (selectedBatches.length === 0) errs.push('Select at least one target batch');
        
        // Date validation
        const startDate = new Date(examData.scheduledDate);
        const endDate = examData.expiryDate ? new Date(examData.expiryDate) : null;
        
        if (endDate && endDate <= startDate) {
            errs.push('Expiry date must be set after the scheduled start time');
        }
        if (!examData.passingPercentage || parseInt(examData.passingPercentage) <= 0 || parseInt(examData.passingPercentage) > 100) errs.push('Passing percentage must be between 1 and 100');

        const { effectiveMcqs, codings, mcqMode, codingMode } = getActiveQuestionsForPublish();
        const totals = getComputedExamTotals();
        if (totals.totalQs === 0) {
            errs.push('Add at least one fixed question or set a Random question count (> 0) before publishing');
        }
        if (mcqMode === 'random' && totals.mcqTotalQs === 0) {
            errs.push('MCQ section is set to Random — enter at least 1 MCQ question count');
        }
        if (codingMode === 'random' && totals.codingTotalQs === 0) {
            errs.push('Coding section is set to Random — enter at least 1 Coding question count');
        }

        effectiveMcqs.forEach((q, i) => {
            if (!q.text.trim()) errs.push(`MCQ Q${i + 1}: Question text is required`);
            if (q.type === 'single_correct') { if (q.options.some(o => !o.trim())) errs.push(`MCQ Q${i + 1}: All options must be filled`); if (!q.correctAnswer) errs.push(`MCQ Q${i + 1}: Select the correct answer`); }
            if (q.type === 'multiple_correct') { if (q.options.some(o => !o.trim())) errs.push(`MCQ Q${i + 1}: All options must be filled`); if (!q.correctAnswers?.length) errs.push(`MCQ Q${i + 1}: Select at least one correct answer`); }
            if (q.type === 'true_false' && !q.correctAnswer) errs.push(`MCQ Q${i + 1}: Select True or False`);
            if (q.type === 'fill_blank' && !q.correctAnswer.trim()) errs.push(`MCQ Q${i + 1}: Enter the correct answer`);
            if (q.type === 'numeric' && q.correctAnswer === '') errs.push(`MCQ Q${i + 1}: Enter the numeric answer`);
        });

        codings.forEach((q, i) => {
            const label = q.codingDetails?.title?.trim() || `Coding Q${i + 1}`;
            if (!q.text.trim()) errs.push(`${label}: Problem Description is required`);
            const validCases = (q.codingDetails?.testCases || []).filter(tc => String(tc.expectedOutput ?? '').trim() !== '');
            if (validCases.length === 0) errs.push(`${label}: Add at least one Public or Private test case with expected output`);
            if (q.codingDetails?.languageMode === 'specific' && (!q.codingDetails?.allowedLanguages || q.codingDetails.allowedLanguages.length === 0)) {
                errs.push(`${label}: Select at least one allowed programming language`);
            }
        });

        setValidationErrors(errs);
        return errs.length === 0;
    };

    const handlePublish = async () => {
        if (!validateAll()) { 
            setAlertState({
                open: true,
                title: 'Validation Issues',
                message: 'Please resolve the highlighted errors before publishing your assessment.',
                type: 'error'
            });
            return; 
        }
        setSubmitting(true);
        try {
            const { effectiveMcqs, codings, combined } = getActiveQuestionsForPublish();
            const totals = getComputedExamTotals();
            const calculatedTotal = totals.totalMarks;

            // Keep MCQ & Coding as cleanly separated exam sections when both exist
            let finalSections = Array.isArray(examData.sections) ? [...examData.sections] : [];
            let finalSettings = { ...(examData.settings || {}) };
            let codingSectionIdx = 0;

            if (totals.mcqTotalQs > 0 && totals.codingTotalQs > 0) {
                finalSettings.enableSections = true;
                if (finalSections.length === 0) {
                    finalSections = [
                        { name: 'MCQ Section', description: 'Objective & Multiple Choice Questions', order: 0 },
                        { name: 'Coding Section', description: 'Programming & Problem Solving', order: 1 }
                    ];
                    codingSectionIdx = 1;
                } else {
                    const existingCodeIdx = finalSections.findIndex((s) => /coding/i.test(s.name || ''));
                    if (existingCodeIdx >= 0) {
                        codingSectionIdx = existingCodeIdx;
                    } else {
                        codingSectionIdx = finalSections.length;
                        finalSections.push({
                            name: 'Coding Section',
                            description: 'Programming & Problem Solving',
                            order: codingSectionIdx
                        });
                    }
                }
            }

            const payload = { 
                ...examData, 
                sections: finalSections,
                settings: finalSettings,
                questionBankBlueprint: examData.questionBankBlueprint || undefined,
                dynamicBankPaper: examData.dynamicBankPaper || undefined,
                batches: selectedBatches, 
                totalMarks: calculatedTotal, 
                questions: combined.map(q => ({ 
                    _id: typeof q.id === 'string' && q.id.length === 24 ? q.id : undefined,
                    type: q.type, 
                    text: q.text, 
                    options: q.options, 
                    correctAnswer: q.type === 'multiple_correct' ? JSON.stringify(q.correctAnswers) : q.correctAnswer, 
                    marks: q.marks,
                    sectionIndex: q.type === 'coding' && effectiveMcqs.length > 0 ? codingSectionIdx : (q.sectionIndex || 0),
                    sourceBankId: q.sourceBankId || null,
                    sourceCourseId: q.sourceCourseId || null,
                    sourceModuleNumber: q.sourceModuleNumber || null,
                    sourceModuleName: q.sourceModuleName || '',
                    ...(q.type === 'coding' ? { codingDetails: q.codingDetails } : {})
                })) 
            };

            if (isEditing) {
                await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/exams/${id}`, payload, { headers: { Authorization: `Bearer ${token}` } });
                setAlertState({ open: true, title: 'Success', message: 'Exam configuration updated successfully!', type: 'success' });
            } else {
                await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/exams`, payload, { headers: { Authorization: `Bearer ${token}` } });
                setAlertState({ open: true, title: 'Exam Created', message: 'Your assessment has been published and is ready for use.', type: 'success' });
            }
            setTimeout(() => navigate(redirectPath), 1500);
        } catch (error) { 
            setAlertState({ 
                open: true, 
                title: 'Operation Failed', 
                message: error.response?.data?.error || `Failed to ${isEditing ? 'update' : 'create'} exam`, 
                type: 'error' 
            }); 
        } finally { setSubmitting(false); }
    };

    const handleAIUpload = async (file) => {
        setShowAIOptions(false);
        setSubmitting(true);
        try {
            const formData = new FormData();
            formData.append('document', file);
            
            const res = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/exams/parse-document`, formData, {
                headers: { 
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            
            const extractedQs = res.data.data.map(q => ({
                ...q,
                id: Date.now() + Math.random(),
                marks: q.marks || 5
            }));
            
            setQuestions([...questions, ...extractedQs]);
            setAlertState({
                open: true,
                title: 'AI Magic Success!',
                message: `Extracted ${extractedQs.length} questions from your document. Please review and refine them.`,
                type: 'success'
            });
        } catch (error) {
            setAlertState({
                open: true,
                title: 'AI Processing Failed',
                message: error.response?.data?.error || 'Could not parse the document correctly. Please try a clearer file or add questions manually.',
                type: 'error'
            });
        } finally {
            setSubmitting(false);
        }
    };

    const mcqQuestions = questions.filter((q) => q.type !== 'coding');
    const codingQuestions = questions.filter((q) => q.type === 'coding');

    const addQuestion = (type = 'single_correct') => setQuestions([...questions, getDefaultQuestion(type, defaultCodingPolicy)]);

    const addCodingQuestionFromStudio = (preset = null) => {
        const base = getDefaultQuestion('coding', defaultCodingPolicy);
        if (preset) {
            base.text = preset.text;
            base.marks = 10;
            base.codingDetails = {
                ...base.codingDetails,
                title: preset.title,
                constraints: preset.constraints,
                inputFormat: preset.inputFormat,
                outputFormat: preset.outputFormat,
                example: preset.example,
                explanation: preset.explanation,
                starterCodes: { ...DEFAULT_STARTER_CODES, ...preset.starterCodes },
                solutionCodes: { ...(preset.solutionCodes || {}) },
                testCases: preset.testCases.map((tc) => ({ ...tc }))
            };
        }
        setQuestions((prev) => [...prev, base]);
        return base;
    };

    const removeCodingQuestion = (idToRemove) => {
        setQuestions((prev) => prev.filter((q) => q.id !== idToRemove));
    };

    const duplicateCodingQuestion = (idToDup) => {
        const found = questions.find((q) => q.id === idToDup);
        if (!found) return;
        const clone = {
            ...found,
            id: Date.now() + Math.random(),
            codingDetails: {
                ...(found.codingDetails || createDefaultCodingDetails(defaultCodingPolicy)),
                title: `${found.codingDetails?.title || 'Coding Problem'} (Copy)`,
                starterCodes: { ...(found.codingDetails?.starterCodes || {}) },
                solutionCodes: { ...(found.codingDetails?.solutionCodes || {}) },
                testCases: (found.codingDetails?.testCases || []).map((tc) => ({ ...tc }))
            }
        };
        setQuestions((prev) => [...prev, clone]);
    };

    const handleImportCodingQuestions = (importedList, replaceExisting) => {
        setQuestions((prev) => {
            const keptMcqs = prev.filter((q) => q.type !== 'coding');
            const keptCoding = replaceExisting ? [] : prev.filter((q) => q.type === 'coding');
            return [...keptMcqs, ...keptCoding, ...importedList];
        });
    };

    const applyCodingPolicyToAll = (policy) => {
        setQuestions((prev) =>
            prev.map((q) => {
                if (q.type !== 'coding') return q;
                const nextAllowed = policy.languageMode === 'all' ? [...ALL_LANGUAGE_IDS] : [...policy.allowedLanguages];
                const nextDefault = nextAllowed.includes(policy.defaultLanguage) ? policy.defaultLanguage : nextAllowed[0];
                return {
                    ...q,
                    codingDetails: {
                        ...(q.codingDetails || createDefaultCodingDetails()),
                        languageMode: policy.languageMode,
                        allowedLanguages: nextAllowed,
                        defaultLanguage: nextDefault,
                        language: nextDefault
                    }
                };
            })
        );
    };
    const removeQuestion = (id) => { if (questions.length > 1) setQuestions(questions.filter(q => q.id !== id)); };
    const handleQuestionChange = (id, field, value) => {
        if (field === null) setQuestions(questions.map(q => q.id === id ? value : q));
        else setQuestions(questions.map(q => q.id === id ? { ...q, [field]: value } : q));
    };

    const handleDownloadTemplate = async (e) => {
        if (e) e.preventDefault();
        try {
            const res = await axios.get(
                `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/exams/bulk-import/template`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                    responseType: 'blob'
                }
            );
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const a = document.createElement('a');
            a.href = url;
            a.setAttribute('download', 'bulk_import_template.xlsx');
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Download template error:', error);
            setAlertState({
                open: true,
                title: 'Download Failed',
                message: 'Failed to download the template file. Please try again.',
                type: 'error'
            });
        }
    };

    const handleBulkImport = async () => {
        if (!bulkImport.file) return;
        setBulkImport(prev => ({ ...prev, loading: true, result: null }));
        try {
            const formData = new FormData();
            formData.append('file', bulkImport.file);
            formData.append('overwrite', overwriteQuestions);
            
            if (isEditing) {
                formData.append('examId', id); // id from useParams (edit mode)
                const res = await axios.post(
                    `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/exams/bulk-import`,
                    formData,
                    { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' } }
                );
                setBulkImport(prev => ({ ...prev, loading: false, result: res.data }));
                // Refresh questions list
                const examRes = await axios.get(
                    `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/exams/${id}`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                const fetchedQs = examRes.data.data.questions;
                if (fetchedQs?.length > 0) {
                    setQuestions(fetchedQs.map(q => ({
                        id: q._id,
                        type: q.type,
                        text: q.text,
                        options: q.options?.choices?.map(c => c.text) || [],
                        correctAnswer: q.type === 'multiple_correct' ? '' : q.correctAnswerText || (q.options?.choices?.find(c => c.isCorrect)?.text || ''),
                        correctAnswers: q.type === 'multiple_correct' ? q.options?.choices?.filter(c => c.isCorrect).map(c => c.text) : [],
                        marks: q.points,
                        sectionIndex: q.sectionIndex || 0
                    })));
                } else {
                    setQuestions([getDefaultQuestion()]);
                }
            } else {
                // Parsing in Create mode (and returning questions as JSON)
                const res = await axios.post(
                    `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/exams/bulk-import/parse`,
                    formData,
                    { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' } }
                );
                
                if (res.data.success) {
                    const parsedQs = res.data.data || [];
                    let currentSections = [...(examData.sections || [])];
                    const mappedParsedQs = parsedQs.map(q => {
                        const sName = q.sectionName || 'General';
                        let sIdx = currentSections.findIndex(s => s.name.toLowerCase() === sName.toLowerCase());
                        if (sIdx === -1) {
                            currentSections.push({ name: sName, description: `${sName} Section`, order: currentSections.length });
                            sIdx = currentSections.length - 1;
                        }
                        return {
                            id: q.id,
                            type: q.type,
                            text: q.text,
                            options: q.options,
                            correctAnswer: q.correctAnswer,
                            correctAnswers: q.correctAnswers,
                            marks: q.marks,
                            sectionIndex: sIdx
                        };
                    });
                    
                    setExamData(prev => ({ ...prev, sections: currentSections }));
                    
                    const finalQuestions = (overwriteQuestions || (questions.length === 1 && !questions[0].text.trim() && !questions[0].correctAnswer)) 
                        ? mappedParsedQs 
                        : [...questions, ...mappedParsedQs];
                    
                    setQuestions(finalQuestions);
                    setBulkImport(prev => ({ 
                        ...prev, 
                        loading: false, 
                        result: { 
                            success: true, 
                            imported: parsedQs.length, 
                            errors: res.data.errors 
                        } 
                    }));
                    
                    // Close the modal after a short delay if no errors
                    if (!res.data.errors || res.data.errors.length === 0) {
                        setTimeout(() => {
                            setBulkImport(prev => ({ ...prev, open: false, file: null, result: null }));
                        }, 1500);
                    }
                } else {
                    setBulkImport(prev => ({ ...prev, loading: false, result: { success: false, error: res.data.error || 'Import failed' } }));
                }
            }
        } catch (error) {
            setBulkImport(prev => ({ ...prev, loading: false, result: { success: false, error: error.response?.data?.error || 'Import failed' } }));
        }
    };

    const openBankConnector = (defaultMode = 'include') => {
        setBankDefaultProgMode(defaultMode);
        setBankOpen(true);
    };

    const handleBankConnectorImport = (mappedQs, meta = {}) => {
        if (!Array.isArray(mappedQs) || mappedQs.length === 0) return;

        // Sync exam courseId and save Question Bank Paper Blueprint tracking
        setExamData((prev) => ({
            ...prev,
            courseId: prev.courseId || meta.courseId || '',
            questionBankBlueprint: meta.blueprint || prev.questionBankBlueprint
        }));

        const addedObjCount = mappedQs.filter((q) => q.type !== 'coding').length;
        const addedCodeCount = mappedQs.filter((q) => q.type === 'coding').length;
        const addedMarks = mappedQs.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);

        setQuestions((prev) => {
            if (meta.replaceExisting) {
                if (meta.programmingMode === 'only') {
                    return [...prev.filter((q) => q.type !== 'coding'), ...mappedQs];
                }
                if (meta.programmingMode === 'exclude') {
                    return [...mappedQs, ...prev.filter((q) => q.type === 'coding')];
                }
                return mappedQs;
            }

            // Strip untouched blank default MCQ placeholder automatically
            const isOnlyBlankMcq =
                prev.length === 1 &&
                prev[0].type !== 'coding' &&
                !prev[0].text.trim() &&
                !prev[0].correctAnswer &&
                (!prev[0].correctAnswers || prev[0].correctAnswers.length === 0);

            const base = isOnlyBlankMcq ? [] : prev;
            return [...base, ...mappedQs];
        });

        const parts = [];
        if (addedObjCount > 0) parts.push(`${addedObjCount} MCQ/Objective`);
        if (addedCodeCount > 0) parts.push(`${addedCodeCount} Coding`);
        const modeLabel = meta.blueprint?.generationMode === 'random' ? 'Randomly generated' : 'Imported';
        setAlertState({
            open: true,
            title: 'Question Bank Paper Ready',
            message: `${modeLabel} ${parts.join(' + ')} (${addedMarks} Marks total) and saved blueprint tracking.`,
            type: 'success'
        });
    };

    return (
        <div className={`${step === 3 ? 'max-w-6xl' : 'max-w-5xl'} mx-auto px-2 sm:px-4 py-2 space-y-6 pb-12 transition-all duration-200`}>
            {/* Header + Clickable 4-Step Section Stepper */}
            <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">{isEditing ? 'Edit Exam' : 'Create New Exam'}</h1>
                        <p className="text-sm text-slate-500 mt-1">
                            Step {step} of 4 —{' '}
                            {step === 1
                                ? 'Basic Details'
                                : step === 2
                                  ? 'MCQ & Objective Section'
                                  : step === 3
                                    ? 'Coding Section Studio (Separate Page)'
                                    : 'Settings & Publish'}
                        </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4].map(s => (
                            <div
                                key={s}
                                className={`w-8 h-1.5 rounded-full transition-colors ${step >= s ? 'bg-[#5899B5]' : 'bg-slate-200'}`}
                            />
                        ))}
                    </div>
                </div>

                {/* Section Navigation Tabs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-white p-1.5 rounded-xl border border-slate-200">
                    {[
                        { num: 1, label: '1. Basic Details' },
                        { num: 2, label: `2. MCQ Section (${mcqQuestions.length})` },
                        { num: 3, label: `3. Coding Section (${codingQuestions.length})`, isCoding: true },
                        { num: 4, label: '4. Settings & Publish' }
                    ].map((tab) => (
                        <button
                            key={tab.num}
                            type="button"
                            onClick={() => setStep(tab.num)}
                            className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                                step === tab.num
                                    ? 'bg-[#5899B5] text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#3D7690]'
                            }`}
                        >
                            {tab.isCoding && <Code2 size={13} />}
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Step 1: Details */}
            {step === 1 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
                    <div>
                        <h3 className="text-lg font-bold text-slate-900">Exam Details</h3>
                        <p className="text-xs text-slate-500 mt-1">Configure your assessment basics, target batches, schedule, and optionally pull questions directly from your Course Question Bank.</p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Exam Title *</label>
                        <input
                            className="w-full h-11 px-4 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-900 focus:bg-white focus:border-[#5899B5]"
                            placeholder="e.g. Python Programming — Final Assessment 2026"
                            value={examData.title}
                            onChange={(e) => setExamData({ ...examData, title: e.target.value })}
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">College *</label>
                            <select
                                disabled={!!effectiveCollegeId || user?.role === 'college_admin'}
                                className="w-full h-11 px-4 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:bg-white focus:border-[#5899B5] disabled:opacity-65"
                                value={examData.collegeId}
                                onChange={(e) => {
                                    setExamData({ ...examData, collegeId: e.target.value, courseId: '' });
                                    setSelectedBatches([]);
                                }}
                            >
                                <option value="">Select college</option>
                                {colleges.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">Course *</label>
                            <select
                                disabled={!examData.collegeId || loadingCourses}
                                className="w-full h-11 px-4 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:bg-white focus:border-[#5899B5] disabled:opacity-65"
                                value={examData.courseId}
                                onChange={(e) => {
                                    setExamData({ ...examData, courseId: e.target.value });
                                    setSelectedBatches([]);
                                }}
                            >
                                <option value="">
                                    {loadingCourses ? 'Loading courses...' : courses.length === 0 ? 'No courses found for college' : 'Select course'}
                                </option>
                                {courses.map(c => (
                                    <option key={c._id} value={c._id}>
                                        {c.name} {c.code ? `(${c.code})` : ''} — {c.modulesCount || 5} Modules
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Direct Question Bank Connection Panel (Always available — works with specific Course/Modules OR Random across entire bank) */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-start gap-3">
                                <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 text-[#3D7690] flex items-center justify-center shrink-0">
                                    <Database size={17} />
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-slate-900">
                                        Schedule Paper from Question Bank (Manual or Random)
                                    </p>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        {examData.courseId
                                            ? loadingCourseModules
                                                ? 'Checking modules in Question Bank...'
                                                : `${courseBankModules.length} module(s) detected • ${courseBankModules.reduce((s, m) => s + (m.objectiveCount || 0), 0)} Objective & ${courseBankModules.reduce((s, m) => s + (m.codingCount || 0), 0)} Programming questions available`
                                            : 'Pick Course & Modules, set MCQ/Coding counts & marks, or auto-generate randomly from the entire Question Bank.'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => openBankConnector('include')}
                                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold transition cursor-pointer"
                                >
                                    <Database size={14} />
                                    Schedule from Question Bank
                                </button>
                            </div>
                        </div>

                        {examData.questionBankBlueprint?.connected && (
                            <div className="flex flex-wrap items-center gap-2 px-3.5 py-2.5 rounded-lg bg-white border border-emerald-200 text-xs text-slate-700">
                                <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                                <span className="font-semibold text-emerald-800">
                                    Bank Blueprint Tracked ({examData.questionBankBlueprint.generationMode === 'random' ? 'Random' : 'Manual'}):
                                </span>
                                <span>{examData.questionBankBlueprint.sourceCourseName || 'All Courses'}</span>
                                {Array.isArray(examData.questionBankBlueprint.selectedModules) &&
                                    examData.questionBankBlueprint.selectedModules.length > 0 && (
                                        <span className="text-slate-500">
                                            • Modules {examData.questionBankBlueprint.selectedModules.join(', ')}
                                        </span>
                                    )}
                                <span className="text-slate-500">
                                    • {examData.questionBankBlueprint.mcqCount || 0} MCQ
                                    {examData.questionBankBlueprint.mcqMarks ? ` (${examData.questionBankBlueprint.mcqMarks}m each)` : ''}
                                    {' + '}
                                    {examData.questionBankBlueprint.codingCount || 0} Coding
                                    {examData.questionBankBlueprint.codingMarks ? ` (${examData.questionBankBlueprint.codingMarks}m each)` : ''}
                                </span>
                            </div>
                        )}

                        {examData.courseId && courseBankModules.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-200/80">
                                {courseBankModules.map((m) => (
                                    <span
                                        key={m.moduleNumber}
                                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700"
                                    >
                                        <Layers size={11} className="text-[#5899B5]" />
                                        <span>{m.label}</span>
                                        <span className="text-slate-400 font-mono">
                                            ({m.questionCount} Qs{m.codingCount > 0 ? ` · ${m.codingCount} Code` : ''})
                                        </span>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Per-Section Fixed vs Per-Student Random Paper Controls (MCQs Random + Coding Fixed, Vice Versa, Both Random, or Both Fixed) */}
                    <PaperSectionModeCard
                        value={examData.dynamicBankPaper || {}}
                        onChange={(nextDbp) => setExamData((prev) => ({ ...prev, dynamicBankPaper: nextDbp }))}
                        token={token}
                        colleges={colleges}
                        lockCollege={!!effectiveCollegeId || user?.role === 'college_admin'}
                        defaultCollegeId={examData.collegeId}
                        defaultCourseId={examData.courseId}
                        fixedMcqCount={getActiveQuestionsForPublish().effectiveMcqs.length}
                        fixedMcqMarks={getActiveQuestionsForPublish().effectiveMcqs.reduce((s, q) => s + (parseInt(q.marks) || 0), 0)}
                        fixedCodingCount={codingQuestions.length}
                        fixedCodingMarks={codingQuestions.reduce((s, q) => s + (parseInt(q.marks) || 0), 0)}
                        allowHalfMcqMarks={false}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">Department</label>
                            <input
                                className="w-full h-11 px-4 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:bg-white focus:border-[#5899B5]"
                                placeholder="e.g. CS"
                                value={examData.department}
                                onChange={(e) => setExamData({ ...examData, department: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">Duration (minutes)</label>
                            <div className="relative">
                                <Clock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="number"
                                    className="w-full h-11 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:bg-white focus:border-[#5899B5]"
                                    value={examData.duration}
                                    onChange={(e) => setExamData({ ...examData, duration: e.target.value })}
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">Total Marks</label>
                            <div className="relative">
                                <Target size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="number"
                                    readOnly
                                    className="w-full h-11 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-lg text-sm cursor-not-allowed text-slate-500"
                                    value={getComputedExamTotals().totalMarks}
                                />
                            </div>
                            <p className="text-xs text-slate-400 mt-1.5">Calculated automatically</p>
                        </div>
                    </div>

                    {/* Target Batches Multi-Select */}
                    <div className="pt-5 border-t border-slate-100">
                        <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-2">
                            <Users size={15} className="text-[#5899B5]" /> Target Batches *
                        </label>
                        <p className="text-xs text-slate-400 mb-3.5">Select batches that this exam targets. Each batch will receive a unique access key.</p>
                        {!examData.collegeId ? (
                            <p className="text-xs text-slate-400 italic">Select a college first to load batches.</p>
                        ) : loadingBatches ? (
                            <div className="flex items-center gap-2 py-4"><Loader2 size={16} className="animate-spin text-[#5899B5]" /><span className="text-xs text-slate-400">Loading batches...</span></div>
                        ) : (() => {
                            const filteredBatches = examData.courseId ? availableBatches.filter(b => {
                                const bCourseId = (b.courseId && typeof b.courseId === 'object') ? b.courseId._id : b.courseId;
                                return bCourseId?.toString() === examData.courseId;
                            }) : availableBatches;
                            return filteredBatches.length === 0 ? (
                                <div className="py-5 text-center border-2 border-dashed border-slate-200 rounded-xl">
                                    <Users size={24} className="text-slate-200 mx-auto mb-2" />
                                    <p className="text-xs text-slate-400">No batches found for this college{examData.courseId ? ' & course' : ''}. Create batches first.</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                    {filteredBatches.map(batch => {
                                        const batchId = batch._id;
                                        const isChecked = selectedBatches.includes(batchId);
                                        return (
                                            <label key={batchId}
                                                className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                                                    isChecked ? 'bg-sky-50 border-[#5899B5]' : 'bg-white border-slate-200 hover:border-slate-300'
                                                }`}
                                            >
                                                <input type="checkbox" checked={isChecked}
                                                    onChange={() => setSelectedBatches(prev => isChecked ? prev.filter(id => id !== batchId) : [...prev, batchId])}
                                                    className="w-4 h-4 rounded accent-[#5899B5]" />
                                                <div className="min-w-0">
                                                    <p className="text-sm font-medium text-slate-800 truncate">{batch.batchName}</p>
                                                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{batch.department} · {batch.courseId?.name || ''}</p>
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>
                            );
                        })()}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Instructions</label>
                        <textarea
                            className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:bg-white focus:border-[#5899B5] min-h-[110px]"
                            placeholder="Enter exam instructions for students..."
                            value={examData.instructions}
                            onChange={(e) => setExamData({ ...examData, instructions: e.target.value })}
                        />
                    </div>
                    
                    <div className="pt-5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2"><Clock size={14} className="text-[#5899B5]" /> Scheduled Start *</label>
                            <input type="datetime-local" className="w-full h-11 px-4 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:bg-white focus:border-[#5899B5]" value={examData.scheduledDate} onChange={(e) => setExamData({ ...examData, scheduledDate: e.target.value })} />
                            <p className="text-[11px] text-slate-400 mt-1.5">When students can first begin entering the access key.</p>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2"><AlertCircle size={14} className="text-amber-500" /> Expiry Date & Time (Optional)</label>
                            <input type="datetime-local" className="w-full h-11 px-4 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:bg-white focus:border-[#5899B5]" value={examData.expiryDate} onChange={(e) => setExamData({ ...examData, expiryDate: e.target.value })} />
                            <p className="text-[11px] text-slate-400 mt-1.5">Leave blank for manual session termination by trainer.</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Step 2: MCQ & Objective Section */}
            {step === 2 && (
                <div className="space-y-5">
                    <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4 bg-white rounded-2xl border border-slate-200 p-6">
                        <div>
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5899B5]">
                                Section A • Objective Assessment
                            </span>
                            <h3 className="text-lg font-bold text-slate-900 mt-0.5">MCQ &amp; Objective Questions</h3>
                            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                                {mcqQuestions.length} MCQ/objective question{mcqQuestions.length !== 1 ? 's' : ''} added • Connect your Question Bank by Course, Modules &amp; Programming rules.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <button 
                                onClick={() => setShowAIOptions(true)} 
                                className="flex items-center gap-2 px-3.5 py-2.5 border border-slate-200 bg-white text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 transition-all cursor-pointer"
                            >
                                <Bot size={15} className="text-[#5899B5]" /> AI OCR
                            </button>
                            <button
                                onClick={() => setBulkImport(prev => ({ ...prev, open: true, result: null, file: null }))}
                                className="flex items-center gap-2 px-3.5 py-2.5 border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-lg hover:bg-emerald-100 transition-all cursor-pointer"
                            >
                                <FileSpreadsheet size={15} /> Excel Import
                            </button>
                            <button
                                type="button"
                                onClick={() => openBankConnector('include')}
                                className="flex items-center gap-2 px-3.5 py-2.5 border border-[#5899B5]/50 bg-sky-50 text-[#3D7690] text-xs font-semibold rounded-lg hover:bg-sky-100 transition-all cursor-pointer"
                            >
                                <Database size={15} /> From Question Bank
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    if (codingQuestions.length === 0) addCodingQuestionFromStudio(null);
                                    setStep(3);
                                }}
                                className="flex items-center gap-2 px-3.5 py-2.5 border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-lg transition-all cursor-pointer"
                            >
                                <Code2 size={15} className="text-[#3D7690]" /> Coding ({codingQuestions.length})
                            </button>
                            <button onClick={() => addQuestion('single_correct')} className="flex items-center gap-2 px-4 py-2.5 bg-[#5899B5] text-white text-xs font-semibold rounded-lg hover:bg-[#3D7690] cursor-pointer"><Plus size={15} /> Add MCQ</button>
                        </div>
                    </div>

                    {mcqQuestions.length === 0 ? (
                        <div className="bg-white rounded-xl border-2 border-dashed border-slate-200 p-10 text-center space-y-3">
                            <p className="text-sm font-medium text-slate-700">No MCQ questions in this exam</p>
                            <p className="text-xs text-slate-500">
                                You can publish a Coding-only exam or add objective MCQ questions here.
                            </p>
                            <button
                                type="button"
                                onClick={() => addQuestion('single_correct')}
                                className="px-4 py-2 rounded-lg bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold cursor-pointer"
                            >
                                + Add First MCQ Question
                            </button>
                        </div>
                    ) : (
                        mcqQuestions.map((q, i) => (
                            <QuestionEditor 
                                key={q.id} 
                                question={q} 
                                index={i} 
                                onChange={handleQuestionChange} 
                                onRemove={(idToRm) => {
                                    if (mcqQuestions.length > 1 || codingQuestions.length > 0) {
                                        setQuestions(questions.filter(item => item.id !== idToRm));
                                    }
                                }} 
                                total={mcqQuestions.length} 
                                sections={examData.sections}
                                enableSections={examData.settings?.enableSections}
                            />
                        ))
                    )}

                    {/* Quick add buttons */}
                    <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center">
                        <p className="text-sm text-slate-500 mb-3">Add an objective question or jump to Coding Section:</p>
                        <div className="flex flex-wrap justify-center gap-2">
                            {QUESTION_TYPES.map(t => (
                                <button key={t.id} onClick={() => addQuestion(t.id)} className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-white hover:border-[#5899B5] hover:text-[#5899B5] transition-colors cursor-pointer">{t.label}</button>
                            ))}
                            <button
                                type="button"
                                onClick={() => {
                                    if (codingQuestions.length === 0) addCodingQuestionFromStudio(null);
                                    setStep(3);
                                }}
                                className="px-4 py-2 bg-sky-50 border border-[#5899B5]/40 rounded-lg text-xs font-semibold text-[#3D7690] hover:bg-sky-100 transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                                <Code2 size={13} /> Open Coding Section Page →
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Step 3: Dedicated Separate Coding Section Page */}
            {step === 3 && (
                <CodingSectionStudio
                    codingQuestions={codingQuestions}
                    defaultCodingPolicy={defaultCodingPolicy}
                    setDefaultCodingPolicy={setDefaultCodingPolicy}
                    onAddCodingQuestion={addCodingQuestionFromStudio}
                    onUpdateCodingQuestion={handleQuestionChange}
                    onRemoveCodingQuestion={removeCodingQuestion}
                    onDuplicateCodingQuestion={duplicateCodingQuestion}
                    onApplyPolicyToAll={applyCodingPolicyToAll}
                    onImportCodingQuestions={handleImportCodingQuestions}
                    onOpenQuestionBank={() => openBankConnector('only')}
                    onBackToMcq={() => setStep(2)}
                    token={token}
                />
            )}

            {/* Step 4: Settings & Publish */}
            {step === 4 && (
                <div className="space-y-6">
                    <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
                        <h3 className="text-lg font-bold text-slate-900">Exam Preferences</h3>
                        <div className="flex flex-wrap gap-6 items-end">
                            <div className="w-48"><label className="block text-sm font-medium text-slate-700 mb-1">Passing Percentage (%)</label><input type="number" min="1" max="100" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold focus:bg-white focus:border-[#5899B5] outline-none" value={examData.passingPercentage} onChange={(e) => setExamData({ ...examData, passingPercentage: e.target.value })} /></div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {[
                                { key: 'shuffleQuestions', label: 'Shuffle Questions', desc: 'Randomize question order for each student' },
                                { key: 'showResultImmediately', label: 'Show Results Immediately', desc: 'Display score after submission' },
                                { key: 'allowReview', label: 'Allow Review', desc: 'Let students review before submitting' },
                                { key: 'collectEmail', label: 'Collect Email', desc: 'Require student email' },
                                { key: 'collectMobile', label: 'Collect Mobile', desc: 'Require student phone number' },
                                { key: 'collectDepartment', label: 'Collect Department', desc: 'Require student department' },
                                { key: 'enableSections', label: 'Enable Sections', desc: 'Organize exam questions into topic-wise sections' },
                                { key: 'enableNegativeMarking', label: 'Enable Negative Marking', desc: 'Deduct configured points for incorrect objective answers' },
                                { key: 'allowSkip', label: 'Allow Skip Question', desc: 'Let students skip questions during the assessment' },
                            ].map(s => (
                                <label key={s.key} className={`flex items-center gap-3 p-4 rounded-lg border cursor-pointer transition-all ${examData.settings[s.key] ? 'bg-blue-50 border-[#5899B5]/20' : 'bg-white border-slate-200 hover:border-slate-300'}`}>
                                    <input type="checkbox" checked={examData.settings[s.key] || false} onChange={(e) => setExamData({ ...examData, settings: { ...examData.settings, [s.key]: e.target.checked } })} className="w-4 h-4 rounded accent-[#5899B5]" />
                                    <div><p className="text-sm font-semibold text-slate-900">{s.label}</p><p className="text-xs text-slate-400">{s.desc}</p></div>
                                </label>
                            ))}
                        </div>

                        {examData.settings.enableSections && (
                            <div className="border-t border-slate-100 pt-6 mt-6">
                                <h4 className="text-sm font-bold text-slate-800 mb-2">Sections Configuration</h4>
                                <p className="text-xs text-slate-400 mb-4 font-medium">Create the sections for your exam (e.g. GK, Maths, English). Students will write the exam section-by-section.</p>
                                <div className="space-y-3 max-w-xl">
                                    {(examData.sections || []).map((sec, sIdx) => (
                                        <div key={sIdx} className="flex items-center gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
                                            <span className="text-xs font-bold text-slate-500 w-8">Sec {sIdx + 1}</span>
                                            <input 
                                                type="text" 
                                                placeholder="Section Name (e.g. XYZ topic)" 
                                                value={sec.name} 
                                                onChange={(e) => {
                                                    const updatedSecs = [...examData.sections];
                                                    updatedSecs[sIdx].name = e.target.value;
                                                    setExamData({ ...examData, sections: updatedSecs });
                                                }}
                                                className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded text-sm focus:border-[#5899B5] outline-none"
                                            />
                                            <button 
                                                type="button"
                                                onClick={() => {
                                                    const updatedSecs = examData.sections.filter((_, idx) => idx !== sIdx);
                                                    setExamData({ ...examData, sections: updatedSecs });
                                                    // Re-map questions in deleted section to index 0
                                                    setQuestions(questions.map(q => q.sectionIndex === sIdx ? { ...q, sectionIndex: 0 } : (q.sectionIndex > sIdx ? { ...q, sectionIndex: q.sectionIndex - 1 } : q)));
                                                }}
                                                className="p-1.5 text-slate-400 hover:text-red-500 rounded animate-colors transition-colors"
                                                title="Delete Section"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    ))}
                                    <button 
                                        type="button"
                                        onClick={() => {
                                            const updatedSecs = [...(examData.sections || [])];
                                            updatedSecs.push({ name: `Section ${updatedSecs.length + 1}`, description: '', order: updatedSecs.length });
                                            setExamData({ ...examData, sections: updatedSecs });
                                        }}
                                        className="flex items-center gap-2 px-4 py-2 border border-dashed border-[#5899B5] text-[#5899B5] text-sm font-semibold rounded-lg hover:bg-blue-50 transition-all w-full justify-center"
                                    >
                                        <Plus size={16} /> Add Section
                                    </button>
                                </div>
                            </div>
                        )}

                        {examData.settings.enableNegativeMarking && (
                            <div className="border-t border-slate-100 pt-6 mt-6 max-w-xs">
                                <label className="block text-sm font-medium text-slate-700 mb-2">Negative Mark Value</label>
                                <select 
                                    value={examData.settings.negativeMarkValue || 0.25} 
                                    onChange={(e) => setExamData({ ...examData, settings: { ...examData.settings, negativeMarkValue: parseFloat(e.target.value) || 0.25 } })} 
                                    className="w-full h-11 px-4 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:bg-white focus:border-[#5899B5]"
                                >
                                    <option value="0.25">0.25</option>
                                    <option value="0.5">0.5</option>
                                    <option value="0.75">0.75</option>
                                    <option value="1">1.0</option>
                                </select>
                                <p className="text-xs text-slate-400 mt-1.5">Deducted per incorrect question attempt</p>
                            </div>
                        )}

                        {/* Dynamic Question Pooling Setting */}
                        <div className={`mt-6 flex flex-col gap-3 p-5 rounded-xl border-2 transition-all ${examData.settings.randomizeQuestions ? 'border-indigo-400 bg-indigo-50/50' : 'border-dashed border-slate-200 bg-white hover:border-indigo-300'}`}>
                            <div className="flex items-center gap-4 cursor-pointer" onClick={() => setExamData({ ...examData, settings: { ...examData.settings, randomizeQuestions: !examData.settings.randomizeQuestions } })}>
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-all ${examData.settings.randomizeQuestions ? 'bg-indigo-500' : 'bg-slate-100'}`}>
                                    <Target className={examData.settings.randomizeQuestions ? "text-white" : "text-slate-400"} size={22} />
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm font-bold text-slate-900">Dynamic Question Pooling (Anti-Cheat)</p>
                                    <p className="text-xs text-slate-500 mt-0.5">Serve a random, unique subset of your questions to every student.</p>
                                </div>
                                <div className={`w-11 h-6 rounded-full transition-all relative flex-shrink-0 ${examData.settings.randomizeQuestions ? 'bg-indigo-500' : 'bg-slate-200'}`}>
                                    <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${examData.settings.randomizeQuestions ? 'left-5' : 'left-0.5'}`} />
                                </div>
                            </div>
                            
                            {/* Slide down input when enabled */}
                            {examData.settings.randomizeQuestions && (
                                <div className="mt-2 pl-16 pt-3 border-t border-indigo-100/60 flex items-center gap-3 animate-in slide-in-from-top-2 fade-in duration-200">
                                    <label className="text-sm font-semibold text-slate-700">Questions per student:</label>
                                    <input 
                                        type="number" min="1" max={questions.length}
                                        className="w-24 px-3 py-2 bg-white border border-indigo-200 rounded-lg text-sm font-bold text-center focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none"
                                        value={examData.settings.randomQuestionCount}
                                        onChange={(e) => setExamData({ ...examData, settings: { ...examData.settings, randomQuestionCount: parseInt(e.target.value) || 0 } })}
                                    />
                                    <span className="text-xs font-medium text-slate-400">Out of {questions.length} total</span>
                                </div>
                            )}
                        </div>

                        {/* Certificate Setting — special highlighted card */}
                        <div className={`mt-2 flex items-center gap-4 p-5 rounded-xl border-2 cursor-pointer transition-all ${examData.settings.enableCertificate ? 'border-amber-400 bg-amber-50' : 'border-dashed border-slate-200 bg-white hover:border-amber-300'}`}
                             onClick={() => setExamData({ ...examData, settings: { ...examData.settings, enableCertificate: !examData.settings.enableCertificate } })}>
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-all ${examData.settings.enableCertificate ? 'bg-amber-400' : 'bg-slate-100'}`}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={examData.settings.enableCertificate ? 'white' : '#94a3b8'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>
                            </div>
                            <div className="flex-1">
                                <p className="text-sm font-bold text-slate-900">Generate Certificate for Passed Students</p>
                                <p className="text-xs text-slate-400 mt-0.5">When enabled, students who pass the exam can download a PDF certificate from the result screen.</p>
                            </div>
                            <div className={`w-11 h-6 rounded-full transition-all relative flex-shrink-0 ${examData.settings.enableCertificate ? 'bg-amber-400' : 'bg-slate-200'}`}>
                                <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${examData.settings.enableCertificate ? 'left-5' : 'left-0.5'}`} />
                            </div>
                        </div>

                        {/* Proctoring Settings (Mock) */}
                        <div className="border-t border-slate-100 pt-6 mt-6">
                            <h4 className="text-sm font-bold text-slate-800 mb-2 flex items-center gap-2">
                                <ShieldAlert size={18} className="text-indigo-600" />
                                AI Proctoring Configuration (Mock)
                            </h4>
                            <p className="text-xs text-slate-400 mb-4 font-medium">Require identity verification and device sharing permissions from students when entering the exam hall.</p>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {[
                                    { key: 'requireWebcam', label: 'Require Webcam', desc: 'Activates live stream preview card & eyesight focus tracking warnings', icon: <Video size={16} className="text-indigo-600" /> },
                                    { key: 'requireMic', label: 'Require Microphone', desc: 'Requests voice verification and levels level testing permission', icon: <Mic size={16} className="text-emerald-600" /> },
                                    { key: 'requireScreenshare', label: 'Require Screenshare', desc: 'Prompts student for secure tab, window, or desktop sharing', icon: <Monitor size={16} className="text-blue-600" /> }
                                ].map(p => (
                                    <label key={p.key} className={`flex items-start gap-3.5 p-4 rounded-xl border-2 cursor-pointer transition-all ${examData.settings[p.key] ? 'bg-slate-50 border-slate-900' : 'bg-white border-slate-200/80 hover:border-slate-350'}`}>
                                        <input type="checkbox" checked={examData.settings[p.key] || false} onChange={(e) => setExamData({ ...examData, settings: { ...examData.settings, [p.key]: e.target.checked } })} className="w-4 h-4 mt-0.5 rounded accent-slate-950" />
                                        <div>
                                            <div className="flex items-center gap-2">
                                                {p.icon}
                                                <p className="text-sm font-bold text-slate-850">{p.label}</p>
                                            </div>
                                            <p className="text-xs text-slate-400 mt-1 leading-relaxed">{p.desc}</p>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        </div>

                        {/* Student Download Permissions */}
                        <div className="border-t border-slate-100 pt-6 mt-6">
                            <h4 className="text-sm font-bold text-slate-800 mb-2 flex items-center gap-2">
                                <Download size={18} className="text-indigo-600" />
                                Student Download Permissions
                            </h4>
                            <p className="text-xs text-slate-400 mb-4 font-medium">Configure which documents candidates are permitted to download on their assessment completion page.</p>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {[
                                    { key: 'allowDownloadMarksheet', label: 'Allow Marksheet', desc: 'Allows download of candidate details grid and summary calculations.', icon: <FileSpreadsheet size={16} className="text-indigo-600" /> },
                                    { key: 'allowDownloadResponseMatrix', label: 'Allow Response Matrix', desc: 'Allows download of candidate objective choices, correct answers and grading details.', icon: <CheckSquare size={16} className="text-emerald-600" /> },
                                    { key: 'allowDownloadQuestionPaper', label: 'Allow Question Paper', desc: 'Allows download of clean assessment questions without candidate markings.', icon: <FileText size={16} className="text-blue-600" /> }
                                ].map(p => (
                                    <label key={p.key} className={`flex items-start gap-3.5 p-4 rounded-xl border-2 cursor-pointer transition-all ${(examData.settings[p.key] ?? true) ? 'bg-slate-50 border-slate-900' : 'bg-white border-slate-200/80 hover:border-slate-350'}`}>
                                        <input type="checkbox" checked={examData.settings[p.key] ?? true} onChange={(e) => setExamData({ ...examData, settings: { ...examData.settings, [p.key]: e.target.checked } })} className="w-4 h-4 mt-0.5 rounded accent-slate-950" />
                                        <div>
                                            <div className="flex items-center gap-2">
                                                {p.icon}
                                                <p className="text-sm font-bold text-slate-850">{p.label}</p>
                                            </div>
                                            <p className="text-xs text-slate-400 mt-1 leading-relaxed">{p.desc}</p>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* AI Processing Overlay */}
            {submitting && (
                <div className="fixed inset-0 z-[200] bg-white/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-in fade-in transition-all">
                    <div className="relative mb-10">
                        <div className="w-24 h-24 bg-indigo-50 rounded-[2rem] flex items-center justify-center animate-pulse">
                            <Bot className="text-indigo-600" size={48} strokeWidth={1.5} />
                        </div>
                        <div className="absolute -inset-2 border-2 border-indigo-200 border-dashed rounded-[2.5rem] animate-spin duration-[10000ms]" />
                    </div>
                    <h2 className="text-3xl font-bold text-slate-900 tracking-tight">AI OCR Engine Active</h2>
                    <p className="text-slate-500 font-medium mt-3 max-w-sm">
                        Deconstructing your document and extracting intelligent knowledge patterns. This usually takes just a few seconds...
                    </p>
                    <div className="mt-10 flex gap-2">
                        {[1, 2, 3].map(i => (
                            <div key={i} className={`w-2 h-2 rounded-full bg-indigo-600 animate-bounce delay-${i*150}`} />
                        ))}
                    </div>
                </div>
            )}

            {/* Validation Summary */}
            {validationErrors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-5">
                    <h4 className="text-sm font-bold text-red-700 mb-2 flex items-center gap-2"><AlertCircle size={16} /> Please fix these issues:</h4>
                    <ul className="text-xs text-red-600 space-y-1">{validationErrors.map((e, i) => <li key={i}>• {e}</li>)}</ul>
                </div>
            )}

                    {/* Summary */}
                    {(() => {
                        const { combined } = getActiveQuestionsForPublish();
                        const totals = getComputedExamTotals();
                        return (
                            <div className="bg-slate-50 rounded-xl border border-slate-200 p-6 space-y-4">
                                <h3 className="text-lg font-bold text-slate-900">Exam Summary</h3>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                    <div><span className="text-slate-500">Title</span><p className="font-semibold text-slate-900">{examData.title || '—'}</p></div>
                                    <div><span className="text-slate-500">Duration</span><p className="font-semibold text-slate-900">{examData.duration} min</p></div>
                                    <div><span className="text-slate-500">Total Marks</span><p className="font-semibold text-slate-900">{totals.totalMarks}</p></div>
                                    <div><span className="text-slate-500">Total Questions</span><p className="font-semibold text-slate-900">{totals.totalQs}</p></div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                                    <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between text-xs">
                                        <div>
                                            <span className="font-semibold text-slate-800 block">
                                                Section A: MCQ &amp; Objective ({totals.mcqMode === 'random' ? 'Random / Student' : totals.mcqMode === 'none' ? 'Excluded' : 'Fixed'})
                                            </span>
                                            <span className="text-slate-500">{totals.mcqTotalQs} questions • {totals.mcqTotalMarks} marks</span>
                                        </div>
                                        <button type="button" onClick={() => setStep(totals.mcqMode === 'random' ? 1 : 2)} className="text-[#3D7690] font-semibold hover:underline cursor-pointer">Edit</button>
                                    </div>
                                    <div className="p-3.5 rounded-xl bg-white border border-[#5899B5]/30 flex items-center justify-between text-xs">
                                        <div>
                                            <span className="font-semibold text-[#3D7690] flex items-center gap-1.5">
                                                <Code2 size={13} /> Section B: Coding ({totals.codingMode === 'random' ? 'Random / Student' : totals.codingMode === 'none' ? 'Excluded' : 'Fixed'})
                                            </span>
                                            <span className="text-slate-500">{totals.codingTotalQs} coding problem{totals.codingTotalQs !== 1 ? 's' : ''} • {totals.codingTotalMarks} marks</span>
                                        </div>
                                        <button type="button" onClick={() => setStep(totals.codingMode === 'random' ? 1 : 3)} className="text-[#3D7690] font-semibold hover:underline cursor-pointer">Edit</button>
                                    </div>
                                </div>
                                {examData.questionBankBlueprint?.connected && (
                                    <div className="p-3.5 rounded-xl bg-white border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                                        <div className="flex items-center gap-2 text-slate-700">
                                            <Database size={14} className="text-[#5899B5]" />
                                            <span>
                                                <b>Question Bank Track:</b> {examData.questionBankBlueprint.sourceCourseName || 'All Courses'}
                                                {examData.questionBankBlueprint.selectedModules?.length > 0
                                                    ? ` (Modules ${examData.questionBankBlueprint.selectedModules.join(', ')})`
                                                    : ' (All Modules)'}
                                                {' · '}
                                                {examData.questionBankBlueprint.generationMode === 'random' ? 'Random Auto-Pull' : 'Manual Selection'}
                                            </span>
                                        </div>
                                        <span className="text-[11px] font-mono text-emerald-700 font-semibold">
                                            {combined.filter((q) => q.sourceBankId).length} Qs linked to Bank
                                        </span>
                                    </div>
                                )}
                            </div>
                        );
                    })()}
                </div>
            )}

            {/* Navigation Bar */}
            <div className="flex justify-between items-center px-6 py-4 bg-white rounded-2xl border border-slate-200 mt-6">
                <button disabled={step === 1} onClick={() => setStep(step - 1)} className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 disabled:opacity-0 cursor-pointer"><ChevronLeft size={16} /> Back</button>
                <span className="text-xs text-slate-400 hidden sm:inline">Step {step} of 4</span>
                {step < 4 ? (
                    <button onClick={() => setStep(step + 1)} className="flex items-center gap-2 px-6 py-2.5 bg-[#5899B5] text-white rounded-lg text-sm font-semibold hover:bg-[#3D7690] transition-colors cursor-pointer">
                        {step === 2 ? 'Next: Coding Section' : step === 3 ? 'Next: Settings & Publish' : 'Next'} <ChevronRight size={16} />
                    </button>
                ) : (
                    <button disabled={submitting} onClick={handlePublish} className="flex items-center gap-2 px-7 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer">{submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Exam'}</button>
                )}
            </div>

            <ConfirmModal 
                isOpen={confirmState.open}
                onClose={() => setConfirmState({ ...confirmState, open: false })}
                title={confirmState.title}
                message={confirmState.message}
                type={confirmState.type}
                confirmText={confirmState.confirmText}
                onConfirm={confirmState.onConfirm}
            />
            
            <AlertModal
                isOpen={alertState.open}
                onClose={() => setAlertState({ ...alertState, open: false })}
                title={alertState.title}
                message={alertState.message}
                type={alertState.type}
            />

            <AIUploadModal 
                isOpen={showAIOptions}
                onClose={() => setShowAIOptions(false)}
                onUpload={handleAIUpload}
            />

            {/* Bulk Excel Import Modal */}
            {bulkImport.open && (
                <div className="fixed inset-0 z-[200] bg-black/50 backdrop-blur-sm flex items-center justify-center p-6">
                    <div className="bg-white rounded-[2rem] shadow-2xl max-w-md w-full p-8 relative">
                        <button onClick={() => setBulkImport(prev => ({ ...prev, open: false }))} className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-all">
                            <X size={18} />
                        </button>

                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center">
                                <FileSpreadsheet size={24} className="text-emerald-600" />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-slate-900">Bulk Question Import</h3>
                                <p className="text-sm text-slate-400">Upload an Excel (.xlsx) file to import questions</p>
                            </div>
                        </div>

                        {!isEditing && (
                            <div className="mb-5 p-4 bg-blue-50 border border-blue-200 rounded-xl text-sm text-blue-700 font-medium">
                                <AlertCircle size={14} className="inline mr-2" />
                                Importing questions will add them to the editor. You can review and modify them before saving your exam.
                            </div>
                        )}

                        <div
                            onClick={() => bulkFileRef.current?.click()}
                            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all mb-5 ${
                                bulkImport.file ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200 hover:border-[#5899B5] hover:bg-slate-50'
                            }`}
                        >
                            <input ref={bulkFileRef} type="file" accept=".xlsx" className="hidden" onChange={e => setBulkImport(prev => ({ ...prev, file: e.target.files[0], result: null }))} />
                            <Upload size={28} className={`mx-auto mb-3 ${bulkImport.file ? 'text-emerald-500' : 'text-slate-300'}`} />
                            {bulkImport.file ? (
                                <>
                                    <p className="font-bold text-emerald-700 text-sm">{bulkImport.file.name}</p>
                                    <p className="text-xs text-slate-400 mt-1">{(bulkImport.file.size / 1024).toFixed(1)} KB — Click to change</p>
                                </>
                            ) : (
                                <>
                                    <p className="text-sm font-semibold text-slate-500">Click to select .xlsx file</p>
                                    <p className="text-xs text-slate-400 mt-1">Max 5 MB</p>
                                </>
                            )}
                        </div>

                        {/* Replace/overwrite checkbox */}
                        <label className="flex items-center gap-2 mb-4 text-xs font-semibold text-slate-700 cursor-pointer">
                            <input 
                                type="checkbox" 
                                checked={overwriteQuestions} 
                                onChange={(e) => setOverwriteQuestions(e.target.checked)} 
                                className="w-4 h-4 rounded accent-emerald-600" 
                            />
                            <span>Replace existing questions in this exam</span>
                        </label>

                        {/* Column format reminder */}
                        <div className="mb-5 p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-500 space-y-1">
                            <p className="font-bold text-slate-700 mb-1">Expected column order:</p>
                            <p>A: Question Text &nbsp;|&nbsp; B: Type &nbsp;|&nbsp; C-F: Options A-D</p>
                            <p>G: Correct Answer &nbsp;|&nbsp; H: Marks &nbsp;|&nbsp; I: Difficulty</p>
                            <button
                                type="button"
                                onClick={handleDownloadTemplate}
                                className="inline-flex items-center gap-1 mt-2 text-[#5899B5] font-semibold hover:underline bg-transparent border-none cursor-pointer p-0"
                            >
                                <Download size={12} /> Download Template (.xlsx)
                            </button>
                        </div>

                        {/* Result */}
                        {bulkImport.result && (
                            <div className={`mb-5 p-4 rounded-xl border text-sm ${
                                bulkImport.result.success === false
                                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            }`}>
                                {bulkImport.result.success === false ? (
                                    <p className="font-bold"><AlertCircle size={14} className="inline mr-1" />{bulkImport.result.error}</p>
                                ) : (
                                    <>
                                        <p className="font-bold"><CheckCircle2 size={14} className="inline mr-1" />{bulkImport.result.imported} question(s) imported!</p>
                                        {bulkImport.result.errors?.length > 0 && (
                                            <ul className="mt-2 space-y-1 text-xs text-rose-600">
                                                {bulkImport.result.errors.map((e, i) => <li key={i}>Row {e.row}: {e.error}</li>)}
                                            </ul>
                                        )}
                                    </>
                                )}
                            </div>
                        )}

                        <button
                            disabled={!bulkImport.file || bulkImport.loading}
                            onClick={handleBulkImport}
                            className="w-full py-3 bg-emerald-600 text-white rounded-xl font-bold text-sm hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                        >
                            {bulkImport.loading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                            {bulkImport.loading ? 'Importing...' : 'Import Questions'}
                        </button>
                    </div>
                </div>
            )}

            {/* ========== CONNECT QUESTION BANK MODAL (Course + Modules + Programming + Randomizer + Marks) ========== */}
            <ExamQuestionBankConnectorModal
                isOpen={bankOpen}
                onClose={() => setBankOpen(false)}
                token={token}
                targetType="exam"
                colleges={colleges}
                collegeId={examData.collegeId}
                lockCollege={!!effectiveCollegeId || user?.role === 'college_admin'}
                courses={courses}
                defaultCourseId={examData.courseId}
                defaultProgrammingMode={bankDefaultProgMode}
                existingQuestions={questions}
                onImportQuestions={handleBankConnectorImport}
            />
        </div>
    );
};

export default CreateExam;
