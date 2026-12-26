import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import useAuthStore from './store/authStore';
import useStudentAuthStore from './store/studentAuthStore';
import useFeatureControlStore from './store/featureControlStore';
import StudentDashboard from './pages/student/StudentDashboard';
import SessionEnforcementGuard from './components/common/SessionEnforcementGuard';

// Layouts
import MainLayout from './layouts/MainLayout';

// Public Pages
import Login from './pages/Login';
import StudentEntry from './pages/StudentEntry';
import StudentLogin from './pages/StudentLogin';
import StudentExam from './pages/StudentExam';
import ResumeExam from './pages/student/ResumeExam';
import FeaturesPage from './pages/public/FeaturesPage';
import HowItWorksPage from './pages/public/HowItWorksPage';
import CampusLifePage from './pages/public/CampusLifePage';
import TracksPage from './pages/public/TracksPage';
import FaqPage from './pages/public/FaqPage';
import TeamPage from './pages/public/TeamPage';

// Dashboard Pages
import Dashboard from './pages/Dashboard';
import TrainerDashboard from './pages/trainer/TrainerDashboard';
import TrainerExams from './pages/trainer/TrainerExams';
import WaitingRoom from './pages/trainer/WaitingRoom';
import TrainingLogs from './pages/trainer/TrainingLogs';
import Batches from './pages/trainer/Batches';
import TrainerStudyMaterials from './pages/trainer/TrainerStudyMaterials';
import Colleges from './pages/admin/Colleges';
import Courses from './pages/admin/Courses';
import Trainers from './pages/admin/Trainers';
import Exams from './pages/admin/Exams';
import CreateExam from './pages/admin/CreateExam';
import Analytics from './pages/admin/Analytics';
import Reports from './pages/admin/Reports';
import Allotments from './pages/admin/Allotments';
import AuditLogs from './pages/admin/AuditLogs';
import Leaderboard from './pages/admin/Leaderboard';
import QuestionBank from './pages/admin/QuestionBank';
import AdminCompanyArena from './pages/admin/AdminCompanyArena';
import AdminPracticeExams from './pages/admin/AdminPracticeExams';
import FeatureControls from './pages/admin/FeatureControls';
import AdminTrainingLogs from './pages/admin/AdminTrainingLogs';
import UsersPage from './pages/admin/Users';
import CollegeContextWrapper from './components/CollegeContextWrapper';
import CollegeDetail from './pages/admin/CollegeDetail';
import BatchDetail from './pages/admin/BatchDetail';
import PlacementDashboard from './pages/placement/PlacementDashboard';
import JobApplicants from './pages/placement/JobApplicants';
import SearchUser from './pages/common/SearchUser';
import BlogsHub from './pages/common/BlogsHub';
import LanguageDescriptionHub from './pages/common/LanguageDescriptionHub';
import AlgoPlayHub from './pages/common/AlgoPlayHub';
import NotFound from './pages/NotFound';

// Attendance Pages
import TrainerAttendance from './pages/trainer/TrainerAttendance';
import MarkAttendance from './pages/trainer/MarkAttendance';
import AttendanceHistory from './pages/trainer/AttendanceHistory';
import AdminAttendance from './pages/admin/AdminAttendance';



const ALL_ADMINS = ['super_admin', 'ops_admin', 'ast_ops_admin', 'regional_manager', 'asst_rm', 'college_admin', 'placement'];

const ProtectedRoute = ({ children, allowedRoles }) => {
    const { isAuthenticated, user } = useAuthStore();
    
    if (!isAuthenticated) return <Navigate to="/console/admin" />;
    if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/dashboard" />;
    
    return children;
};

const TrainerExamGuard = ({ children }) => {
    const { user } = useAuthStore();
    if (user?.role === 'trainer' && !user?.canManageExams) {
        return (
            <div className="max-w-xl mx-auto my-12 bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm space-y-4">
                <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                    <Lock size={22} />
                </div>
                <div className="space-y-1.5">
                    <h2 className="text-lg font-bold text-slate-900">Exam Management Access Not Enabled</h2>
                    <p className="text-sm text-slate-500 leading-relaxed">
                        Your administrator has not enabled Exam, Question Bank, and Practice Exam management for your trainer account yet. You can still proctor allotted exams and export results.
                    </p>
                </div>
                <div className="pt-2 flex items-center justify-center gap-3">
                    <Link
                        to="/trainer/exams"
                        className="px-4 py-2.5 rounded-lg bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold transition-colors"
                    >
                        Back to Exams
                    </Link>
                    <Link
                        to="/dashboard"
                        className="px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
                    >
                        Go to Dashboard
                    </Link>
                </div>
            </div>
        );
    }
    return children;
};

