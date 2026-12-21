import { useMemo } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, History } from 'lucide-react';
import { Badge, Card, DataTable, ErrorBox, PageHeader, Spinner } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import api, { errMsg } from '../../services/api';
import { fmtDateTime } from '../../utils/format';
import { resultPdf } from '../../utils/pdf';

export default function ResultHistory() {
  const { toast } = useUI(), { data, loading, error, reload } = useFetch('/student/result/history');
  const chart = useMemo(() => (data || []).filter((r) => r.isLatest).sort((a, b) => a.semester - b.semester).map((r) => ({ name: `Sem ${r.semester}`, SGPA: r.sgpa, CGPA: r.cgpa })), [data]);
  if (loading && !data) return <Spinner />; if (error) return <ErrorBox text={error} onRetry={reload} />;
  const pdf = async (r) => { try { resultPdf((await api.get(`/student/result/${r._id}`)).data).save(`Semester-${r.semester}-Result-v${r.version}.pdf`); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <>
      <PageHeader icon={History} title="Semester Result History" subtitle="Every saved semester is stored separately and never overwritten. Student-entered / Unverified." />
      {chart.length > 0 && <Card title="SGPA and CGPA by semester" className="mb-6"><ResponsiveContainer width="100%" height={260}><LineChart data={chart}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" fontSize={12} /><YAxis domain={[0, 10]} fontSize={12} /><Tooltip /><Legend /><Line type="monotone" dataKey="SGPA" stroke="#2563eb" strokeWidth={2.5} dot /><Line type="monotone" dataKey="CGPA" stroke="#16a34a" strokeWidth={2.5} dot /></LineChart></ResponsiveContainer></Card>}
      <Card><DataTable pageSize={10} rows={data} empty="No semester has been saved yet. Open the Result page to enter your marks." columns={[
        { h: 'Semester', r: (r) => `Semester ${r.semester}` }, { h: 'Version', r: (r) => <span className="flex items-center gap-2">v{r.version}{r.isLatest ? <Badge tone="green">Latest</Badge> : <Badge>Earlier</Badge>}</span> },
        { h: 'SGPA', k: 'sgpa' }, { h: 'Cumulative CGPA', k: 'cgpa' }, { h: 'Courses', k: 'totalCourses' }, { h: 'Pending arrears', r: (r) => <Badge tone={r.pendingArrears ? 'red' : 'green'}>{r.pendingArrears}</Badge> },
        { h: 'Calculated', r: (r) => fmtDateTime(r.calculatedAt) }, { h: '', r: (r) => <button className="btn-secondary !px-2.5 !py-1" onClick={() => pdf(r)}><Download className="h-4 w-4" />PDF</button> }]} /></Card>
    </>
  );
}
