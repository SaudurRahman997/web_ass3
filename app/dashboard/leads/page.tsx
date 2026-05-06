'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ILead } from '@/types';
import { formatBudget } from '@/lib/scoring';
import { useSession } from 'next-auth/react';

const STATUS_COLORS: Record<string, string> = {
  new: '#7B8CDE',
  contacted: '#D4A843',
  qualified: '#5BB5E6',
  proposal: '#A78BFA',
  closed: '#2ECC8A',
  lost: '#E84560',
};

export default function LeadsPage() {
  const { data: session } = useSession();
  const [leads, setLeads] = useState<ILead[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', scoreLevel: '', search: '' });
  const [deleting, setDeleting] = useState<string | null>(null);

  async function fetchLeads() {
    setLoading(true);
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.scoreLevel) params.set('scoreLevel', filters.scoreLevel);
    if (filters.search) params.set('search', filters.search);
    const res = await fetch(`/api/leads?${params}`);
    const data = await res.json();
    setLeads(data);
    setLoading(false);
  }

  useEffect(() => { fetchLeads(); }, [filters]);

  async function deleteLead(id: string) {
    if (!confirm('Delete this lead?')) return;
    setDeleting(id);
    await fetch(`/api/leads/${id}`, { method: 'DELETE' });
    setLeads(l => l.filter(x => x._id !== id));
    setDeleting(null);
  }

  const highPriority = leads.filter(l => l.scoreLevel === 'high');
  const others = leads.filter(l => l.scoreLevel !== 'high');

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-light mb-1" style={{ fontFamily: 'var(--font-display)' }}>Leads</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem' }}>
            {loading ? 'Loading...' : `${leads.length} total leads`}
          </p>
        </div>
        <Link href="/dashboard/leads/new" className="btn-primary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Add Lead
        </Link>
      </div>

      {/* Filters */}
      <div className="card p-4 mb-6 flex gap-4">
        <div className="flex-1">
          <input
            type="text"
            className="input-field"
            placeholder="🔍  Search leads..."
            value={filters.search}
            onChange={e => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <select
          className="input-field"
          style={{ width: 'auto', minWidth: '160px' }}
          value={filters.status}
          onChange={e => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="">All Statuses</option>
          <option value="new">New</option>
          <option value="contacted">Contacted</option>
          <option value="qualified">Qualified</option>
          <option value="proposal">Proposal</option>
          <option value="closed">Closed</option>
          <option value="lost">Lost</option>
        </select>
        <select
          className="input-field"
          style={{ width: 'auto', minWidth: '160px' }}
          value={filters.scoreLevel}
          onChange={e => setFilters({ ...filters, scoreLevel: e.target.value })}
        >
          <option value="">All Priorities</option>
          <option value="high">High Priority</option>
          <option value="medium">Medium Priority</option>
          <option value="low">Low Priority</option>
        </select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="card p-4 h-16 loading-shimmer" />
          ))}
        </div>
      ) : leads.length === 0 ? (
        <div className="card p-16 text-center">
          <p className="text-5xl mb-4">📭</p>
          <p className="text-lg font-medium mb-2">No leads found</p>
          <p style={{ color: 'var(--text-secondary)' }}>Try adjusting your filters or <Link href="/dashboard/leads/new" style={{ color: 'var(--accent-gold)' }}>create a new lead</Link></p>
        </div>
      ) : (
        <>
          {/* High priority section */}
          {highPriority.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-sm font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-jade)' }}>
                  🔥 High Priority
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full"
                  style={{ background: 'rgba(46,204,138,0.1)', color: 'var(--accent-jade)', border: '1px solid rgba(46,204,138,0.2)' }}>
                  {highPriority.length}
                </span>
              </div>
              <LeadTable leads={highPriority} onDelete={deleteLead} deleting={deleting} isAdmin={session?.user.role === 'admin'} highlight />
            </div>
          )}

          {/* Other leads */}
          {others.length > 0 && (
            <div>
              {highPriority.length > 0 && (
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-sm font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Other Leads
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full"
                    style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}>
                    {others.length}
                  </span>
                </div>
              )}
              <LeadTable leads={others} onDelete={deleteLead} deleting={deleting} isAdmin={session?.user.role === 'admin'} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

function LeadTable({ leads, onDelete, deleting, isAdmin, highlight }: {
  leads: ILead[];
  onDelete: (id: string) => void;
  deleting: string | null;
  isAdmin: boolean;
  highlight?: boolean;
}) {
  return (
    <div className="card overflow-hidden" style={highlight ? { border: '1px solid rgba(46,204,138,0.2)' } : {}}>
      <table className="w-full">
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border)' }}>
            {['Lead', 'Property Interest', 'Budget', 'Status', 'Priority', 'Assigned To', 'Actions'].map(h => (
              <th key={h} className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {leads.map((lead, idx) => (
            <tr
              key={lead._id}
              className="fade-in transition-colors"
              style={{
                borderBottom: idx < leads.length - 1 ? '1px solid var(--border)' : 'none',
                animationDelay: `${idx * 0.04}s`,
              }}
            >
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
                    style={{ background: 'var(--bg-elevated)', color: lead.scoreLevel === 'high' ? 'var(--accent-jade)' : lead.scoreLevel === 'medium' ? 'var(--accent-gold)' : 'var(--text-secondary)' }}>
                    {lead.name[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{lead.name}</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{lead.email}</p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-secondary)', maxWidth: '180px' }}>
                <span className="truncate block">{lead.propertyInterest}</span>
              </td>
              <td className="px-4 py-3 text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                {formatBudget(lead.budget)}
              </td>
              <td className="px-4 py-3">
                <span className="status-badge text-xs px-2 py-1 rounded-full"
                  style={{
                    background: `${STATUS_COLORS[lead.status]}18`,
                    color: STATUS_COLORS[lead.status],
                    border: `1px solid ${STATUS_COLORS[lead.status]}35`,
                  }}>
                  {lead.status}
                </span>
              </td>
              <td className="px-4 py-3">
                <span className={`status-badge score-${lead.scoreLevel}`}>
                  {lead.scoreLevel === 'high' ? '🔥' : lead.scoreLevel === 'medium' ? '⚡' : '📋'} {lead.scoreLevel}
                </span>
              </td>
              <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                {typeof lead.assignedTo === 'object' && lead.assignedTo ? (lead.assignedTo as any).name : '—'}
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <Link
                    href={`/dashboard/leads/${lead._id}`}
                    className="text-xs px-3 py-1.5 rounded-md transition-all"
                    style={{ color: 'var(--accent-gold)', border: '1px solid rgba(212,168,67,0.3)' }}
                  >
                    View
                  </Link>
                  {isAdmin && (
                    <button
                      onClick={() => onDelete(lead._id)}
                      disabled={deleting === lead._id}
                      className="text-xs px-3 py-1.5 rounded-md transition-all"
                      style={{ color: 'var(--accent-crimson)', border: '1px solid rgba(232,69,96,0.3)' }}
                    >
                      {deleting === lead._id ? '...' : 'Delete'}
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
