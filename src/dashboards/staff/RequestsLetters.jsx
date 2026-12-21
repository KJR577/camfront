import { useState } from 'react';
import { FileClock } from 'lucide-react';
import { PageHeader, Tabs } from '../../components/ui';
import StudentLeaves from './StudentLeaves';
import Corrections from './Corrections';

// One module for both student letters: leave requests and attendance-correction requests. The class mentor accepts or rejects them here.
export default function RequestsLetters() {
  const [tab, setTab] = useState('leave');
  return (
    <>
      <PageHeader icon={FileClock} title="Student Leave and Attendance Correction Request Letters" subtitle="Accept or reject the letters sent by the students you mentor" />
      <div className="mb-5"><Tabs value={tab} onChange={setTab} tabs={[{ key: 'leave', label: '📝 Leave letters' }, { key: 'correction', label: '📋 Attendance correction letters' }]} /></div>
      {tab === 'leave' ? <StudentLeaves embedded /> : <Corrections embedded />}
    </>
  );
}
