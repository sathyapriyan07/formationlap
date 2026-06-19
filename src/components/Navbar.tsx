import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { Menu, X, Search, Settings, ShieldAlert, Flag, Sun, Moon, LogIn, LogOut, User } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const { user, isAdmin, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close mobile menu on path changes
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  const navLinks = [
    { name: "Home", path: "/" },
    { name: "Races", path: "/races" },
    { name: "Drivers", path: "/drivers" },
    { name: "Teams", path: "/teams" },
    { name: "Circuits", path: "/circuits" }
  ];

  return (
    <nav
      id="main-app-navbar"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-dark-950/80 backdrop-blur-md border-b border-white/5 py-3"
          : "bg-gradient-to-b from-dark-950/90 to-transparent py-5"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Logo Brand */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center group">
              <span className="text-2xl font-black tracking-tighter text-f1 italic group-hover:text-red-500 transition-colors">
                F<span className="text-white ml-1 not-italic font-light opacity-80">OneGrid</span>
              </span>
            </Link>
          </div>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center space-x-8">
            {navLinks.map((link) => {
              const isActive =
                link.path === "/"
                  ? location.pathname === "/"
                  : location.pathname.startsWith(link.path);
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`text-xs font-semibold tracking-widest transition-colors duration-200 relative py-1 ${
                    isActive
                      ? "text-white font-bold"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  {link.name.toUpperCase()}
                  {isActive && (
                    <motion.div
                      layoutId="nav-active-bar"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-f1 rounded-full"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                </Link>
              );
            })}
          </div>

          {/* Utility Tools & Admin CTA */}
          <div className="hidden md:flex items-center space-x-5">
            <Link
              to="/search"
              aria-label="Search FOneGrid"
              className="p-1.5 text-gray-400 hover:text-white rounded-full hover:bg-white/5 transition-all"
            >
              <Search className="w-5 h-5" />
            </Link>

            <button
              onClick={toggleTheme}
              aria-label="Toggle Theme Style"
              title={theme === "dark-cinema" ? "Technical White Mode" : "Dark Cinema Mode"}
              className="p-1.5 text-gray-400 hover:text-white rounded-full hover:bg-white/5 transition-all flex items-center justify-center cursor-pointer"
            >
              {theme === "dark-cinema" ? (
                <Sun className="w-5 h-5 text-amber-400" />
              ) : (
                <Moon className="w-5 h-5 text-slate-700" />
              )}
            </button>

            {user ? (
              <>
                <span className="text-[10px] text-gray-500 font-mono">{user.email}</span>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="flex items-center space-x-1.5 bg-white/5 hover:bg-f1 text-white text-xs font-semibold px-4 py-2 rounded-full border border-white/10 hover:border-transparent transition-all"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Admin Hub</span>
                  </Link>
                )}
                <button
                  onClick={logout}
                  className="flex items-center space-x-1.5 text-gray-400 hover:text-white text-xs font-semibold px-3 py-2 rounded-full hover:bg-white/5 transition-all cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="flex items-center space-x-1.5 bg-f1 hover:bg-f1-hover text-white text-xs font-semibold px-4 py-2 rounded-full transition-all"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </Link>
            )}
          </div>

          {/* Mobile Hamburguer Trigger */}
          <div className="md:hidden flex items-center space-x-4">
            <button
              onClick={toggleTheme}
              aria-label="Toggle Theme Style"
              className="p-1 text-gray-400 hover:text-white cursor-pointer"
            >
              {theme === "dark-cinema" ? (
                <Sun className="w-5 h-5 text-amber-500" />
              ) : (
                <Moon className="w-5 h-5 text-slate-700" />
              )}
            </button>

            <Link
              to="/search"
              aria-label="Search"
              className="p-1 text-gray-400 hover:text-white"
            >
              <Search className="w-5 h-5" />
            </Link>
            
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-gray-400 hover:text-white focus:outline-none focus:ring-1 focus:ring-white/10 p-1"
              aria-label="Toggle navigation menu"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Slide-out menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden bg-dark-900 border-b border-white/10"
          >
            <div className="px-4 pt-2 pb-6 space-y-3">
              {navLinks.map((link) => {
                const isActive =
                  link.path === "/"
                    ? location.pathname === "/"
                    : location.pathname.startsWith(link.path);
                return (
                  <Link
                    key={link.name}
                    to={link.path}
                    className={`block px-3 py-2.5 rounded-lg text-xs font-bold tracking-widest transition-colors ${
                      isActive
                        ? "bg-f1/10 text-white font-bold"
                        : "text-white/60 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {link.name.toUpperCase()}
                  </Link>
                );
              })}

              <div className="pt-4 border-t border-white/5 flex flex-col space-y-3">
                {user ? (
                  <>
                    <div className="flex items-center justify-center space-x-2 text-gray-400 text-xs font-mono py-2">
                      <User className="w-3.5 h-3.5" />
                      <span>{user.email}</span>
                    </div>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        className="flex items-center justify-center space-x-2 bg-f1 text-white text-sm font-semibold py-3 rounded-lg"
                      >
                        <Settings className="w-4 h-4" />
                        <span>Admin Hub</span>
                      </Link>
                    )}
                    <button
                      onClick={logout}
                      className="flex items-center justify-center space-x-2 bg-white/5 border border-white/10 text-white text-sm font-semibold py-3 rounded-lg cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </>
                ) : (
                  <Link
                    to="/login"
                    className="flex items-center justify-center space-x-2 bg-f1 text-white text-sm font-semibold py-3 rounded-lg"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Sign In</span>
                  </Link>
                )}

                <button
                  onClick={toggleTheme}
                  className="flex items-center justify-center space-x-2 bg-white/5 border border-white/10 text-white text-sm font-semibold py-3 rounded-lg cursor-pointer"
                >
                  {theme === "dark-cinema" ? (
                    <>
                      <Sun className="w-4 h-4 text-amber-500" />
                      <span>Technical White Mode</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-4 h-4 text-slate-700" />
                      <span>Dark Cinema Mode</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
