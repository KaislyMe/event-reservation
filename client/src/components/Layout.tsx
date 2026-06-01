import { useState } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/'); setMenuOpen(false); };
  const closeMenu = () => setMenuOpen(false);

  const NavLinks = () => (
    <>
      <Link to="/events" onClick={closeMenu}>活动列表</Link>
      {user ? (
        <>
          <Link to="/my-bookings" onClick={closeMenu}>我的预约</Link>
          {user.role === 'admin' && <Link to="/admin" onClick={closeMenu}>管理后台</Link>}
          <span className="nav-user">{user.username}</span>
          <button onClick={handleLogout} className="btn-link">退出</button>
        </>
      ) : (
        <>
          <Link to="/login" onClick={closeMenu}>登录</Link>
          <Link to="/register" onClick={closeMenu}>注册</Link>
        </>
      )}
    </>
  );

  return (
    <div className="app">
      <nav className="navbar">
        <div className="nav-inner">
          <Link to="/" className="nav-brand">
            <span className="nav-brand-icon">&#9673;</span>
            预约系统
          </Link>
          <div className="nav-links"><NavLinks /></div>
          <button className="nav-hamburger" onClick={() => setMenuOpen(!menuOpen)} aria-label="菜单">
            <span /><span /><span />
          </button>
        </div>
      </nav>
      <div className={`nav-mobile ${menuOpen ? 'open' : ''}`}>
        <NavLinks />
      </div>
      <main className="main-content">
        <Outlet />
      </main>
      <footer className="footer">
        <p>&copy; 2026 在线活动预约系统</p>
      </footer>
    </div>
  );
}
