import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../contexts/AuthContext';
import { Event, TimeSlot } from '../types';

export default function EventDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState<Event | null>(null);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/events/${id}`)
      .then((res) => { setEvent(res.data.event); setSlots(res.data.slots); })
      .finally(() => setLoading(false));
  }, [id]);

  const handleBook = async () => {
    if (!user) { navigate('/login'); return; }
    if (!selectedSlot) { setError('请选择一个时间段'); return; }
    setError(''); setMessage(''); setBooking(true);
    try {
      await api.post('/bookings', { timeSlotId: selectedSlot });
      setMessage('预约成功！');
      const res = await api.get(`/events/${id}`);
      setSlots(res.data.slots);
      setSelectedSlot(null);
    } catch (err: any) {
      setError(err.response?.data?.error || '预约失败');
    } finally { setBooking(false); }
  };

  if (loading) return <div className="loading">加载中...</div>;
  if (!event) return <div className="empty">活动不存在</div>;

  return (
    <div className="page">
      <div className="detail-hero">
        <div className="detail-img">
          {event.image_url ? (
            <img src={event.image_url} alt={event.title} className="detail-img-cover" />
          ) : (
            event.title.charAt(0)
          )}
        </div>
        <div className="detail-info">
          <h2>{event.title}</h2>
          <div className="detail-meta">
            <span className="detail-meta-item">{event.date}</span>
            <span className="detail-meta-item">{event.location}</span>
            {event.creator_name && (
              <span className="detail-meta-item">主办：{event.creator_name}</span>
            )}
          </div>
        </div>
      </div>

      <div className="detail-body">
        <p>{event.description || '暂无描述'}</p>
      </div>

      <div className="slot-section">
        <h3>选择时间段</h3>
        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        {slots.length === 0 && <p className="empty">暂无可预约的时间段</p>}

        <div className="slot-grid">
          {slots.map((slot) => (
            <div
              key={slot.id}
              className={`slot-card ${selectedSlot === slot.id ? 'selected' : ''} ${slot.remaining === 0 ? 'full' : ''}`}
              onClick={() => slot.remaining !== 0 && setSelectedSlot(slot.id)}
            >
              <p className="slot-time">{slot.start_time} - {slot.end_time}</p>
              <p className="slot-capacity">
                {slot.remaining === 0 ? '已满' : `剩余 ${slot.remaining}/${slot.capacity} 个名额`}
              </p>
            </div>
          ))}
        </div>

        <button onClick={handleBook} className="btn btn-primary btn-lg" disabled={booking || !selectedSlot}>
          {booking ? '预约中...' : '立即预约'}
        </button>
      </div>
    </div>
  );
}