const TrainerFeatureGuard = ({ featureKey, label, children }) => {
    const { user } = useAuthStore();
    const { features, loaded } = useFeatureControlStore();
    if (user?.role === 'trainer' && loaded && features?.[featureKey] === false) {
        return (
            <div className="max-w-xl mx-auto my-12 bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm space-y-4">
                <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center mx-auto">
                    <Lock size={22} />
                </div>
                <div className="space-y-1.5">
                    <h2 className="text-lg font-bold text-slate-900">{label || 'Module'} Is Currently Disabled</h2>
                    <p className="text-sm text-slate-500 leading-relaxed">
                        This optional module has been turned off by your administrator in Portal Feature Controls for your scope.
                    </p>
                </div>
                <div className="pt-2 flex items-center justify-center">
                    <Link
                        to="/dashboard"
                        className="px-4 py-2.5 rounded-lg bg-[#5899B5] hover:bg-[#3D7690] text-white text-xs font-semibold transition-colors"
                    >
                        Back to Dashboard
                    </Link>
                </div>
            </div>
        );
    }
    return children;
};

const StudentProtectedRoute = ({ children }) => {
    const { isAuthenticated } = useStudentAuthStore();
    if (!isAuthenticated) return <Navigate to="/login" replace />;
    return children;
};

