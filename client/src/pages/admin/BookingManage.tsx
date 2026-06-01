import { useState, useEffect } from 'react';
import api from '../../api/axios';
import { Booking } from '../../types';

export default function BookingManage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const fetchBookings = () => {
    setLoading(true);
    api.get('/admin/bookings')
      .then((res) => setBookings(res.data.bookings))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchBookings(); }, []);

  const handleStatusChange = async (id: number, status: string) => {
    try {
      await api.put(`/admin/bookings/${id}`, { status });
      setMessage('状态更新成功');
      fetchBookings();
    } catch (err: any) {
      setMessage(err.response?.data?.error || '更新失败');
    }
  };

  if (loading) return <div className="loading">加载中...</div>;

  return (
    <div>
      <div className="admin-header-bar">
        <h2>预约管理</h2>
        <a href="/api/admin/export-bookings" className="btn btn-outline btn-sm" target="_blank">导出 CSV</a>
      </div>
      {message && <div className="alert alert-success">{message}</div>}

      <div className="data-table-wrap"><table className="data-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>用户</th>
            <th>邮箱</th>
            <th>活动</th>
            <th>日期</th>
            <th>时间段</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((bk) => (
            <tr key={bk.id}>
              <td>{bk.id}</td>
              <td>{bk.username}</td>
              <td>{bk.email}</td>
              <td>{bk.event_title}</td>
              <td>{bk.event_date}</td>
              <td>{bk.start_time} - {bk.end_time}</td>
              <td>
                <span className={`booking-status status-${bk.status}`}>
                  {bk.status === 'confirmed' ? '已确认' : '已取消'}
                </span>
              </td>
              <td>
                {bk.status === 'confirmed' ? (
                  <button onClick={() => handleStatusChange(bk.id, 'cancelled')} className="btn btn-sm btn-danger">
                    取消
                  </button>
                ) : (
                  <button onClick={() => handleStatusChange(bk.id, 'confirmed')} className="btn btn-sm btn-outline">
                    恢复
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </div>
  );
}
