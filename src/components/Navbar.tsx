import { Link, useLocation } from "react-router-dom";
import { motion } from "motion/react";
import { Home, Flag, Users, Building2, Map, Trophy, Search } from "lucide-react";
import ThemeSwitcher from "./ThemeSwitcher";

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

const MOBILE_NAV_LINKS = [
  { name: "Home", path: "/", icon: Home },
  { name: "Races", path: "/races", icon: Flag },
  { name: "Drivers", path: "/drivers", icon: Users },
  { name: "Teams", path: "/teams", icon: Building2 },
  { name: "Circuits", path: "/circuits", icon: Map },
  { name: "Standings", path: "/standings", icon: Trophy },
];

export default function Navbar() {
  const location = useLocation();

  const isActive = (path: string) =>
    path === "/" ? location.pathname === "/" : location.pathname.startsWith(path);

  return (
    <>
      {/* Desktop Top Navbar */}
      <nav
        className="hidden md:block fixed top-0 left-0 right-0 z-50 h-14"
        style={{
          backgroundColor: "var(--app-navbar)",
          backdropFilter: "blur(12px)",
          borderBottom: "1px solid var(--app-border)",
        }}
      >
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 lg:px-12 h-full">
          <div className="flex items-center justify-between h-full">
            <Link to="/" className="flex items-center gap-0.5 shrink-0" aria-label="FOneGrid Home">
              <span className="text-lg font-black uppercase tracking-tight text-f1-red">F</span>
              <span className="text-lg font-black uppercase tracking-tight" style={{ color: "var(--app-text)" }}>OneGrid</span>
            </Link>

            <div className="flex items-center gap-1 h-full">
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

            <div className="flex items-center gap-1">
              <ThemeSwitcher />
              <Link
                to="/search"
                aria-label="Search"
                className="w-9 h-9 flex items-center justify-center transition-colors rounded-lg"
                style={{ color: "var(--app-muted)" }}
              >
                <Search className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Bottom Navbar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-50"
        style={{
          backgroundColor: "var(--app-navbar)",
          backdropFilter: "blur(12px)",
          borderTop: "1px solid var(--app-border)",
        }}
      >
        <div className="flex items-center justify-around h-14">
          {MOBILE_NAV_LINKS.map((link) => {
            const active = isActive(link.path);
            const Icon = link.icon;
            return (
              <Link
                key={link.name}
                to={link.path}
                className="flex flex-col items-center justify-center gap-0.5 min-w-0 flex-1 h-full"
                style={{ color: active ? "#E10600" : "var(--app-muted)" }}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[8px] font-bold uppercase tracking-wider">{link.name}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
