import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('两次输入的密码不一致');
      return;
    }
    if (password.length < 6) {
      setError('密码长度不能少于 6 个字符');
      return;
    }

    setSubmitting(true);
    try {
      await register(username, email, password);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error || '注册失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="form-page">
      <form onSubmit={handleSubmit} className="form-card">
        <h2>注册</h2>
        <p className="form-card-subtitle">创建一个新账号开始预约</p>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="form-group">
          <label>用户名</label>
          <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} required placeholder="请输入用户名" />
        </div>
        <div className="form-group">
          <label>邮箱</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="请输入邮箱" />
        </div>
        <div className="form-group">
          <label>密码</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="请输入密码（至少6位）" />
        </div>
        <div className="form-group">
          <label>确认密码</label>
          <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required placeholder="请再次输入密码" />
        </div>
        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? '注册中...' : '注册'}
        </button>
        <p className="form-footer">
          已有账号？<Link to="/login">去登录</Link>
        </p>
      </form>
    </div>
  );
}
