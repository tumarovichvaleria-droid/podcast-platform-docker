import React from "react";
import { NavLink } from "react-router-dom";

export default function Navbar({ currentUser, onLogout, onOpenAuth }) {
  const getLinkClass = ({ isActive }) =>
    isActive ? "navbar-link navbar-link--active" : "navbar-link";

  return (
    <header className="navbar">
      <nav className="navbar-nav">
        <NavLink to="/" end className={getLinkClass}>
          Главная
        </NavLink>
        <NavLink to="/catalog" className={getLinkClass}>
          Каталог
        </NavLink>
        <NavLink to="/dashboard" className={getLinkClass}>
          Личный кабинет
        </NavLink>
      </nav>

      <div>
        {currentUser ? (
          <div className="navbar-user-box">
            <span>👤 {currentUser.email}</span>
            <button onClick={onLogout} className="navbar-logout-btn">
              Выйти
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="navbar-login-btn"
          >
            Войти
          </button>
        )}
      </div>
    </header>
  );
}