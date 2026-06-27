import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X, Search, Settings, LogIn, LogOut, User, Sun, Moon } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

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
  const { theme, toggleTheme } = useTheme();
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
      id="main-app-navbar"
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-200 backdrop-blur-xl"
      style={{
        backgroundColor: "var(--app-navbar)",
        borderBottom: isScrolled ? "1px solid var(--app-border)" : "1px solid transparent",
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-11">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-0.5 shrink-0" aria-label="FOneGrid Home">
            <span
              className="text-base font-black uppercase tracking-tight"
              style={{ fontFamily: "var(--font-display)", color: "#E10600" }}
            >
              F
            </span>
            <span
              className="text-base font-black uppercase tracking-tight text-white"
              style={{ fontFamily: "var(--font-display)" }}
            >
              OneGrid
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-5">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.path);
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  className="relative py-3 text-[10px] font-bold tracking-widest uppercase transition-colors duration-150"
                  style={{
                    fontFamily: "var(--font-display)",
                    color: active ? "var(--app-text)" : "var(--app-soft)",
                  }}
                  onMouseEnter={(e) => {
                    if (!active) (e.currentTarget as HTMLElement).style.color = "var(--app-text)";
                  }}
                  onMouseLeave={(e) => {
                    if (!active) (e.currentTarget as HTMLElement).style.color = "var(--app-soft)";
                  }}
                >
                  {link.name.toUpperCase()}
                  {active && (
                    <motion.div
                      layoutId="nav-indicator"
                      className="absolute bottom-0 left-0 right-0"
                      style={{ height: "3px", backgroundColor: "#E10600", borderRadius: 0 }}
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
              className="p-1.5 transition-colors"
              style={{ color: "var(--app-soft)" }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "var(--app-text)")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "var(--app-soft)")}
            >
              <Search className="w-3.5 h-3.5" />
            </Link>

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-1.5 transition-colors"
              style={{ color: "var(--app-soft)" }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "var(--app-text)")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "var(--app-soft)")}
            >
              {theme === "dark-cinema" ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            {user ? (
              <>
                {isAdmin && (
                  <Link
                    to="/admin"
                      className="flex items-center gap-1 text-white text-[9px] font-bold uppercase tracking-widest px-2 py-1 border transition-colors"
                      style={{
                        fontFamily: "var(--font-display)",
                        borderColor: "var(--app-border-strong)",
                        borderRadius: 0,
                      }}
                      onMouseEnter={(e) => {
                        (e.currentTarget as HTMLElement).style.borderColor = "#E10600";
                      }}
                      onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.borderColor = "var(--app-border-strong)";
                      }}
                    >
                    <Settings className="w-2.5 h-2.5" />
                    <span>Admin</span>
                  </Link>
                )}
                  <button
                    onClick={logout}
                    className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest px-2 py-1 transition-colors"
                  style={{ fontFamily: "var(--font-display)", color: "var(--app-soft)" }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "var(--app-text)")}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "var(--app-soft)")}
                  >
                  <LogOut className="w-3 h-3" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="btn-f1 flex items-center gap-1 text-[9px] px-2.5 py-1"
              >
                <LogIn className="w-3 h-3" />
                <span>Sign In</span>
              </Link>
            )}
          </div>

          {/* Mobile Hamburger */}
          <div className="md:hidden flex items-center gap-3">
            <Link to="/search" aria-label="Search" style={{ color: "var(--app-soft)" }}>
              <Search className="w-5 h-5" />
            </Link>
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              style={{ color: "var(--app-soft)" }}
            >
              {theme === "dark-cinema" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <button
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Toggle menu"
              style={{ color: "var(--app-soft)" }}
            >
              {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="md:hidden overflow-hidden border-t"
            style={{ backgroundColor: "var(--app-navbar)", borderTopColor: "var(--app-border)" }}
          >
            <div className="px-4 py-4 space-y-1">
              {NAV_LINKS.map((link) => {
                const active = isActive(link.path);
                return (
                  <Link
                    key={link.name}
                    to={link.path}
                  className="flex items-center px-4 py-3 text-[13px] font-bold uppercase tracking-widest transition-colors"
                  style={{
                      fontFamily: "var(--font-display)",
                      color: active ? "var(--app-text)" : "var(--app-soft)",
                      borderLeft: active ? "3px solid #E10600" : "3px solid transparent",
                  }}
                >
                    {link.name.toUpperCase()}
                  </Link>
                );
              })}

                <div className="pt-4 mt-4 border-t space-y-2" style={{ borderTopColor: "var(--app-border)" }}>
                {user ? (
                  <>
                    <div
                      className="flex items-center gap-2 px-4 py-2 text-xs"
                      style={{ color: "var(--app-soft)", fontFamily: "var(--font-mono)" }}
                    >
                      <User className="w-3.5 h-3.5" />
                      <span>{user.email}</span>
                    </div>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        className="flex items-center justify-center gap-2 w-full py-3 text-[13px] font-bold uppercase tracking-widest text-white"
                        style={{
                          fontFamily: "var(--font-display)",
                          backgroundColor: "#E10600",
                          borderRadius: 0,
                        }}
                      >
                        <Settings className="w-4 h-4" />
                        <span>Admin Hub</span>
                      </Link>
                    )}
                    <button
                      onClick={logout}
                      className="flex items-center justify-center gap-2 w-full py-3 text-[13px] font-bold uppercase tracking-widest border"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "#ffffff",
                        borderColor: "#1C1C1C",
                        backgroundColor: "transparent",
                        borderRadius: 0,
                      }}
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </>
                ) : (
                  <Link
                    to="/login"
                    className="flex items-center justify-center gap-2 w-full py-3 text-[13px] font-bold uppercase tracking-widest text-white"
                    style={{
                      fontFamily: "var(--font-display)",
                      backgroundColor: "#E10600",
                      borderRadius: 0,
                    }}
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Sign In</span>
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
