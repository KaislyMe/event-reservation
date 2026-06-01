import { useState, useEffect } from 'react';
import api from '../api/axios';
import { Booking } from '../types';

export default function MyBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const fetchBookings = () => {
    setLoading(true);
    api.get('/bookings/my')
      .then((res) => setBookings(res.data.bookings))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchBookings(); }, []);

  const handleCancel = async (id: number) => {
    if (!confirm('确定要取消该预约吗？')) return;
    try {
      await api.delete(`/bookings/${id}`);
      setMessage('预约已取消');
      fetchBookings();
    } catch (err: any) {
      setMessage(err.response?.data?.error || '取消失败');
    }
  };

  if (loading) return <div className="loading">加载中...</div>;

  return (
    <div className="page">
      <div className="section-head"><h2>我的预约</h2></div>
      {message && <div className="alert alert-success">{message}</div>}

      {bookings.length === 0 && <p className="empty">暂无预约记录</p>}

      <div className="booking-list">
        {bookings.map((bk) => (
          <div key={bk.id} className={`booking-card ${bk.status === 'cancelled' ? 'cancelled' : ''}`}>
            <div className="booking-info">
              <h3>{bk.event_title}</h3>
              <p>日期：{bk.event_date}</p>
              <p>时间：{bk.start_time} - {bk.end_time}</p>
              <p>地点：{bk.event_location}</p>
              <p className={`booking-status status-${bk.status}`}>
                {bk.status === 'confirmed' ? '已确认' : '已取消'}
              </p>
            </div>
            {bk.status === 'confirmed' && (
              <button onClick={() => handleCancel(bk.id)} className="btn btn-danger btn-sm">
                取消预约
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
