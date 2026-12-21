import { useRef, useState } from 'react';
import { Camera, UserCircle } from 'lucide-react';
import { Card, ErrorBox, PageHeader, Spinner } from '../components/ui';
import Avatar from '../components/Avatar';
import useFetch from '../hooks/useFetch';
import { useAuth } from '../context/AuthContext';
import { useUI } from '../context/UIContext';
import api, { errMsg } from '../services/api';

// Profile page for every role. It shows details and the profile image only. There is NO password option here:
// passwords are changed only through "Forgot Password" on the login pages.
export default function Profile() {
  const { user, setUser } = useAuth(), { toast } = useUI(), ref = useRef(), [ver, setVer] = useState(0);
  const { data, loading, error } = useFetch(user.role === 'admin' ? '/auth/me' : `/${user.role}/profile`);
  if (loading) return <Spinner />; if (error) return <ErrorBox text={error} />;
  const dob = data.dob ? new Date(data.dob).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
  const rows = user.role === 'student' ? [['Name', data.name], ['Email', data.email], ['Registration No. / DNO', data.regNo], ['Department', data.department], ['Programme', data.programme], ['Level', data.level], ['Class', data.classGroup], ['Year / Semester', `Year ${data.year} · Semester ${data.semester}`], ['Admission year', data.admissionYear], ['Academic year', data.academicYear], ['Class mentor', data.mentor], ['Gender', data.gender], ['Date of birth', dob], ['Blood group', data.bloodGroup], ['Phone', data.phone], ['Guardian', data.guardianName], ['Guardian phone', data.guardianPhone], ['Address', data.address]]
    : user.role === 'staff' ? [['Name', data.name], ['Email', data.email], ['Staff ID', data.staffId], ['Department', data.department], ['Designation', data.designation], ['Contact', data.phone], ['Current semester', data.currentSemester]]
    : [['Name', data.name], ['Email', data.email], ['Role', 'Administrator']];
  const upload = async (e) => { const f = e.target.files[0]; if (!f) return; const fd = new FormData(); fd.append('photo', f); try { await api.post('/auth/photo', fd); setUser({ ...user, hasPhoto: true }); setVer(ver + 1); toast.success('Profile image updated'); } catch (er) { toast.error(errMsg(er)); } };
  return (
    <>
      <PageHeader icon={UserCircle} title="My profile" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="flex flex-col items-center text-center"><Avatar name={user.name} hasPhoto={user.hasPhoto} size="h-28 w-28" text="text-3xl" version={ver} /><p className="mt-3 font-semibold text-slate-900">{user.name}</p>
          <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={upload} /><button className="btn-secondary mt-4" onClick={() => ref.current.click()}><Camera className="h-4 w-4" />Change photo</button></Card>
        <Card title="Details" className="lg:col-span-2"><dl className="grid gap-4 sm:grid-cols-2">{rows.map(([k, v]) => <div key={k}><dt className="text-xs uppercase tracking-wide text-slate-400">{k}</dt><dd className="font-medium text-slate-800">{v || '—'}</dd></div>)}</dl>
          <p className="mt-5 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">To change your password, log out and use <b>Forgot Password</b> on your login page. A secure reset link will be sent to your registered email.</p></Card>
      </div>
    </>
  );
}
