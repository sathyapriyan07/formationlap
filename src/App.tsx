import { BrowserRouter as Router, Routes, Route, Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { AnimatePresence } from "motion/react";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { DataProvider } from "./context/DataContext";
import { useAuth } from "./context/AuthContext";
import Home from "./pages/Home";
import Races from "./pages/Races";
import RaceDetail from "./pages/RaceDetail";
import Drivers from "./pages/Drivers";
import DriverDetail from "./pages/DriverDetail";
import Teams from "./pages/Teams";
import TeamDetail from "./pages/TeamDetail";
import Circuits from "./pages/Circuits";
import CircuitDetail from "./pages/CircuitDetail";
import Search from "./pages/Search";
import Standings from "./pages/Standings";
import DriverMarket from "./pages/DriverMarket";
import HallOfFame from "./pages/HallOfFame";
import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";
import AdminImport from "./pages/AdminImport";
import AdminCRUD from "./pages/AdminCRUD";
import AdminOpenF1 from "./pages/AdminOpenF1";


function FooterAdminLink() {
  const { isAdmin } = useAuth();
  if (!isAdmin) return null;
  return (
    <Link
      to="/admin"
      className="text-f1-red hover:opacity-80 transition-opacity uppercase tracking-widest text-[11px] font-bold font-display"
    >
      Admin
    </Link>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={location.key}>
        <Route path="/" element={<Home />} />
        <Route path="/races" element={<Races />} />
        <Route path="/races/:id" element={<RaceDetail />} />
        <Route path="/drivers" element={<Drivers />} />
        <Route path="/drivers/:id" element={<DriverDetail />} />
        <Route path="/teams" element={<Teams />} />
        <Route path="/teams/:id" element={<TeamDetail />} />
        <Route path="/circuits" element={<Circuits />} />
        <Route path="/circuits/:id" element={<CircuitDetail />} />
        <Route path="/search" element={<Search />} />
        <Route path="/standings" element={<Standings />} />
        <Route path="/market" element={<DriverMarket />} />
        <Route path="/hall-of-fame" element={<HallOfFame />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/import" element={<ProtectedRoute><AdminImport /></ProtectedRoute>} />
        <Route path="/admin/crud" element={<ProtectedRoute><AdminCRUD /></ProtectedRoute>} />
        <Route path="/admin/bulk-import" element={<ProtectedRoute><AdminImport /></ProtectedRoute>} />
        <Route path="/admin/openf1" element={<ProtectedRoute><AdminOpenF1 /></ProtectedRoute>} />
      </Routes>
    </AnimatePresence>
  );
}

function AppLayout() {
  const { isAdmin } = useAuth();
  return (
    <div
      className="min-h-screen flex flex-col antialiased"
      style={{ backgroundColor: "var(--app-bg)", color: "var(--app-text)" }}
    >
      <Navbar />
      <ScrollToTop />

      <main className="flex-grow">
        <AnimatedRoutes />
      </main>

      {/* F1 Footer */}
      <footer className="border-t py-10 font-display" style={{ borderColor: "var(--app-border)", backgroundColor: "var(--app-footer)" }}>
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 lg:px-12">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div>
              <div className="flex items-center gap-1 mb-2">
                <span className="text-lg font-black uppercase tracking-widest text-f1-red">F</span>
                <span className="text-lg font-black uppercase tracking-widest" style={{ color: "var(--app-text)" }}>OneGrid</span>
              </div>
              <p className="text-[11px] uppercase tracking-widest" style={{ color: "var(--app-soft)" }}>Formula 1 Database</p>
            </div>

            <div className="flex flex-wrap gap-6 text-[11px] uppercase tracking-widest font-bold">
              {[
                { label: "Drivers", to: "/drivers" },
                { label: "Teams", to: "/teams" },
                { label: "Circuits", to: "/circuits" },
                { label: "Races", to: "/races" },
                { label: "Standings", to: "/standings" },
              ].map(({ label, to }) => (
                <Link key={to} to={to} className="transition-colors hover:text-f1-red" style={{ color: "var(--app-soft)" }}>
                  {label}
                </Link>
              ))}
              <FooterAdminLink />
            </div>
          </div>

          <div className="f1-divider my-6" />

          <p className="text-[10px] uppercase tracking-widest" style={{ color: "var(--app-soft)" }}>
            &copy; {new Date().getFullYear()} FOneGrid — Formula 1 Database. Not affiliated with Formula 1.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <DataProvider>
        <AppLayout />
      </DataProvider>
    </Router>
  );
}
