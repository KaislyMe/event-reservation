import { useState, useEffect } from 'react';
import api from '../../api/axios';

interface Stats {
  totalUsers: number;
  totalEvents: number;
  totalBookings: number;
  bookingTrend: { day: string; cnt: number }[];
  recentBookings: any[];
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/stats')
      .then((res) => setStats(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">加载中...</div>;
  if (!stats) return <div className="empty">加载失败</div>;

  return (
    <div>
      <h2>仪表盘</h2>
      <div className="stat-grid">
        <div className="stat-card">
          <p className="stat-number">{stats.totalUsers}</p>
          <p className="stat-label">用户总数</p>
        </div>
        <div className="stat-card">
          <p className="stat-number">{stats.totalEvents}</p>
          <p className="stat-label">活动总数</p>
        </div>
        <div className="stat-card">
          <p className="stat-number">{stats.totalBookings}</p>
          <p className="stat-label">预约总数</p>
        </div>
        <div className="stat-card">
          <p className="stat-number">
            {stats.totalEvents > 0 ? (stats.totalBookings / stats.totalEvents).toFixed(1) : 0}
          </p>
          <p className="stat-label">平均每活动预约</p>
        </div>
      </div>

      {stats.bookingTrend && stats.bookingTrend.length > 0 && (
        <>
          <h3 style={{ marginTop: '32px', marginBottom: '16px' }}>近7天预约趋势</h3>
          <div className="trend-bar">
            {stats.bookingTrend.map((d: any) => {
              const max = Math.max(...stats.bookingTrend.map((t: any) => t.cnt), 1);
              const h = Math.max(4, (d.cnt / max) * 120);
              return (
                <div key={d.day} className="trend-bar-item" title={`${d.day}: ${d.cnt} 预约`}>
                  <div className="trend-bar-fill" style={{ height: `${h}px` }} />
                  <span className="trend-bar-label">{d.day.slice(5)}</span>
                  <span className="trend-bar-val">{d.cnt}</span>
                </div>
              );
            })}
          </div>
        </>
      )}

      <h3 style={{ marginTop: '32px' }}>最近预约</h3>
      {stats.recentBookings.length === 0 && <p className="empty">暂无预约记录</p>}
      <div className="data-table-wrap"><table className="data-table">
        <thead>
          <tr>
            <th>用户</th>
            <th>邮箱</th>
            <th>活动</th>
            <th>时间</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {stats.recentBookings.map((bk: any) => (
            <tr key={bk.id}>
              <td>{bk.username}</td>
              <td>{bk.email}</td>
              <td>{bk.event_title}</td>
              <td>{bk.start_time} - {bk.end_time}</td>
              <td>{bk.status === 'confirmed' ? '已确认' : '已取消'}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </div>
  );
}
