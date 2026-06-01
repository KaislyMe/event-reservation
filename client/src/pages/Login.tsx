import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/axios';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error || '登录失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWechatLogin = async () => {
    try {
      const res = await api.get('/auth/wechat/url', { params: { redirect: '/' } });
      window.location.href = res.data.url;
    } catch {
      setError('获取微信登录链接失败');
    }
  };

  return (
    <div className="form-page">
      <form onSubmit={handleSubmit} className="form-card">
        <h2>登录</h2>
        <p className="form-card-subtitle">欢迎回来，请登录您的账号</p>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="form-group">
          <label>邮箱</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="请输入邮箱" />
        </div>
        <div className="form-group">
          <label>密码</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="请输入密码" />
        </div>
        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? '登录中...' : '登录'}
        </button>

        <div className="divider"><span>或</span></div>

        <button type="button" onClick={handleWechatLogin} className="btn btn-outline btn-block" style={{ borderColor: '#07c160', color: '#07c160' }}>
          微信快捷登录
        </button>

        <p className="form-footer">
          还没有账号？<Link to="/register">立即注册</Link>
        </p>
      </form>
    </div>
  );
}
