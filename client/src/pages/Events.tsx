import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { Event } from '../types';

export default function Events() {
  const [events, setEvents] = useState<Event[]>([]);
  const [search, setSearch] = useState('');
  const [date, setDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 9;

  const fetchEvents = (p = 1, s?: string, d?: string) => {
    setLoading(true);
    const params: any = { page: p, pageSize };
    if (s) params.search = s;
    if (d) params.date = d;
    api.get('/events', { params })
      .then((res) => { setEvents(res.data.events); setTotal(res.data.total || 0); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchEvents(); }, []);

  const handleSearch = () => { setPage(1); fetchEvents(1, search, date); };
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="page">
      <div className="section-head"><h2>活动列表</h2></div>
      <div className="search-bar">
        <input type="text" placeholder="搜索活动名称、描述或地点..."
          value={search} onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()} />
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <button onClick={handleSearch} className="btn btn-primary">搜索</button>
      </div>

      {loading && <div className="loading">加载中...</div>}
      {!loading && events.length === 0 && <p className="empty">暂无活动</p>}

      <div className="event-grid">
        {events.map((ev) => (
          <Link to={`/events/${ev.id}`} key={ev.id} className="event-card">
            <div className="card-img">
              {ev.image_url ? <img src={ev.image_url} alt="" className="card-img-cover" /> : <div className="card-img-inner">{ev.title.charAt(0)}</div>}
              <span className="card-img-tag">{ev.status === 'draft' ? '草稿' : '即将开始'}</span>
            </div>
            <div className="card-body">
              <h3>{ev.title}</h3>
              <div className="card-meta">
                <span className="card-meta-item">{ev.date}</span>
                <span className="card-meta-item">{ev.location}</span>
              </div>
            </div>
            <div className="card-footer">
              <span className="card-stat">{ev.booking_count ?? 0} 人已预约</span>
              <span style={{color:'var(--accent)',fontWeight:600,fontSize:'0.82rem'}}>查看详情 →</span>
            </div>
          </Link>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="pagination">
          <button disabled={page <= 1} onClick={() => { setPage(page - 1); fetchEvents(page - 1, search, date); }} className="btn btn-sm btn-outline">上一页</button>
          <span className="pagination-info">{page} / {totalPages} (共 {total} 个活动)</span>
          <button disabled={page >= totalPages} onClick={() => { setPage(page + 1); fetchEvents(page + 1, search, date); }} className="btn btn-sm btn-outline">下一页</button>
        </div>
      )}
    </div>
  );
}
