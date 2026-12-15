import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import Navbar from '../components/Navbar';
import api from '../services/api';

// Chart colours: StrathMart's navy family plus marigold and green, checked for
// colour-blind separation (dataviz validator, all pairs, light surface).
const COLORS = ['#34609E', '#C78500', '#2E8B6B'];
const BAR = '#34609E';
const GRID = 'rgba(15, 29, 51, 0.08)';
const TICK = { fontSize: 12, fill: '#565B68' };
const TOOLTIP = {
  contentStyle: { borderRadius: 14, border: '1px solid rgba(15, 29, 51, 0.15)', boxShadow: '0 10px 30px -12px rgba(15, 29, 51, 0.16)', fontSize: 13 },
  cursor: { fill: 'rgba(15, 29, 51, 0.05)' },
};

function StatCard({ label, value, sublabel }) {
  return (
    <div className="card p-5 flex flex-col gap-1">
      <p className="eyebrow">{label}</p>
      <p className="font-display text-3xl font-extrabold tracking-tight text-ink">{value}</p>
      {sublabel && <p className="text-xs text-muted">{sublabel}</p>}
    </div>
  );
}

function ChartCard({ title, children }) {
  return (
    <div className="card p-5">
      <h3 className="text-xl font-bold text-ink mb-4">{title}</h3>
      <div style={{ width: '100%', height: 260 }}>{children}</div>
    </div>
  );
}

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchAnalytics() {
      try {
        const res = await api.get('/api/admin/analytics');
        setData(res.data);
      } catch (err) {
        setError(err.response?.data?.error || 'Could not load analytics.');
      } finally {
        setLoading(false);
      }
    }
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-cream">
        <Navbar />
        <div className="max-w-6xl mx-auto px-4 py-10">
          <p className="text-sm text-muted">Loading analytics…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-cream">
        <Navbar />
        <div className="max-w-6xl mx-auto px-4 py-10">
          <p className="alert alert-error">{error}</p>
        </div>
      </div>
    );
  }

  const totalUsers = data.users_by_role.reduce((sum, r) => sum + r.count, 0);
  const totalListings = data.listings_by_status.reduce((sum, l) => sum + l.count, 0);

  const signupChartData = data.signups_last_14_days.map((d) => ({
    date: new Date(d.signup_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
    signups: d.count,
  }));

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-10 mb-20">
        <h1 className="h-display text-3xl md:text-4xl mb-6">Platform Analytics</h1>

        {/* Stat cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatCard label="Total Users" value={totalUsers} />
          <StatCard label="Total Listings" value={totalListings} />
          <StatCard
            label="Transactions"
            value={data.transactions.total_transactions}
            sublabel={`${data.transactions.completed_transactions} completed`}
          />
          <StatCard
            label="Revenue (Completed)"
            value={`KSh ${Number(data.transactions.total_revenue).toLocaleString()}`}
          />
          <StatCard
            label="Average Rating"
            value={data.ratings.average_score}
            sublabel={`${data.ratings.total_ratings} ratings submitted`}
          />
          <StatCard
            label="Pending Sellers"
            value={data.sellers_by_status.find(s => s.verification_status === 'pending')?.count || 0}
          />
          <StatCard
            label="Approved Sellers"
            value={data.sellers_by_status.find(s => s.verification_status === 'approved')?.count || 0}
          />
          <StatCard
            label="Active Listings"
            value={data.listings_by_status.find(l => l.status === 'active')?.count || 0}
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ChartCard title="Users by Role">
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={data.users_by_role}
                  dataKey="count"
                  nameKey="role"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={(entry) => (
                    <text x={entry.x} y={entry.y} textAnchor={entry.textAnchor} dominantBaseline="central" fill="#0F1D33" fontSize={12} fontWeight={600}>
                      {`${entry.role}: ${entry.count}`}
                    </text>
                  )}
                  labelLine={{ stroke: 'rgba(15, 29, 51, 0.35)' }}
                >
                  {data.users_by_role.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="#FFFFFF" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip {...TOOLTIP} />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Listings by Status">
            <ResponsiveContainer>
              <BarChart data={data.listings_by_status}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="status" tick={TICK} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={TICK} axisLine={false} tickLine={false} />
                <Tooltip {...TOOLTIP} />
                <Bar dataKey="count" fill={BAR} radius={[4, 4, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Seller Verification Status">
            <ResponsiveContainer>
              <BarChart data={data.sellers_by_status}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="verification_status" tick={TICK} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={TICK} axisLine={false} tickLine={false} />
                <Tooltip {...TOOLTIP} />
                <Bar dataKey="count" fill={BAR} radius={[4, 4, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Signups — Last 14 Days">
            <ResponsiveContainer>
              <LineChart data={signupChartData}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="date" tick={{ ...TICK, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={TICK} axisLine={false} tickLine={false} />
                <Tooltip {...TOOLTIP} />
                <Line type="monotone" dataKey="signups" stroke={BAR} strokeWidth={2} dot={{ r: 4, fill: BAR, stroke: '#FFFFFF', strokeWidth: 2 }} activeDot={{ r: 6, fill: '#F2B230', stroke: '#0F1D33', strokeWidth: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
