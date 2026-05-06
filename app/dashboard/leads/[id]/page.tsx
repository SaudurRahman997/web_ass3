'use client';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { ILead } from '@/types';
import { formatBudget, calculateLeadScore } from '@/lib/scoring';

const STATUS_COLORS: Record<string, string> = {
  new: '#7B8CDE', contacted: '#D4A843', qualified: '#5BB5E6',
  proposal: '#A78BFA', closed: '#2ECC8A', lost: '#E84560',
};

export default function LeadDetailPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { data: session } = useSession();
  const [lead, setLead] = useState<ILead | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/leads/${id}`).then(r => r.json()).then(data => {
      if (data.error) { router.push('/dashboard/leads'); return; }
      setLead(data);
      setForm({
        name: data.name, email: data.email, propertyInterest: data.propertyInterest,
        budget: data.budget, status: data.status, notes: data.notes || '',
        assignedTo: typeof data.assignedTo === 'object' ? data.assignedTo?._id || '' : data.assignedTo || '',
      });
      setLoading(false);
    });

    if (session?.user.role === 'admin') {
      fetch('/api/users').then(r => r.json()).then(setUsers);
    }
  }, [id]);

  async function handleSave() {
    setSaving(true);
    setError('');
    const res = await fetch(`/api/leads/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, budget: Number(form.budget) }),
    });
    if (res.ok) {
      const updated = await res.json();
      setLead(updated);
      setEditing(false);
    } else {
      const d = await res.json();
      setError(d.error);
    }
    setSaving(false);
  }

  async function handleDelete() {
    if (!confirm('Permanently delete this lead?')) return;
    await fetch(`/api/leads/${id}`, { method: 'DELETE' });
    router.push('/dashboard/leads');
  }

  if (loading) {
    return (
      <div className="p-8 max-w-2xl">
        {[...Array(6)].map((_, i) => <div key={i} className="card h-12 mb-4 loading-shimmer" />)}
      </div>
    );
  }
  if (!lead) return null;

  const scorePreview = form.budget ? calculateLeadScore(Number(form.budget)) : null;

  return (
    <div className="p-8 max-w-2xl">
      {/* Header */}
      <div className="mb-8">
        <Link href="/dashboard/leads" className="text-sm flex items-center gap-2 mb-4 w-fit"
          style={{ color: 'var(--text-secondary)' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
          Back to Leads
        </Link>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-light mb-2" style={{ fontFamily: 'var(--font-display)' }}>
              {lead.name}
            </h1>
            <div className="flex items-center gap-3">
              <span className={`status-badge score-${lead.scoreLevel}`}>
                {lead.scoreLevel === 'high' ? '🔥' : lead.scoreLevel === 'medium' ? '⚡' : '📋'}
                {' '}{lead.scoreLevel} priority
              </span>
              <span className="status-badge"
                style={{
                  background: `${STATUS_COLORS[lead.status]}18`,
                  color: STATUS_COLORS[lead.status],
                  border: `1px solid ${STATUS_COLORS[lead.status]}35`,
                }}>
                {lead.status}
              </span>
              <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Score: {lead.score}/100
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            {!editing ? (
              <>
                <button onClick={() => setEditing(true)} className="btn-secondary">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                  </svg>
                  Edit
                </button>
                {session?.user.role === 'admin' && (
                  <button onClick={handleDelete} className="btn-danger">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
                      <path d="M10 11v6M14 11v6M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
                    </svg>
                    Delete
                  </button>
                )}
              </>
            ) : (
              <>
                <button onClick={handleSave} className="btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button onClick={() => setEditing(false)} className="btn-secondary">Cancel</button>
              </>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg text-sm"
          style={{ background: 'rgba(232,69,96,0.1)', border: '1px solid rgba(232,69,96,0.3)', color: 'var(--accent-crimson)' }}>
          {error}
        </div>
      )}

      {/* Score preview when editing */}
      {editing && scorePreview && (
        <div className={`card p-3 mb-4 flex items-center gap-3 score-${scorePreview.level} fade-in`}>
          <span>{scorePreview.level === 'high' ? '🔥' : scorePreview.level === 'medium' ? '⚡' : '📋'}</span>
          <span className="text-sm">{scorePreview.label} — Score {scorePreview.score}/100 ({formatBudget(Number(form.budget))})</span>
        </div>
      )}

      <div className="card p-6 space-y-5">
        {editing ? (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Full Name</label>
                <input type="text" className="input-field" value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className="label">Email</label>
                <input type="email" className="input-field" value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="label">Property Interest</label>
              <input type="text" className="input-field" value={form.propertyInterest}
                onChange={e => setForm({ ...form, propertyInterest: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Budget (USD)</label>
                <input type="number" className="input-field" value={form.budget}
                  onChange={e => setForm({ ...form, budget: e.target.value })} />
              </div>
              <div>
                <label className="label">Status</label>
                <select className="input-field" value={form.status}
                  onChange={e => setForm({ ...form, status: e.target.value })}>
                  {['new','contacted','qualified','proposal','closed','lost'].map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
            {session?.user.role === 'admin' && (
              <div>
                <label className="label">Assign To</label>
                <select className="input-field" value={form.assignedTo}
                  onChange={e => setForm({ ...form, assignedTo: e.target.value })}>
                  <option value="">Unassigned</option>
                  {users.map(u => (
                    <option key={u._id} value={u._id}>{u.name} ({u.role})</option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="label">Notes</label>
              <textarea className="input-field" rows={4} value={form.notes}
                onChange={e => setForm({ ...form, notes: e.target.value })}
                style={{ resize: 'vertical' }} />
            </div>
          </>
        ) : (
          <>
            <InfoRow label="Email" value={lead.email} />
            <InfoRow label="Property Interest" value={lead.propertyInterest} />
            <InfoRow label="Budget" value={<span style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>{formatBudget(lead.budget)}</span>} />
            <InfoRow label="Status" value={
              <span className="status-badge"
                style={{ background: `${STATUS_COLORS[lead.status]}18`, color: STATUS_COLORS[lead.status], border: `1px solid ${STATUS_COLORS[lead.status]}35` }}>
                {lead.status}
              </span>
            } />
            <InfoRow label="Assigned To" value={
              typeof lead.assignedTo === 'object' && lead.assignedTo
                ? (lead.assignedTo as any).name
                : <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>
            } />
            <InfoRow label="Created" value={new Date(lead.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })} />
            {lead.notes && (
              <div>
                <p className="label">Notes</p>
                <p className="text-sm" style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>{lead.notes}</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-1" style={{ borderBottom: '1px solid var(--border)' }}>
      <span className="text-sm" style={{ color: 'var(--text-muted)', minWidth: '140px' }}>{label}</span>
      <span className="text-sm flex-1 text-right" style={{ color: 'var(--text-primary)' }}>{value}</span>
    </div>
  );
}
