'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { calculateLeadScore, formatBudget } from '@/lib/scoring';

export default function NewLeadPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '', email: '', propertyInterest: '', budget: '',
    status: 'new', notes: '', assignedTo: '',
  });

  const budgetNum = Number(form.budget) || 0;
  const preview = budgetNum > 0 ? calculateLeadScore(budgetNum) : null;

  useEffect(() => {
    if (session?.user.role === 'admin') {
      fetch('/api/users').then(r => r.json()).then(setUsers);
    }
  }, [session]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const res = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, budget: Number(form.budget) }),
    });

    if (res.ok) {
      router.push('/dashboard/leads');
    } else {
      const data = await res.json();
      setError(data.error || 'Failed to create lead');
      setLoading(false);
    }
  }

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
        <h1 className="text-3xl font-light" style={{ fontFamily: 'var(--font-display)' }}>New Lead</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem' }}>
          Score is automatically calculated from budget
        </p>
      </div>

      {/* Score preview */}
      {preview && (
        <div className={`card p-4 mb-6 flex items-center gap-3 fade-in score-${preview.level}`}>
          <span className="text-2xl">
            {preview.level === 'high' ? '🔥' : preview.level === 'medium' ? '⚡' : '📋'}
          </span>
          <div>
            <p className="font-semibold text-sm">{preview.label}</p>
            <p className="text-xs opacity-75">
              Budget {formatBudget(budgetNum)} → Score {preview.score}/100
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-6 p-3 rounded-lg text-sm"
          style={{ background: 'rgba(232,69,96,0.1)', border: '1px solid rgba(232,69,96,0.3)', color: 'var(--accent-crimson)' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card p-6 space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Full Name *</label>
            <input type="text" className="input-field" placeholder="Jane Doe"
              value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label className="label">Email Address *</label>
            <input type="email" className="input-field" placeholder="jane@example.com"
              value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
          </div>
        </div>

        <div>
          <label className="label">Property Interest *</label>
          <input type="text" className="input-field" placeholder="3BR penthouse in Dubai Marina"
            value={form.propertyInterest} onChange={e => setForm({ ...form, propertyInterest: e.target.value })} required />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Budget (USD) *</label>
            <input type="number" className="input-field" placeholder="15000000" min="0"
              value={form.budget} onChange={e => setForm({ ...form, budget: e.target.value })} required />
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              &gt;20M = High · 10M–20M = Medium · &lt;10M = Low
            </p>
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input-field" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="qualified">Qualified</option>
              <option value="proposal">Proposal Sent</option>
              <option value="closed">Closed</option>
              <option value="lost">Lost</option>
            </select>
          </div>
        </div>

        {session?.user.role === 'admin' && (
          <div>
            <label className="label">Assign To</label>
            <select className="input-field" value={form.assignedTo} onChange={e => setForm({ ...form, assignedTo: e.target.value })}>
              <option value="">Unassigned</option>
              {users.map(u => (
                <option key={u._id} value={u._id}>{u.name} ({u.role})</option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="label">Notes</label>
          <textarea
            className="input-field"
            placeholder="Add any relevant notes about this lead..."
            rows={4}
            value={form.notes}
            onChange={e => setForm({ ...form, notes: e.target.value })}
            style={{ resize: 'vertical' }}
          />
        </div>

        <div className="flex gap-3 pt-2">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? (
              <>
                <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                </svg>
                Creating...
              </>
            ) : 'Create Lead'}
          </button>
          <Link href="/dashboard/leads" className="btn-secondary">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
