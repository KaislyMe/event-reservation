import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path: string) => location.pathname === path ? 'active' : '';

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <h3>管理后台</h3>
        <nav>
          <Link to="/admin" className={isActive('/admin')}>仪表盘</Link>
          <Link to="/admin/events" className={isActive('/admin/events')}>活动管理</Link>
          <Link to="/admin/bookings" className={isActive('/admin/bookings')}>预约管理</Link>
          <Link to="/admin/users" className={isActive('/admin/users')}>用户管理</Link>
        </nav>
        <div className="sidebar-footer">
          <span>{user?.username}</span>
          <button onClick={handleLogout} className="btn-link">退出</button>
          <Link to="/" className="btn-link">返回首页</Link>
        </div>
      </aside>
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
