import React, { useState } from 'react';
import "../Overlays.css";
import api from '../api';

export function AuthForm({ isOpen, onClose, onLoginSuccess }) {
  const [isLoginView, setIsLoginView] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim();
    const cleanPassword = password.trim();

    
    if (!cleanEmail || !cleanPassword) {
      setError('Логин и пароль не могут состоять из одних пробелов');
      return;
    }

    setLoading(true);

    const endpoint = isLoginView ? '/auth/login' : '/auth/register';

    try {
      const res = await api.post(endpoint, { 
        email: cleanEmail, 
        password: cleanPassword 
      });
      const { token, user } = res.data;

      if (token && user) {
        localStorage.setItem('token', token);
        // Сохраняем весь объект user целиком (в нем теперь есть id, email, role)
        localStorage.setItem('user', JSON.stringify(user));
        
        onLoginSuccess(user);
        onClose();
      } else {
        setError('Не удалось получить данные пользователя от сервера');
      }
    } catch (err) {
      if (err.response?.status === 404) {
        setError('Ошибка 404: Запрашиваемый адрес авторизации не найден на сервере');
      } else {
        setError(err.response?.data?.message || err.response?.data?.error || 'Ошибка авторизации');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose}>✕</button>

        <h2 className="modal-title">{isLoginView ? 'Вход в аккаунт' : 'Регистрация'}</h2>

        {error && <div className="modal-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-field">
            <label className="input-label">Email / Логин</label>
            <input
              type="text"
              placeholder="admin@podcast.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={50}
              required
              className="text-input"
            />
          </div>

          <div className="form-field">
            <label className="input-label">Пароль</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              maxLength={50}
              required
              className="text-input"
            />
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary auth-submit-btn">
            {loading ? 'Загрузка...' : isLoginView ? 'Войти' : 'Зарегистрироваться'}
          </button>
        </form>

        <div className="auth-switch-box">
          <button
            type="button"
            onClick={() => {
              setIsLoginView(!isLoginView);
              setError(null);
            }}
            className="btn-link"
          >
            {isLoginView ? 'Нет аккаунта? Зарегистрироваться' : 'Уже есть аккаунт? Войти'}
          </button>
        </div>
      </div>
    </div>
  );
}