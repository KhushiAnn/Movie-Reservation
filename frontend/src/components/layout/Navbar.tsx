import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

const AVATAR_COLORS = [
  "bg-primary-container text-on-primary-container",
  "bg-tertiary/80 text-on-tertiary",
  "bg-secondary-container text-on-secondary-container",
  "bg-error-container text-on-error",
];

function avatarColorFor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash << 5) - hash + name.charCodeAt(i);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="fixed top-0 w-full z-50 bg-navbar-bg border-b border-hairline shadow-xl">
      <div className="max-w-[1280px] mx-auto flex items-center justify-between px-4 md:px-6 h-16">
        <Link to="/" className="font-display text-3xl text-primary tracking-wide hover:opacity-90 transition-opacity">
          CineReserve
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-on-surface-variant">
          <Link to="/" className="relative hover:text-on-surface transition-colors group">
            Movies
            <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary group-hover:w-full transition-all duration-300" />
          </Link>
          <Link to="/theatres" className="relative hover:text-on-surface transition-colors group">
            Theatres
            <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary group-hover:w-full transition-all duration-300" />
          </Link>
          {user && (
            <Link to="/my-bookings" className="relative hover:text-on-surface transition-colors group">
              My Bookings
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary group-hover:w-full transition-all duration-300" />
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Light mode" : "Dark mode"}
            className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-fill-subtle transition-colors"
          >
            <span className="material-symbols-outlined text-xl">{theme === "dark" ? "light_mode" : "dark_mode"}</span>
          </button>

          {user && (
            <Link
              to="/favorites"
              aria-label="Favorites"
              className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-fill-subtle transition-colors"
            >
              <span className="material-symbols-outlined text-xl">favorite</span>
            </Link>
          )}

          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold ring-2 ring-transparent hover:ring-primary/40 transition-all ${avatarColorFor(user.name)}`}
                aria-haspopup="true"
                aria-expanded={menuOpen}
              >
                {initialsFor(user.name)}
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 glass-panel rounded-xl shadow-2xl overflow-hidden animate-fade-in-up opacity-0 [animation-duration:0.2s]">
                  <div className="px-4 py-3 border-b border-hairline">
                    <p className="text-sm font-medium text-on-surface truncate">{user.name}</p>
                    <p className="text-xs text-on-surface-variant truncate">{user.email}</p>
                    {user.role === "ADMIN" && (
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-tertiary/15 text-tertiary text-[10px] font-semibold uppercase tracking-wide">
                        Admin
                      </span>
                    )}
                  </div>
                  <nav className="py-1">
                    <MenuLink to="/my-bookings" icon="confirmation_number" label="My Bookings" onClick={() => setMenuOpen(false)} />
                    <MenuLink to="/favorites" icon="favorite" label="My Favorites" onClick={() => setMenuOpen(false)} />
                    {user.role === "ADMIN" && (
                      <MenuLink to="/admin" icon="admin_panel_settings" label="Admin Console" onClick={() => setMenuOpen(false)} />
                    )}
                  </nav>
                  <div className="border-t border-hairline py-1">
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        logout();
                        navigate("/");
                      }}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-error hover:bg-fill-subtle transition-colors"
                    >
                      <span className="material-symbols-outlined text-lg">logout</span>
                      Log out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 rounded-lg border border-hairline-strong text-sm font-semibold text-on-surface hover:bg-fill-subtle transition-colors"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-lg bg-primary-container text-on-primary-container text-sm font-semibold hover:brightness-110 transition-all"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function MenuLink({ to, icon, label, onClick }: { to: string; icon: string; label: string; onClick: () => void }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="flex items-center gap-2 px-4 py-2.5 text-sm text-on-surface hover:bg-fill-subtle transition-colors"
    >
      <span className="material-symbols-outlined text-lg text-on-surface-variant">{icon}</span>
      {label}
    </Link>
  );
}
