import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import dbConnect from '@/lib/db';
import Lead from '@/models/Lead';
import { formatBudget } from '@/lib/scoring';
import Link from 'next/link';

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  await dbConnect();

  const query: any = session?.user.role === 'agent' ? { assignedTo: session?.user.id } : {};

  const [total, high, medium, low, recent] = await Promise.all([
    Lead.countDocuments(query),
    Lead.countDocuments({ ...query, scoreLevel: 'high' }),
    Lead.countDocuments({ ...query, scoreLevel: 'medium' }),
    Lead.countDocuments({ ...query, scoreLevel: 'low' }),
    Lead.find(query)
      .populate('assignedTo', 'name')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  const statusCounts = await Lead.aggregate([
    { $match: query },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const statusMap: Record<string, number> = {};
  statusCounts.forEach(s => { statusMap[s._id] = s.count; });

  const scoreColor: Record<string, string> = {
    high: 'var(--accent-jade)',
    medium: 'var(--accent-gold)',
    low: 'var(--text-secondary)',
  };

  const statusColors: Record<string, string> = {
    new: '#7B8CDE',
    contacted: 'var(--accent-gold)',
    qualified: '#5BB5E6',
    proposal: '#A78BFA',
    closed: 'var(--accent-jade)',
    lost: 'var(--accent-crimson)',
  };

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-light mb-1" style={{ fontFamily: 'var(--font-display)' }}>
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'},{' '}
            <span style={{ color: 'var(--accent-gold)' }}>{session?.user.name?.split(' ')[0]}</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem' }}>
            Here's what's happening with your leads
          </p>
        </div>
        <Link href="/dashboard/leads/new" className="btn-primary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          New Lead
        </Link>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Leads', value: total, icon: '👥', color: '#7B8CDE' },
          { label: 'High Priority', value: high, icon: '🔥', color: 'var(--accent-jade)' },
          { label: 'Medium Priority', value: medium, icon: '⚡', color: 'var(--accent-gold)' },
          { label: 'Low Priority', value: low, icon: '📋', color: 'var(--text-secondary)' },
        ].map(stat => (
          <div key={stat.label} className="card p-5 fade-in">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xl">{stat.icon}</span>
              <span className="text-xs font-medium px-2 py-1 rounded-full"
                style={{ background: `${stat.color}18`, color: stat.color }}>
                active
              </span>
            </div>
            <p className="text-3xl font-bold mb-1" style={{ color: stat.color, fontFamily: 'var(--font-display)' }}>
              {stat.value}
            </p>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Recent leads */}
        <div className="col-span-2 card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold" style={{ fontFamily: 'var(--font-display)', fontSize: '1.125rem' }}>
              Recent Leads
            </h2>
            <Link href="/dashboard/leads" className="text-sm" style={{ color: 'var(--accent-gold)' }}>
              View all →
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="text-center py-10" style={{ color: 'var(--text-muted)' }}>
              <p className="text-4xl mb-3">📭</p>
              <p>No leads yet. <Link href="/dashboard/leads/new" style={{ color: 'var(--accent-gold)' }}>Add your first lead</Link></p>
            </div>
          ) : (
            <div className="space-y-3">
              {recent.map((lead: any) => (
                <Link
                  key={lead._id.toString()}
                  href={`/dashboard/leads/${lead._id}`}
                  className="flex items-center justify-between p-3 rounded-lg transition-all group"
                  style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
                      style={{ background: 'var(--bg-elevated)', color: scoreColor[lead.scoreLevel] }}>
                      {lead.name[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium group-hover:text-yellow-400 transition-colors">{lead.name}</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{lead.propertyInterest}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium" style={{ color: scoreColor[lead.scoreLevel] }}>
                      {formatBudget(lead.budget)}
                    </span>
                    <span className={`status-badge score-${lead.scoreLevel}`}>
                      {lead.scoreLevel}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Status breakdown */}
        <div className="card p-6">
          <h2 className="font-semibold mb-5" style={{ fontFamily: 'var(--font-display)', fontSize: '1.125rem' }}>
            By Status
          </h2>
          <div className="space-y-3">
            {['new', 'contacted', 'qualified', 'proposal', 'closed', 'lost'].map(status => {
              const count = statusMap[status] || 0;
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={status}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="capitalize" style={{ color: 'var(--text-secondary)' }}>{status}</span>
                    <span style={{ color: 'var(--text-primary)' }}>{count}</span>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-elevated)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${pct}%`, background: statusColors[status] }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