function App() {
    const { user } = useAuthStore();

    return (
        <Router>
            <SessionEnforcementGuard />
            <Routes>
                {/* Root Route: Institutional Landing Page */}
                <Route path="/" element={<StudentEntry />} />

                {/* Dedicated Student Login & Backward-Compatible Portal Aliases */}
                <Route path="/login" element={<StudentLogin />} />
                <Route path="/portal" element={<StudentLogin />} />
                <Route path="/assessment" element={<StudentLogin />} />
                <Route path="/features" element={<FeaturesPage />} />
                <Route path="/how-it-works" element={<HowItWorksPage />} />
                <Route path="/campus-life" element={<CampusLifePage />} />
                <Route path="/campus" element={<CampusLifePage />} />
                <Route path="/tracks" element={<TracksPage />} />
                <Route path="/team" element={<TeamPage />} />
                <Route path="/faq" element={<FaqPage />} />
                <Route path="/exam/:key" element={
                    <StudentProtectedRoute>
                        <StudentExam />
                    </StudentProtectedRoute>
                } />
                <Route path="/resume" element={
                    <StudentProtectedRoute>
                        <ResumeExam />
                    </StudentProtectedRoute>
                } />
                
                {/* Student Dashboard */}
                <Route path="/student/dashboard" element={
                    <StudentProtectedRoute>
                        <MainLayout>
                            <StudentDashboard />
                        </MainLayout>
                    </StudentProtectedRoute>
                } />
                
                {/* Admin/Trainer Login */}
                <Route path="/console/admin" element={<Login />} />

                <Route path="/dashboard" element={
                    <ProtectedRoute>
                        <MainLayout>
                            {!user ? (
                                <div className="flex h-64 items-center justify-center">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                                </div>
                            ) : user.role === 'trainer' ? <TrainerDashboard /> : <Dashboard />}
                        </MainLayout>
                    </ProtectedRoute>
                } />

                {/* Admin Only Routes */}
                <Route path="/admin/colleges" element={
                    <ProtectedRoute allowedRoles={ALL_ADMINS}>
                        <MainLayout><Colleges /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/admin/colleges/:collegeId" element={
                    <ProtectedRoute allowedRoles={ALL_ADMINS}>
                        <MainLayout><CollegeDetail /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/admin/batches/:batchId" element={
                    <ProtectedRoute allowedRoles={ALL_ADMINS}>
                        <MainLayout><BatchDetail /></MainLayout>
                    </ProtectedRoute>
                } />

                <Route path="/admin/courses" element={
                    <ProtectedRoute allowedRoles={ALL_ADMINS}>
                        <MainLayout><Courses /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/admin/trainers" element={
                    <ProtectedRoute allowedRoles={ALL_ADMINS}>
                        <MainLayout><Trainers /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/admin/exams" element={
                    <ProtectedRoute allowedRoles={ALL_ADMINS}>
                        <MainLayout><Exams /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/admin/exams/create" element={
                    <ProtectedRoute allowedRoles={ALL_ADMINS}>
                        <MainLayout><CreateExam /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/admin/exams/edit/:id" element={
                    <ProtectedRoute allowedRoles={ALL_ADMINS}>
                        <MainLayout><CreateExam /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/analytics" element={
                    <ProtectedRoute allowedRoles={[...ALL_ADMINS, 'trainer']}>
                        <MainLayout><Analytics /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/reports" element={
                    <ProtectedRoute allowedRoles={[...ALL_ADMINS, 'trainer']}>
                        <MainLayout><Reports /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/admin/allotments" element={
                    <ProtectedRoute allowedRoles={ALL_ADMINS}>
                        <MainLayout><Allotments /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/admin/analytics" element={<Navigate to="/analytics" replace />} />
                <Route path="/admin/audit" element={
                    <ProtectedRoute allowedRoles={ALL_ADMINS}>
                        <MainLayout><AuditLogs /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/admin/leaderboard" element={
                    <ProtectedRoute allowedRoles={ALL_ADMINS}>
                        <MainLayout><Leaderboard /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/admin/question-bank" element={
                    <ProtectedRoute allowedRoles={ALL_ADMINS}>
                        <MainLayout><QuestionBank /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/admin/company-arena" element={
                    <ProtectedRoute allowedRoles={['super_admin', 'ops_admin', 'ast_ops_admin']}>
                        <MainLayout><AdminCompanyArena /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/admin/logs" element={
                    <ProtectedRoute allowedRoles={ALL_ADMINS}>
                        <MainLayout><AdminTrainingLogs /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/admin/attendance" element={
                    <ProtectedRoute allowedRoles={ALL_ADMINS}>
                        <MainLayout><AdminAttendance /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/admin/users" element={
                    <ProtectedRoute allowedRoles={['super_admin', 'ops_admin']}>
                        <MainLayout><UsersPage /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/search-user" element={
                    <ProtectedRoute allowedRoles={[...ALL_ADMINS, 'trainer']}>
                        <MainLayout><SearchUser /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/blogs" element={
                    <ProtectedRoute allowedRoles={[...ALL_ADMINS, 'trainer']}>
                        <MainLayout><BlogsHub /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/admin/bytebase" element={
                    <ProtectedRoute allowedRoles={[...ALL_ADMINS, 'trainer']}>
                        <MainLayout><LanguageDescriptionHub /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/admin/language-description" element={
                    <ProtectedRoute allowedRoles={[...ALL_ADMINS, 'trainer']}>
                        <MainLayout><LanguageDescriptionHub /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/admin/algoplay" element={
                    <ProtectedRoute allowedRoles={[...ALL_ADMINS, 'trainer']}>
                        <MainLayout><AlgoPlayHub /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/admin/practice-exams" element={
                    <ProtectedRoute allowedRoles={[...ALL_ADMINS, 'trainer']}>
                        <MainLayout><AdminPracticeExams /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/admin/feature-controls" element={
                    <ProtectedRoute allowedRoles={['super_admin', 'ops_admin', 'ast_ops_admin', 'college_admin']}>
                        <MainLayout><FeatureControls /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/placement/dashboard" element={
                    <ProtectedRoute allowedRoles={['placement', 'super_admin', 'ops_admin']}>
                        <MainLayout><PlacementDashboard /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/placement/jobs/:jobId/applicants" element={
                    <ProtectedRoute allowedRoles={['placement', 'super_admin', 'ops_admin']}>
                        <MainLayout><JobApplicants /></MainLayout>
                    </ProtectedRoute>
                } />


                {/* College-specific Unique Routes */}
                <Route path="/college/:collegeId" element={<CollegeContextWrapper />}>
                    <Route index element={<Navigate to="dashboard" replace />} />
                    <Route path="dashboard" element={
                        <ProtectedRoute>
                            <MainLayout><Dashboard /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="search-user" element={
                        <ProtectedRoute allowedRoles={[...ALL_ADMINS, 'trainer']}>
                            <MainLayout><SearchUser /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="blogs" element={
                        <ProtectedRoute allowedRoles={[...ALL_ADMINS, 'trainer']}>
                            <MainLayout><BlogsHub /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/bytebase" element={
                        <ProtectedRoute allowedRoles={[...ALL_ADMINS, 'trainer']}>
                            <MainLayout><LanguageDescriptionHub /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/language-description" element={
                        <ProtectedRoute allowedRoles={[...ALL_ADMINS, 'trainer']}>
                            <MainLayout><LanguageDescriptionHub /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/algoplay" element={
                        <ProtectedRoute allowedRoles={[...ALL_ADMINS, 'trainer']}>
                            <MainLayout><AlgoPlayHub /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/practice-exams" element={
                        <ProtectedRoute allowedRoles={[...ALL_ADMINS, 'trainer']}>
                            <MainLayout><AdminPracticeExams /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="overview" element={
                        <ProtectedRoute allowedRoles={ALL_ADMINS}>
                            <MainLayout><CollegeDetail /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/courses" element={
                        <ProtectedRoute allowedRoles={ALL_ADMINS}>
                            <MainLayout><Courses /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/batches" element={
                        <ProtectedRoute allowedRoles={ALL_ADMINS}>
                            <MainLayout><Batches /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/batches/:batchId" element={
                        <ProtectedRoute allowedRoles={ALL_ADMINS}>
                            <MainLayout><BatchDetail /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/trainers" element={
                        <ProtectedRoute allowedRoles={ALL_ADMINS}>
                            <MainLayout><Trainers /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/study-materials" element={
                        <ProtectedRoute allowedRoles={['trainer', ...ALL_ADMINS]}>
                            <MainLayout><TrainerStudyMaterials /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/exams" element={
                        <ProtectedRoute allowedRoles={ALL_ADMINS}>
                            <MainLayout><Exams /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/exams/create" element={
                        <ProtectedRoute allowedRoles={ALL_ADMINS}>
                            <MainLayout><CreateExam /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/exams/edit/:id" element={
                        <ProtectedRoute allowedRoles={ALL_ADMINS}>
                            <MainLayout><CreateExam /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="analytics" element={
                        <ProtectedRoute allowedRoles={[...ALL_ADMINS, 'trainer']}>
                            <MainLayout><Analytics /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="reports" element={
                        <ProtectedRoute allowedRoles={[...ALL_ADMINS, 'trainer']}>
                            <MainLayout><Reports /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/allotments" element={
                        <ProtectedRoute allowedRoles={ALL_ADMINS}>
                            <MainLayout><Allotments /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="trainer/room/:key" element={
                        <ProtectedRoute allowedRoles={['trainer', ...ALL_ADMINS]}>
                            <MainLayout><WaitingRoom /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="trainer/monitor/:key" element={
                        <ProtectedRoute allowedRoles={['trainer', ...ALL_ADMINS]}>
                            <MainLayout><WaitingRoom /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/audit" element={
                        <ProtectedRoute allowedRoles={ALL_ADMINS}>
                            <MainLayout><AuditLogs /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/leaderboard" element={
                        <ProtectedRoute allowedRoles={ALL_ADMINS}>
                            <MainLayout><Leaderboard /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/question-bank" element={
                        <ProtectedRoute allowedRoles={ALL_ADMINS}>
                            <MainLayout><QuestionBank /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/company-arena" element={
                        <ProtectedRoute allowedRoles={['super_admin', 'ops_admin', 'ast_ops_admin']}>
                            <MainLayout><AdminCompanyArena /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/logs" element={
                        <ProtectedRoute allowedRoles={ALL_ADMINS}>
                            <MainLayout><AdminTrainingLogs /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/attendance" element={
                        <ProtectedRoute allowedRoles={ALL_ADMINS}>
                            <MainLayout><AdminAttendance /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="admin/feature-controls" element={
                        <ProtectedRoute allowedRoles={['super_admin', 'ops_admin', 'ast_ops_admin', 'college_admin']}>
                            <MainLayout><FeatureControls /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="placement/dashboard" element={
                        <ProtectedRoute allowedRoles={ALL_ADMINS}>
                            <MainLayout><PlacementDashboard /></MainLayout>
                        </ProtectedRoute>
                    } />
                    <Route path="placement/jobs/:jobId/applicants" element={
                        <ProtectedRoute allowedRoles={ALL_ADMINS}>
                            <MainLayout><JobApplicants /></MainLayout>
                        </ProtectedRoute>
                    } />

                </Route>

                {/* Trainer Only Routes */}
                <Route path="/trainer/search-user" element={
                    <ProtectedRoute allowedRoles={['trainer', ...ALL_ADMINS]}>
                        <MainLayout>
                            <TrainerFeatureGuard featureKey="trainer_search_user" label="Search User">
                                <SearchUser />
                            </TrainerFeatureGuard>
                        </MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/trainer/exams" element={
                    <ProtectedRoute allowedRoles={['trainer']}>
                        <MainLayout><TrainerExams /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/trainer/exams/create" element={
                    <ProtectedRoute allowedRoles={['trainer']}>
                        <MainLayout>
                            <TrainerExamGuard>
                                <CreateExam />
                            </TrainerExamGuard>
                        </MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/trainer/exams/edit/:id" element={
                    <ProtectedRoute allowedRoles={['trainer']}>
                        <MainLayout>
                            <TrainerExamGuard>
                                <CreateExam />
                            </TrainerExamGuard>
                        </MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/trainer/question-bank" element={
                    <ProtectedRoute allowedRoles={['trainer', ...ALL_ADMINS]}>
                        <MainLayout>
                            <TrainerExamGuard>
                                <QuestionBank />
                            </TrainerExamGuard>
                        </MainLayout>
                    </ProtectedRoute>
                } />

                <Route path="/trainer/courses" element={<Navigate to="/trainer/batches" replace />} />
                <Route path="/trainer/batches" element={
                    <ProtectedRoute allowedRoles={['trainer']}>
                        <MainLayout><Batches /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/trainer/study-materials" element={
                    <ProtectedRoute allowedRoles={['trainer', ...ALL_ADMINS]}>
                        <MainLayout>
                            <TrainerFeatureGuard featureKey="trainer_study_materials" label="Study Materials">
                                <TrainerStudyMaterials />
                            </TrainerFeatureGuard>
                        </MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/trainer/blogs" element={
                    <ProtectedRoute allowedRoles={['trainer', ...ALL_ADMINS]}>
                        <MainLayout>
                            <TrainerFeatureGuard featureKey="trainer_blogs" label="Blogs">
                                <BlogsHub />
                            </TrainerFeatureGuard>
                        </MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/trainer/bytebase" element={
                    <ProtectedRoute allowedRoles={['trainer', ...ALL_ADMINS]}>
                        <MainLayout>
                            <TrainerFeatureGuard featureKey="trainer_bytebase" label="ByteBase">
                                <LanguageDescriptionHub />
                            </TrainerFeatureGuard>
                        </MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/trainer/language-description" element={
                    <ProtectedRoute allowedRoles={['trainer', ...ALL_ADMINS]}>
                        <MainLayout>
                            <TrainerFeatureGuard featureKey="trainer_bytebase" label="ByteBase">
                                <LanguageDescriptionHub />
                            </TrainerFeatureGuard>
                        </MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/trainer/algoplay" element={
                    <ProtectedRoute allowedRoles={['trainer', ...ALL_ADMINS]}>
                        <MainLayout>
                            <TrainerFeatureGuard featureKey="trainer_algoplay" label="AlgoPlay">
                                <AlgoPlayHub />
                            </TrainerFeatureGuard>
                        </MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/trainer/practice-exams" element={
                    <ProtectedRoute allowedRoles={['trainer', ...ALL_ADMINS]}>
                        <MainLayout>
                            <TrainerFeatureGuard featureKey="trainer_practice_exams" label="Practice Exams">
                                <AdminPracticeExams />
                            </TrainerFeatureGuard>
                        </MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/trainer/batches/:batchId" element={
                    <ProtectedRoute allowedRoles={['trainer']}>
                        <MainLayout><BatchDetail /></MainLayout>
                    </ProtectedRoute>
                } />

                <Route path="/trainer/attendance" element={
                    <ProtectedRoute allowedRoles={['trainer']}>
                        <MainLayout><TrainerAttendance /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/trainer/attendance/mark/:batchId" element={
                    <ProtectedRoute allowedRoles={['trainer']}>
                        <MainLayout><MarkAttendance /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/trainer/attendance/history/:batchId" element={
                    <ProtectedRoute allowedRoles={['trainer']}>
                        <MainLayout><AttendanceHistory /></MainLayout>
                    </ProtectedRoute>
                } />


                <Route path="/trainer/monitor/:key" element={
                    <ProtectedRoute allowedRoles={['trainer', ...ALL_ADMINS]}>
                        <MainLayout><WaitingRoom /></MainLayout>
                    </ProtectedRoute>
                } />
                <Route path="/trainer/room/:key" element={
                    <ProtectedRoute allowedRoles={['trainer', ...ALL_ADMINS]}>
                        <MainLayout><WaitingRoom /></MainLayout>
                    </ProtectedRoute>
                } />
                
                {/* Sarcastic 404 Fallback Route */}
                <Route path="*" element={<NotFound />} />
            </Routes>
        </Router>
    );
}

export default App;
