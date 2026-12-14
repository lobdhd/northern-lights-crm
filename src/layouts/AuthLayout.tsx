import { Link, Outlet } from "react-router";
import {  FiShield, FiMessageCircle, FiHeart } from "react-icons/fi";
export function Brand() {
  return <span className="brand">
    <svg
      width="36"
      height="36"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
    >
      <rect
        width="36"
        height="36"
        rx="11"
        fill="#7465d8"
      />
      <path
        d="M8 25 15 10l6 14 7-13M9 25h19"
        stroke="white"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="27"
        cy="8"
        r="1.6"
        fill="#d9d1ff"
      />
    </svg>
    <span>Northern
      <span className="brand-light"> Lights</span>
      <small>ПРОСТРАНСТВО ПОДДЕРЖКИ</small>
    </span>
  </span>;
}
export default function AuthLayout() {
  return <div className="auth-shell">
    <aside className="auth-aside">
      <Link to="/login" className="aside-brand">
        <Brand />
      </Link>
      <div className="aside-main">
        <span className="eyebrow">
          <span className="dot" /> ТВОЁ ПРОСТРАНСТВО
        </span>
        <h2>Здесь можно
          <br />быть собой
          <span>.</span>
        </h2>
        <p>Иногда достаточно одного разговора. Обратись за поддержкой, когда она нужна.</p>
        <div className="aside-features">
          <span>
            <FiShield /> Бережное отношение к личным данным
          </span>
          <span>
            <FiMessageCircle /> Общение со специалистами
          </span>
          <span>
            <FiHeart /> Поддержка без осуждения
          </span>
        </div>
      </div>
      <svg
        className="aurora"
        viewBox="0 0 500 220"
        fill="none"
        aria-hidden="true"
      >
        {Array.from({ length: 13 }, (_, i) => <path
          key={i}
          d={`M-40 ${164 + i * 8} C100 ${28 + i * 7}, 160 ${242 - i * 4}, 300 ${100 + i * 6} S450 ${20 + i * 8}, 560 ${65 + i * 7}`}
          stroke="#bbb1f0"
          strokeOpacity={0.22 + i * 0.036}
          strokeWidth="1.3"
        />)}
      </svg>
      <div className="aside-bottom">
      </div>
    </aside>
    <main className="auth-main">
      <div className="mobile-brand">
        <Brand />
      </div>
      <div className="auth-content">
        <Outlet />
      </div>
      <footer>
        <Link to="/anonymous">Обратиться анонимно</Link>
        <span> · ©
          {new Date().getFullYear()} Northern Lights
        </span>
      </footer>
    </main>
  </div>;
}
