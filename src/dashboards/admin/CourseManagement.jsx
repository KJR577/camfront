import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { PageHeader, Tabs } from '../../components/ui';
import { AdminCourses, AdminGrading, AdminSemesters } from './AdminAcademic';

// One module: the courses (create / delete), plus the grading rules and semester terms the course results depend on.
export default function CourseManagement() {
  const [tab, setTab] = useState('courses');
  return (
    <>
      <PageHeader icon={BookOpen} title="Course Management" subtitle="Create or delete courses. Students choose from these lists on the SGPA/CGPA Result page." />
      <div className="mb-5"><Tabs value={tab} onChange={setTab} tabs={[{ key: 'courses', label: '📚 Courses' }, { key: 'grading', label: '🎓 Grading rules' }, { key: 'terms', label: '📅 Semester terms' }]} /></div>
      {tab === 'courses' && <AdminCourses embedded />}{tab === 'grading' && <AdminGrading embedded />}{tab === 'terms' && <AdminSemesters embedded />}
    </>
  );
}
