import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X, Search, Settings, LogIn, LogOut, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const NAV_LINKS = [
  { name: "Home", path: "/" },
  { name: "Races", path: "/races" },
  { name: "Drivers", path: "/drivers" },
  { name: "Teams", path: "/teams" },
  { name: "Circuits", path: "/circuits" },
  { name: "Standings", path: "/standings" },
  { name: "Market", path: "/market" },
  { name: "Hall of Fame", path: "/hall-of-fame" },
];

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  const isActive = (path: string) =>
    path === "/" ? location.pathname === "/" : location.pathname.startsWith(path);

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-200"
      style={{
        backgroundColor: "var(--app-navbar)",
        backdropFilter: "blur(12px)",
        borderBottom: isScrolled ? "1px solid var(--app-border)" : "1px solid transparent",
        height: 56,
      }}
    >
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 lg:px-12 h-full">
        <div className="flex items-center justify-between h-full">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-0.5 shrink-0" aria-label="FOneGrid Home">
            <span className="text-lg font-black uppercase tracking-tight text-f1-red">F</span>
            <span className="text-lg font-black uppercase tracking-tight text-white">OneGrid</span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1 h-full">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.path);
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  className="relative h-full flex items-center px-3 text-[11px] font-bold uppercase tracking-[0.1em] transition-colors duration-150"
                  style={{ color: active ? "var(--app-text)" : "var(--app-muted)" }}
                >
                  {link.name}
                  {active && (
                    <motion.div
                      layoutId="nav-indicator"
                      className="absolute bottom-0 left-0 right-0"
                      style={{ height: 2, backgroundColor: "#E10600" }}
                      transition={{ type: "spring", stiffness: 400, damping: 35 }}
                    />
                  )}
                </Link>
              );
            })}
          </div>

          {/* Right Actions */}
          <div className="hidden md:flex items-center gap-2">
            <Link
              to="/search"
              aria-label="Search"
              className="w-10 h-10 flex items-center justify-center transition-colors text-text-secondary hover:text-white"
            >
              <Search className="w-4 h-4" />
            </Link>

            {user ? (
              <>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest px-3 py-2 border transition-colors text-text-secondary hover:text-white"
                    style={{ borderColor: "var(--app-border)" }}
                  >
                    <Settings className="w-3 h-3" />
                    <span>Admin</span>
                  </Link>
                )}
                <button
                  onClick={logout}
                  className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest px-3 py-2 transition-colors text-text-secondary hover:text-white"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="flex items-center gap-1.5 px-4 py-2 text-[10px] font-bold uppercase tracking-widest bg-f1-red text-white hover:bg-f1-red-dark transition-colors"
              >
                <LogIn className="w-3 h-3" />
                <span>Sign In</span>
              </Link>
            )}
          </div>

          {/* Mobile Hamburger */}
          <div className="md:hidden flex items-center gap-2">
            <Link to="/search" aria-label="Search" className="w-11 h-11 flex items-center justify-center text-text-secondary">
              <Search className="w-5 h-5" />
            </Link>
            <button
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Toggle menu"
              className="w-11 h-11 flex items-center justify-center text-text-secondary"
            >
              {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed top-0 right-0 bottom-0 w-full max-w-sm z-50 overflow-y-auto md:hidden"
            style={{ backgroundColor: "var(--app-bg)" }}
          >
            <div className="flex items-center justify-between h-14 px-4 border-b" style={{ borderColor: "var(--app-border)" }}>
              <Link to="/" className="flex items-center gap-0.5" onClick={() => setIsOpen(false)}>
                <span className="text-lg font-black uppercase tracking-tight text-f1-red">F</span>
                <span className="text-lg font-black uppercase tracking-tight text-white">OneGrid</span>
              </Link>
              <button
                onClick={() => setIsOpen(false)}
                aria-label="Close menu"
                className="w-11 h-11 flex items-center justify-center text-text-secondary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-4 py-4">
              {NAV_LINKS.map((link) => {
                const active = isActive(link.path);
                return (
                  <Link
                    key={link.name}
                    to={link.path}
                    className="flex items-center h-12 px-4 text-sm font-bold uppercase tracking-widest transition-colors"
                    style={{
                      color: active ? "var(--app-text)" : "var(--app-muted)",
                      borderLeft: active ? "3px solid #E10600" : "3px solid transparent",
                    }}
                  >
                    {link.name}
                  </Link>
                );
              })}
            </div>

            <div className="px-4 pt-4 mt-4 border-t" style={{ borderColor: "var(--app-border)" }}>
              {user ? (
                <>
                  <div className="flex items-center gap-2 px-4 py-3 text-xs text-text-secondary font-mono">
                    <User className="w-4 h-4" />
                    <span className="truncate">{user.email}</span>
                  </div>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setIsOpen(false)}
                      className="flex items-center justify-center gap-2 w-full h-12 text-sm font-bold uppercase tracking-widest text-white bg-f1-red hover:bg-f1-red-dark transition-colors"
                    >
                      <Settings className="w-4 h-4" />
                      <span>Admin Hub</span>
                    </Link>
                  )}
                  <button
                    onClick={() => { logout(); setIsOpen(false); }}
                    className="flex items-center justify-center gap-2 w-full h-12 mt-2 text-sm font-bold uppercase tracking-widest border transition-colors text-white"
                    style={{ borderColor: "var(--app-border-strong)" }}
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center justify-center gap-2 w-full h-12 text-sm font-bold uppercase tracking-widest text-white bg-f1-red hover:bg-f1-red-dark transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In</span>
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
