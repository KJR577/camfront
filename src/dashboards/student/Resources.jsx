import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Eye, FileText, Info, Sparkles } from 'lucide-react';
import { Badge, Card, DataTable, Empty, ErrorBox, PageHeader, Spinner, Tabs } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import { downloadFile, errMsg, openFile } from '../../services/api';
import { fmtDate } from '../../utils/format';
import { listPdf } from '../../utils/pdf';

const PRI = { High: 'red', Medium: 'yellow', Low: 'gray' };
const TYPES = ['Study Notes', 'Unit Materials', 'Important Questions', 'Reference Documents'];
export default function Resources() {
  const { courseId } = useParams(), nav = useNavigate(), { toast } = useUI(), { data: d, loading, error, reload } = useFetch(`/student/courses/${courseId}/resources`), [tab, setTab] = useState('ai');
  if (loading && !d) return <Spinner />; if (error) return <ErrorBox text={error} onRetry={reload} />;
  const { course, materials, papers, analysis, college } = d;
  const uTitle = (n) => { const u = course.units.find((x) => x.number === n); return n ? `Unit ${n}${u ? ': ' + u.title : ''}` : 'General'; };
  const act = async (fn) => { try { await fn(); } catch (e) { toast.error(errMsg(e)); } };
  const Files = ({ items, kind, title }) => <DataTable rows={items} empty="Nothing uploaded yet" columns={[{ h: 'Title', r: (m) => <span className="flex items-center gap-2 font-medium text-slate-900"><FileText className="h-4 w-4 text-brand-500" />{title(m)}</span> }, { h: 'Unit', r: (m) => uTitle(m.unit) }, { h: 'Added', r: (m) => fmtDate(m.createdAt) },
    { h: '', r: (m) => <div className="flex gap-2"><button className="btn-secondary !px-2.5 !py-1" onClick={() => act(() => openFile(`/files/${kind}/${m._id}`))}><Eye className="h-4 w-4" />View</button><button className="btn-secondary !px-2.5 !py-1" onClick={() => act(() => downloadFile(`/files/${kind}/${m._id}?download=1`, (m.file && m.file.name) || 'file.pdf'))}><Download className="h-4 w-4" />Download</button></div> }]} />;
  const topicsPdf = () => listPdf('AI Important Topics', college, `${course.code} ${course.name}`, ['Unit', 'Topic', 'Priority', 'Asked', 'Years'], analysis.units.flatMap((u) => u.topics.map((t) => [uTitle(u.unit), t.topic, t.priority, t.frequency, t.years.join(', ')]))).save(`AI-Topics-${course.code}.pdf`);
  const repeatedPdf = () => listPdf('Repeated Questions', college, `${course.code} ${course.name}`, ['Question', 'Times', 'Years'], analysis.similarGroups.map((q) => [q.question, q.count, q.years.join(', ')])).save(`Repeated-${course.code}.pdf`);
  const tabs = [{ key: 'ai', label: '✨ AI Recommendations' }, { key: 'papers', label: 'Previous Question Papers', count: papers.length }, ...TYPES.map((t) => ({ key: t, label: t, count: materials.filter((m) => m.resourceType === t).length })), { key: 'rep', label: 'Repeated Questions' }];
  return (
    <>
      <button className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800" onClick={() => nav(-1)}><ArrowLeft className="h-4 w-4" />Back</button>
      <PageHeader icon={Sparkles} title={`${course.name} (${course.code})`} subtitle="Study resources managed by your staff" />
      <div className="mb-5"><Tabs value={tab} onChange={setTab} tabs={tabs} /></div>
      {tab === 'ai' && <Card title="Unit-wise AI study recommendations" action={analysis && <button className="btn-secondary !py-1.5" onClick={topicsPdf}><Download className="h-4 w-4" />PDF</button>}>
        {!analysis ? <Empty icon={Sparkles} text="No AI analysis yet. It is created after staff upload previous-year question papers." /> : <>
          <p className="mb-4 text-sm text-slate-500">Based on <b>{analysis.papersCount}</b> paper(s) from {analysis.examYears.join(', ')} · {analysis.totalQuestions} questions · generated {fmtDate(analysis.generatedAt)}</p>
          <div className="space-y-4">{analysis.units.map((u) => <div key={u.unit} className="rounded-xl border border-slate-200 p-4"><p className="mb-3 font-semibold text-slate-900">{uTitle(u.unit)} <span className="text-xs font-normal text-slate-400">· {u.questionCount} questions</span></p>
            <DataTable rows={u.topics} rowKey={(t, i) => i} columns={[{ h: 'Important topic', r: (t) => <span className="whitespace-normal font-medium">{t.topic}</span> }, { h: 'Priority', r: (t) => <Badge tone={PRI[t.priority]}>{t.priority} Priority</Badge> }, { h: 'Frequency', k: 'frequency' }, { h: 'Years', r: (t) => t.years.join(', ') }]} /></div>)}</div>
          <div className="mt-5 flex gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800"><Info className="h-4 w-4 shrink-0" /><div><p className="font-semibold">AI-generated study guidance based on uploaded previous-year papers.</p>{analysis.notes.map((n, i) => <p key={i}>{n}</p>)}</div></div></>}
      </Card>}
      {tab === 'papers' && <Card title="Previous-year question papers"><Files items={papers} kind="paper" title={(p) => `Question paper ${p.examYear}`} /></Card>}
      {TYPES.includes(tab) && <Card title={tab}><Files items={materials.filter((m) => m.resourceType === tab)} kind="material" title={(m) => m.title} /></Card>}
      {tab === 'rep' && <Card title="Repeated questions" action={analysis && analysis.similarGroups.length > 0 && <button className="btn-secondary !py-1.5" onClick={repeatedPdf}><Download className="h-4 w-4" />PDF</button>}>
        {analysis && analysis.similarGroups.length ? <DataTable rows={analysis.similarGroups} rowKey={(r, i) => i} columns={[{ h: 'Question', r: (q) => <span className="whitespace-normal">{q.question}</span> }, { h: 'Times asked', k: 'count' }, { h: 'Years', r: (q) => q.years.join(', ') }]} /> : <Empty text="No repeated questions detected yet" />}</Card>}
    </>
  );
}
