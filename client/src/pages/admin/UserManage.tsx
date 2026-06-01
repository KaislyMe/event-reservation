import { useState, useEffect } from 'react';
import api from '../../api/axios';
import { useAuth } from '../../contexts/AuthContext';
import { User } from '../../types';

export default function UserManage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const fetchUsers = () => {
    setLoading(true);
    api.get('/admin/users')
      .then((res) => setUsers(res.data.users))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleRoleChange = async (id: number, role: string) => {
    try {
      await api.put(`/admin/users/${id}/role`, { role });
      setMessage('角色更新成功');
      fetchUsers();
    } catch (err: any) {
      setMessage(err.response?.data?.error || '更新失败');
    }
  };

  if (loading) return <div className="loading">加载中...</div>;

  const adminCount = users.filter(u => u.role === 'admin').length;
  const isSelf = (id: number) => me?.id === id;

  return (
    <div>
      <h2>用户管理</h2>
      {message && <div className="alert alert-success">{message}</div>}

      <div className="data-table-wrap"><table className="data-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>用户名</th>
            <th>邮箱</th>
            <th>角色</th>
            <th>注册时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => {
            const self = isSelf(u.id);
            const isLastAdmin = u.role === 'admin' && adminCount <= 1;

            return (
              <tr key={u.id}>
                <td>{u.id}{self ? ' (我)' : ''}</td>
                <td>{u.username}</td>
                <td>{u.email}</td>
                <td>
                  <span className={`role-badge role-${u.role}`}>
                    {u.role === 'admin' ? '管理员' : '用户'}
                  </span>
                </td>
                <td>{u.created_at}</td>
                <td>
                  {self ? (
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>—</span>
                  ) : u.role === 'user' ? (
                    <button onClick={() => handleRoleChange(u.id, 'admin')} className="btn btn-sm btn-outline">
                      设为管理员
                    </button>
                  ) : isLastAdmin ? (
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>最后一位管理员</span>
                  ) : (
                    <button onClick={() => handleRoleChange(u.id, 'user')} className="btn btn-sm btn-danger">
                      取消管理员
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table></div>
    </div>
  );
}
