import { Navigate, Route, Routes } from 'react-router-dom';
import { AlertTriangle, BarChart3, Bell, BookOpen, CalendarCheck, Calculator, ClipboardList, Crosshair, FileClock, FilePlus2, FileText, GraduationCap, History, LayoutDashboard, Library, MapPin, Megaphone, Newspaper, PenLine, ToggleRight, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../layouts/DashboardLayout';
import { Spinner } from '../components/ui';
import Landing from '../pages/Landing';
import Login from '../pages/Login';
import ForgotPassword from '../pages/ForgotPassword';
import ResetPassword from '../pages/ResetPassword';
import Profile from '../pages/Profile';
import Updates from '../pages/Updates';
import StudentDashboard from '../dashboards/student/StudentDashboard';
import StudentAttendance from '../dashboards/student/Attendance';
import Marks from '../dashboards/student/Marks';
import Result from '../dashboards/student/Result';
import ResultHistory from '../dashboards/student/ResultHistory';
import Arrears from '../dashboards/student/Arrears';
import Resources from '../dashboards/student/Resources';
import LeaveRequest from '../dashboards/student/LeaveRequest';
import StaffDashboard from '../dashboards/staff/StaffDashboard';
import StudentAttendanceMgmt from '../dashboards/staff/StudentAttendanceMgmt';
import StudyMaterialMgmt from '../dashboards/staff/StudyMaterialMgmt';
import RequestsLetters from '../dashboards/staff/RequestsLetters';
import MarksEntry from '../dashboards/staff/MarksEntry';
import SelfAttendance from '../dashboards/staff/SelfAttendance';
import LeaveLetter from '../dashboards/staff/LeaveLetter';
import Students from '../dashboards/staff/Students';
import AdminDashboard from '../dashboards/admin/AdminDashboard';
import { AdminStaff, AdminStudents } from '../dashboards/admin/AdminPeople';
import AdminPerformance from '../dashboards/admin/AdminPerformance';
import AdminSettings from '../dashboards/admin/AdminSettings';
import CourseManagement from '../dashboards/admin/CourseManagement';
import AlertManagement from '../dashboards/admin/AlertManagement';
import MarkControl from '../dashboards/admin/MarkControl';

// Navigation: Student 8 modules + profile (Marks replaces Attendance Mistake Request), Staff 9 + profile (+ CIA Marks Entry), Admin 9 + profile (+ CIA Mark Entry Control).
const STUDENT_NAV = [
  { to: '', label: 'Dashboard', icon: LayoutDashboard, end: true }, { to: '/attendance', label: 'Attendance Overview', icon: CalendarCheck }, { to: '/marks', label: 'Marks', icon: ClipboardList },
  { to: '/result', label: 'SGPA and CGPA Calculator', icon: Calculator }, { to: '/result-history', label: 'Semester History', icon: History }, { to: '/arrears', label: 'Arrear Management', icon: AlertTriangle },
  { to: '/leave', label: 'Leave Request', icon: FilePlus2 }, { to: '/updates', label: 'Events and News', icon: Newspaper, badge: true },
];
const STAFF_NAV = [
  { to: '', label: 'Dashboard', icon: LayoutDashboard, end: true }, { to: '/attendance', label: 'Student Attendance', icon: CalendarCheck }, { to: '/requests', label: 'Leave and Correction Letters', icon: FileClock }, { to: '/materials', label: 'Study Material Management', icon: Library }, { to: '/marks', label: 'CIA Marks Entry', icon: PenLine },
  { to: '/students', label: 'Students', icon: Users }, { to: '/self-attendance', label: 'Location-Based Attendance', icon: MapPin }, { to: '/leave-letter', label: 'Leave Letter Generator', icon: FileText }, { to: '/updates', label: 'Notifications and Responses', icon: Bell, badge: true },
];
const ADMIN_NAV = [
  { to: '', label: 'Dashboard', icon: LayoutDashboard, end: true }, { to: '/students', label: 'Student Account Management', icon: GraduationCap }, { to: '/staff', label: 'Staff Account Management', icon: Users }, { to: '/courses', label: 'Course Management', icon: BookOpen },
  { to: '/performance', label: 'Academic Performance', icon: BarChart3 }, { to: '/marks', label: 'CIA Mark Entry Control', icon: ToggleRight }, { to: '/alerts', label: 'Alert Management', icon: Megaphone }, { to: '/location', label: 'Campus Location Settings', icon: MapPin }, { to: '/radius', label: 'Geofence Radius Settings', icon: Crosshair },
];

function Guard({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />; if (!user) return <Navigate to="/" replace />; if (user.role !== role) return <Navigate to={`/${user.role}`} replace />;
  return children;
}
const Shell = ({ role, nav, label }) => <Guard role={role}><DashboardLayout nav={nav} roleLabel={label} /></Guard>;

export default function AppRoutes() {
  const { loading } = useAuth();
  if (loading) return <Spinner />;
  return (
    <Routes>
      <Route path="/" element={<Landing />} /><Route path="/login/:role" element={<Login />} /><Route path="/forgot-password/:role?" element={<ForgotPassword />} /><Route path="/reset-password/:token" element={<ResetPassword />} />
      <Route path="/student" element={<Shell role="student" nav={STUDENT_NAV} label="Student" />}>
        <Route index element={<StudentDashboard />} /><Route path="attendance" element={<StudentAttendance />} /><Route path="marks" element={<Marks />} /><Route path="result" element={<Result />} /><Route path="result-history" element={<ResultHistory />} />
        <Route path="arrears" element={<Arrears />} /><Route path="resources/:courseId" element={<Resources />} /><Route path="leave" element={<LeaveRequest />} /><Route path="updates" element={<Updates />} /><Route path="profile" element={<Profile />} />
      </Route>
      <Route path="/staff" element={<Shell role="staff" nav={STAFF_NAV} label="Staff" />}>
        <Route index element={<StaffDashboard />} /><Route path="attendance" element={<StudentAttendanceMgmt />} /><Route path="requests" element={<RequestsLetters />} /><Route path="materials" element={<StudyMaterialMgmt />} /><Route path="marks" element={<MarksEntry />} />
        <Route path="students" element={<Students />} /><Route path="self-attendance" element={<SelfAttendance />} /><Route path="leave-letter" element={<LeaveLetter />} /><Route path="updates" element={<Updates />} /><Route path="profile" element={<Profile />} />
      </Route>
      <Route path="/admin" element={<Shell role="admin" nav={ADMIN_NAV} label="Administrator" />}>
        <Route index element={<AdminDashboard />} /><Route path="students" element={<AdminStudents />} /><Route path="staff" element={<AdminStaff />} /><Route path="courses" element={<CourseManagement />} /><Route path="performance" element={<AdminPerformance />} /><Route path="marks" element={<MarkControl />} />
        <Route path="alerts" element={<AlertManagement />} /><Route path="location" element={<AdminSettings section="location" />} /><Route path="radius" element={<AdminSettings section="radius" />} /><Route path="updates" element={<Updates />} /><Route path="profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
