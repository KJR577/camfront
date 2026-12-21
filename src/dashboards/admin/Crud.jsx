import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Card, DataTable, ErrorBox, Field, Modal, Spinner } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { useUI } from '../../context/UIContext';
import api, { errMsg } from '../../services/api';

function Opts({ field, register }) {
  const { data } = useFetch(field.from.url);
  return <select className="input" {...register(field.key)}><option value="">Select…</option>{(data && (data.rows || data) || []).map((o) => <option key={o._id} value={o._id}>{field.from.label(o)}</option>)}</select>;
}
const idOf = (v) => (v && typeof v === 'object' ? v._id : v);

// Generic admin CRUD: React Hook Form + Zod validation generated from the field list.
// fields: [{ key, label, type: text|number|date|textarea|checkbox, options, from:{url,label}, required, hint, full }]
export default function Crud({ title, endpoint, columns, fields, addLabel = 'Add', canDelete = true, deleteLabel = 'Delete', transform, pageSize = 10 }) {
  const { toast, confirm } = useUI(), { data, loading, error, reload } = useFetch(endpoint);
  const [open, setOpen] = useState(false), [editId, setEditId] = useState(null);
  const schema = useMemo(() => z.object(Object.fromEntries(fields.map((f) => {
    let t = f.type === 'checkbox' ? z.boolean().optional() : f.type === 'number' ? z.string().refine((v) => (f.required ? v !== '' : true) && (v === '' || !Number.isNaN(Number(v))), 'Enter a valid number') : f.required ? z.string().trim().min(1, `${f.label} is required`) : z.string().optional();
    return [f.key, t];
  }))), [fields]);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });
  const openForm = (row) => {
    setEditId(row ? row._id : null);
    reset(Object.fromEntries(fields.map((f) => [f.key, row ? (f.type === 'date' ? String(row[f.key] || '').slice(0, 10) : f.from ? idOf(row[f.key]) || '' : f.type === 'checkbox' ? !!row[f.key] : row[f.key] ?? '') : f.type === 'checkbox' ? false : ''])));
    setOpen(true);
  };
  const save = async (v) => {
    const body = { ...v }; fields.forEach((f) => { if (f.type === 'number' && body[f.key] !== '') body[f.key] = Number(body[f.key]); if (body[f.key] === '' && !f.required) delete body[f.key]; });
    try { if (editId) await api.put(`${endpoint}/${editId}`, transform ? transform(body) : body); else await api.post(endpoint, transform ? transform(body) : body); toast.success('Saved'); setOpen(false); reload(); } catch (e) { toast.error(errMsg(e)); }
  };
  const del = async (row) => { if (await confirm(`${deleteLabel} this record?`, { danger: true, confirmText: deleteLabel })) try { await api.delete(`${endpoint}/${row._id}`); toast.success('Done'); reload(); } catch (e) { toast.error(errMsg(e)); } };
  const cols = [...columns, { h: '', r: (r) => <div className="flex gap-2"><button className="btn-secondary !px-2.5 !py-1" onClick={() => openForm(r)} aria-label="Edit"><Pencil className="h-4 w-4" /></button>{canDelete && <button className="btn-secondary !px-2.5 !py-1 !text-red-600" onClick={() => del(r)} aria-label={deleteLabel}><Trash2 className="h-4 w-4" /></button>}</div> }];
  return (
    <Card title={title} action={<button className="btn-primary !py-1.5" onClick={() => openForm(null)}><Plus className="h-4 w-4" />{addLabel}</button>}>
      {loading && !data ? <Spinner /> : error ? <ErrorBox text={error} onRetry={reload} /> : <DataTable rows={data} columns={cols} searchable pageSize={pageSize} />}
      <Modal open={open} onClose={() => setOpen(false)} title={editId ? `Edit ${title}` : `${addLabel} ${title}`}>
        <form onSubmit={handleSubmit(save)} className="grid gap-4 sm:grid-cols-2" noValidate>
          {fields.map((f) => <Field key={f.key} label={f.label} hint={f.hint} className={f.full || f.type === 'textarea' ? 'sm:col-span-2' : ''}>
            {f.from ? <Opts field={f} register={register} /> : f.options ? <select className="input" {...register(f.key)}><option value="">Select…</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
              : f.type === 'textarea' ? <textarea className="input min-h-24" {...register(f.key)} /> : f.type === 'checkbox' ? <input type="checkbox" {...register(f.key)} /> : <input className="input" type={f.type || 'text'} step={f.type === 'number' ? 'any' : undefined} {...register(f.key)} />}
            {errors[f.key] && <span className="text-xs text-red-600">{errors[f.key].message}</span>}</Field>)}
          <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" disabled={isSubmitting}>Save</button></div>
        </form>
      </Modal>
    </Card>
  );
}
