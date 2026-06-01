import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { Event } from '../types';

export default function Home() {
  const [events, setEvents] = useState<Event[]>([]);

  useEffect(() => {
    api.get('/events').then((res) => setEvents(res.data.events.slice(0, 6)));
  }, []);

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-badge">✦ 2026 年度精选活动</div>
        <h1>发现精彩活动<br />一键预约参与</h1>
        <p>精选优质活动，为您的生活增添色彩</p>
        <div className="hero-actions">
          <Link to="/events" className="btn btn-primary">浏览活动</Link>
          <Link to="/register" className="btn btn-outline">立即注册</Link>
        </div>
      </section>

      <section className="featured">
        <div className="section-head"><h2>近期活动</h2></div>
        {events.length === 0 && <p className="empty">暂无活动</p>}
        <div className="event-grid">
          {events.map((ev) => (
            <Link to={`/events/${ev.id}`} key={ev.id} className="event-card">
              <div className="card-img">
                {ev.image_url ? (
                  <img src={ev.image_url} alt="" className="card-img-cover" />
                ) : (
                  <div className="card-img-inner">{ev.title.charAt(0)}</div>
                )}
                <span className="card-img-tag">即将开始</span>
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
      </section>
    </div>
  );
}
