import { useState, useEffect } from 'react';
import api from '../../api/axios';

interface AdminEvent {
  id: number; title: string; description: string | null;
  location: string; date: string; image_url: string | null;
  status: string; created_by: number; creator_name?: string;
  created_at: string; updated_at: string;
}

export default function EventManage() {
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [uploading, setUploading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [form, setForm] = useState({
    title: '', description: '', location: '', date: '', image_url: '', status: 'published',
  });
  const [imagePreview, setImagePreview] = useState('');
  const [slots, setSlots] = useState<{ start_time: string; end_time: string; capacity: number }[]>([]);

  const fetchEvents = () => {
    setLoading(true);
    api.get('/admin/events').then((res) => setEvents(res.data.events)).finally(() => setLoading(false));
  };

  useEffect(() => { fetchEvents(); }, []);

  const resetForm = () => {
    setForm({ title: '', description: '', location: '', date: '', image_url: '', status: 'published' });
    setImagePreview(''); setSlots([]); setShowForm(false); setEditingId(null);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setMessage('图片大小不能超过 5MB'); return; }
    setUploading(true);
    try {
      const fd = new FormData(); fd.append('image', file);
      const res = await api.post('/admin/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setForm({ ...form, image_url: res.data.url }); setImagePreview(res.data.url);
    } catch (err: any) { setMessage(err.response?.data?.error || '上传失败'); }
    finally { setUploading(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) { await api.put(`/admin/events/${editingId}`, { ...form, slots }); setMessage('活动更新成功'); }
      else { await api.post('/admin/events', { ...form, slots }); setMessage('活动创建成功'); }
      resetForm(); fetchEvents();
    } catch (err: any) { setMessage(err.response?.data?.error || '操作失败'); }
  };

  const handleEdit = async (ev: AdminEvent) => {
    const res = await api.get(`/events/${ev.id}`);
    const d = res.data;
    setForm({ title: d.event.title, description: d.event.description || '', location: d.event.location, date: d.event.date, image_url: d.event.image_url || '', status: d.event.status || 'published' });
    setImagePreview(d.event.image_url || '');
    setSlots(d.slots.map((s: any) => ({ start_time: s.start_time, end_time: s.end_time, capacity: s.capacity })));
    setEditingId(ev.id); setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除该活动吗？')) return;
    await api.delete(`/admin/events/${id}`); setMessage('活动已删除'); fetchEvents();
  };

  const addSlot = () => setSlots([...slots, { start_time: '', end_time: '', capacity: 1 }]);
  const updateSlot = (i: number, f: string, v: string | number) => {
    const u = [...slots]; (u[i] as any)[f] = v; setSlots(u);
  };
  const removeSlot = (i: number) => setSlots(slots.filter((_, idx) => idx !== i));

  const filtered = statusFilter === 'all' ? events : events.filter(e => e.status === statusFilter);

  if (loading) return <div className="loading">加载中...</div>;

  return (
    <div>
      <div className="admin-header-bar">
        <h2>活动管理</h2>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: 'auto', padding: '8px 12px' }}>
            <option value="all">全部状态</option>
            <option value="published">已发布</option>
            <option value="draft">草稿</option>
            <option value="cancelled">已取消</option>
          </select>
          <button onClick={() => { resetForm(); setShowForm(true); }} className="btn btn-primary">新建活动</button>
        </div>
      </div>

      {message && <div className="alert alert-success" onClick={() => setMessage('')} style={{cursor:'pointer'}}>{message} (点击关闭)</div>}

      {showForm && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) resetForm(); }}>
          <form onSubmit={handleSubmit} className="form-card" style={{ maxWidth: '600px', maxHeight: '90vh', overflow: 'auto' }}>
            <h3>{editingId ? '编辑活动' : '新建活动'}</h3>

            <div className="form-group">
              <label>状态</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="draft">草稿</option>
                <option value="published">已发布</option>
                <option value="cancelled">已取消</option>
              </select>
            </div>

            <div className="form-group">
              <label>封面图片</label>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                {(imagePreview || form.image_url) && (
                  <img src={imagePreview || form.image_url} alt="" style={{ width: '100px', height: '70px', objectFit: 'cover', borderRadius: 'var(--radius-sm)', border: '1px solid var(--glass-border)' }} />
                )}
                <div style={{ flex: 1 }}>
                  <input type="file" accept="image/*" onChange={handleImageUpload} disabled={uploading} style={{ padding: '8px' }} />
                  {uploading && <span style={{ fontSize: '12px', color: 'var(--accent)' }}>上传中...</span>}
                </div>
              </div>
            </div>

            <div className="form-group"><label>活动名称 *</label><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
            <div className="form-group"><label>描述</label><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} /></div>
            <div className="form-group"><label>地点 *</label><input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} required /></div>
            <div className="form-group"><label>日期 *</label><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /></div>

            <h4 style={{ marginTop: '16px' }}>时间段</h4>
            {slots.map((slot, i) => (
              <div key={i} className="slot-editor-row">
                <input type="time" value={slot.start_time} onChange={(e) => updateSlot(i, 'start_time', e.target.value)} required />
                <span>—</span>
                <input type="time" value={slot.end_time} onChange={(e) => updateSlot(i, 'end_time', e.target.value)} required />
                <input type="number" value={slot.capacity} onChange={(e) => updateSlot(i, 'capacity', parseInt(e.target.value))} min={1} style={{ width: '70px' }} placeholder="容量" />
                <button type="button" onClick={() => removeSlot(i)} className="btn btn-danger btn-sm">删除</button>
              </div>
            ))}
            <button type="button" onClick={addSlot} className="btn btn-outline btn-sm" style={{ marginTop: '8px' }}>+ 添加时间段</button>

            <div style={{ marginTop: '16px', display: 'flex', gap: '8px' }}>
              <button type="submit" className="btn btn-primary">{editingId ? '保存修改' : '创建活动'}</button>
              <button type="button" onClick={resetForm} className="btn btn-outline">取消</button>
            </div>
          </form>
        </div>
      )}

      <div className="data-table-wrap"><table className="data-table" style={{ marginTop: '16px' }}>
        <thead><tr>
          <th>封面</th><th>ID</th><th>名称</th><th>日期</th><th>状态</th><th>地点</th><th>创建者</th><th>操作</th>
        </tr></thead>
        <tbody>
          {filtered.map((ev) => (
            <tr key={ev.id}>
              <td>{ev.image_url ? <img src={ev.image_url} alt="" style={{ width: '48px', height: '32px', objectFit: 'cover', borderRadius: '4px' }} /> : <span style={{ color: 'var(--text-muted)' }}>—</span>}</td>
              <td>{ev.id}</td>
              <td>{ev.title}</td>
              <td>{ev.date}</td>
              <td>
                <span style={{
                  fontSize: '11px', padding: '2px 8px', borderRadius: '10px', fontWeight: 600,
                  background: ev.status === 'published' ? 'rgba(94,234,155,0.15)' : ev.status === 'draft' ? 'rgba(255,255,255,0.08)' : 'rgba(255,107,122,0.15)',
                  color: ev.status === 'published' ? 'var(--success)' : ev.status === 'draft' ? 'var(--text-muted)' : 'var(--danger)',
                }}>
                  {ev.status === 'published' ? '已发布' : ev.status === 'draft' ? '草稿' : '已取消'}
                </span>
              </td>
              <td>{ev.location}</td>
              <td>{ev.creator_name}</td>
              <td>
                <button onClick={() => handleEdit(ev)} className="btn btn-sm btn-outline">编辑</button>{' '}
                <button onClick={() => handleDelete(ev.id)} className="btn btn-sm btn-danger">删除</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </div>
  );
}
