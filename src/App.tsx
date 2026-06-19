import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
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
import Login from "./pages/Login";

// Admin components
import AdminDashboard from "./pages/AdminDashboard";
import AdminImport from "./pages/AdminImport";
import AdminCRUD from "./pages/AdminCRUD";

function FooterAdminLink() {
  const { isAdmin } = useAuth();
  if (!isAdmin) return null;
  return <Link to="/admin" className="text-f1 hover:brightness-125 transition-all">Admin Console</Link>;
}

export default function App() {
  return (
    <Router>
      <div className="bg-[#050505] min-h-screen text-white font-sans flex flex-col antialiased relative">
        
        {/* Background Atmosphere Blurs */}
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
          <div className="absolute top-0 right-0 w-[600px] h-[400px] bg-[#d32f2f]/[0.12] blur-[120px] rounded-full"></div>
          <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-[#1e88e5]/[0.08] blur-[120px] rounded-full"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[300px] bg-[#e10600]/[0.05] blur-[100px] rounded-[100%] rotate-[-5deg]"></div>
        </div>

        {/* Sticky Global Navigation */}
        <Navbar />

        {/* Root Viewports switcher */}
        <main className="flex-grow relative z-10">
          <Routes>
            <Route path="/" element={<Home />} />
            
            {/* Grands Prix calendar routes */}
            <Route path="/races" element={<Races />} />
            <Route path="/races/:id" element={<RaceDetail />} />
            
            {/* Driver biography routes */}
            <Route path="/drivers" element={<Drivers />} />
            <Route path="/drivers/:id" element={<DriverDetail />} />
            
            {/* Constructors engineering routes */}
            <Route path="/teams" element={<Teams />} />
            <Route path="/teams/:id" element={<TeamDetail />} />
            
            {/* Tracks specs routes */}
            <Route path="/circuits" element={<Circuits />} />
            <Route path="/circuits/:id" element={<CircuitDetail />} />
            
            {/* Search engine dashboard */}
            <Route path="/search" element={<Search />} />
            <Route path="/standings" element={<Standings />} />
            <Route path="/login" element={<Login />} />
            
            {/* Administrative console hubs (admin-only) */}
            <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/import" element={<ProtectedRoute><AdminImport /></ProtectedRoute>} />
            <Route path="/admin/crud" element={<ProtectedRoute><AdminCRUD /></ProtectedRoute>} />
          </Routes>
        </main>

        {/* Minimalist Cinematic footer info row */}
        <footer className="bg-[#050508] border-t border-white/5 py-12 font-mono text-xs text-gray-500 text-center select-none">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-left">
              <span className="font-display font-black text-sm text-white tracking-widest uppercase">
                F<span className="text-f1">OneGrid</span>
              </span>
              <p className="mt-2 text-[10px] leading-relaxed max-w-xs text-gray-600 font-sans">
                A premium Apple TV+ inspired interactive Formula 1 database indexing championship drivers history, constructor telemetry, and track details.
              </p>
            </div>

            <div className="flex gap-6 text-[10px] uppercase font-bold tracking-widest">
              <Link to="/drivers" className="hover:text-white transition-colors">Drivers</Link>
              <Link to="/teams" className="hover:text-white transition-colors">Constructors</Link>
              <Link to="/circuits" className="hover:text-white transition-colors">Circuits</Link>
              <Link to="/races" className="hover:text-white transition-colors">Grands Prix</Link>
              <FooterAdminLink />
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-white/[0.02] text-[9px] text-gray-700 font-sans leading-none">
            &copy; {new Date().getFullYear()} FOneGrid. Designed & Engineered with precision for elite motorsport enthusiasts.
          </div>
        </footer>

      </div>
    </Router>
  );
}
