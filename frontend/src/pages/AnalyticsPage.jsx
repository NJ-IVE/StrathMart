import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import Navbar from '../components/Navbar';
import api from '../services/api';

const COLORS = ['#047857', '#059669', '#10b981', '#34d399', '#6ee7b7'];

function StatCard({ label, value, sublabel }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col gap-1">
      <p className="text-xs text-gray-500 font-medium">{label}</p>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      {sublabel && <p className="text-xs text-gray-400">{sublabel}</p>}
    </div>
  );
}

function ChartCard({ title, children }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">{title}</h3>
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
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-6xl mx-auto px-4 py-10">
          <p className="text-sm text-gray-400">Loading analytics…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-6xl mx-auto px-4 py-10">
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>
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
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-10 mb-20">
        <h1 className="text-xl font-bold text-gray-900 mb-6">Platform Analytics</h1>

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
                  label={(entry) => `${entry.role}: ${entry.count}`}
                >
                  {data.users_by_role.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Listings by Status">
            <ResponsiveContainer>
              <BarChart data={data.listings_by_status}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#047857" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Seller Verification Status">
            <ResponsiveContainer>
              <BarChart data={data.sellers_by_status}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="verification_status" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Signups — Last 14 Days">
            <ResponsiveContainer>
              <LineChart data={signupChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="signups" stroke="#047857" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
