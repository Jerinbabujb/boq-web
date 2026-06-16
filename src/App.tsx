import React, { useState, useEffect } from "react";
import { BOQ, User, HistoricalRate, UserRole } from "./types";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import BOQEditor from "./components/BOQEditor";
import RateApplierManager from "./components/RateApplierManager";
import MemberManager from "./components/MemberManager";
import AIQueryPanel from "./components/AIQueryPanel";
import { 
  FileText, LayoutDashboard, Database, Users, 
  Bot, LogOut, ShieldCheck, User as UserIcon, Loader2
} from "lucide-react";

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const savedUser = localStorage.getItem("build_estimate_user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });
  const [activeTab, setActiveTab] = useState<"dashboard" | "knowledge" | "team" | "ai">("dashboard");
  const [selectedBoq, setSelectedBoq] = useState<BOQ | null>(null);
  const [boqToDelete, setBoqToDelete] = useState<string | null>(null);

  // Core state from DB endpoints
  const [boqs, setBoqs] = useState<BOQ[]>([]);
  const [rates, setRates] = useState<HistoricalRate[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Initial loading fetch data
  useEffect(() => {
    async function loadData() {
      try {
        const [boqsRes, ratesRes, usersRes] = await Promise.all([
          fetch("/api/boqs"),
          fetch("/api/rates"),
          fetch("/api/users")
        ]);

        if (boqsRes.ok && ratesRes.ok && usersRes.ok) {
          const boqsData = await boqsRes.json();
          const ratesData = await ratesRes.json();
          const usersData = await usersRes.json();
          
          setBoqs(boqsData);
          setRates(ratesData);
          setUsers(usersData);
        }
      } catch (err) {
        console.error("Failed to fetch initial fullstack state:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [currentUser]);

  // Handle Login success
  const handleLoginSuccess = (user: User) => {
    try {
      localStorage.setItem("build_estimate_user", JSON.stringify(user));
    } catch (e) {
      console.error("Failed to store user in localStorage:", e);
    }
    setCurrentUser(user);
    setActiveTab("dashboard");
    setSelectedBoq(null);
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem("build_estimate_user");
    } catch (e) {
      console.error("Failed to remove user from localStorage:", e);
    }
    setCurrentUser(null);
    setSelectedBoq(null);
    setActiveTab("dashboard");
  };

  // Create new blank BOQ
  const handleCreateBoq = async (name: string, description: string) => {
    if (!currentUser) return;
    try {
      const res = await fetch("/api/boqs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          createdBy: currentUser.name
        })
      });

      if (res.ok) {
        const newBoq = await res.json();
        setBoqs((prev) => [newBoq, ...prev]);
        setSelectedBoq(newBoq); // instantly switch to editor mode for this new BOQ
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Delete BOQ
  const handleDeleteBoq = (id: string) => {
    setBoqToDelete(id);
  };

  const performDeleteBoq = async (id: string) => {
    try {
      const res = await fetch(`/api/boqs/${id}`, { method: "DELETE" });
      if (res.ok) {
        setBoqs((prev) => prev.filter((b) => b.id !== id));
        if (selectedBoq?.id === id) {
          setSelectedBoq(null);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Save changes from editor back into client list state
  const handleSaveBoq = (updatedBoq: BOQ) => {
    setBoqs((prev) => prev.map((b) => b.id === updatedBoq.id ? updatedBoq : b));
    setSelectedBoq(updatedBoq);
  };

  // Apply Rate Applier endpoint caller
  const handleApplyRateApplier = async (boqId: string, itemIds?: string[]) => {
    const res = await fetch(`/api/boqs/apply-rate-applier`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ boqId, itemIds })
    });
    if (!res.ok) throw new Error("Automatic rate applier server issue.");
    const data = await res.json();
    
    // Update local state list
    setBoqs((prev) => prev.map((b) => b.id === data.boq.id ? data.boq : b));
    return data;
  };

  // Add historical rate
  const handleAddRate = async (newRateRule: Omit<HistoricalRate, 'id'>) => {
    try {
      const res = await fetch("/api/rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newRateRule)
      });
      if (res.ok) {
        const createdRule = await res.json();
        setRates((prev) => [createdRule, ...prev]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete rate rule
  const handleDeleteRate = async (id: string) => {
    try {
      const res = await fetch(`/api/rates/${id}`, { method: "DELETE" });
      if (res.ok) {
        setRates((prev) => prev.filter((r) => r.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Team Enrol Member user Addition
  const handleAddUser = async (newTeamMember: Omit<User, 'id'>) => {
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTeamMember)
      });
      if (res.ok) {
        const createdMember = await res.json();
        setUsers((prev) => [...prev, createdMember]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Patch Team Member Role
  const handleUpdateUserRole = async (id: string, role: UserRole) => {
    try {
      const res = await fetch(`/api/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role })
      });
      if (res.ok) {
        const updatedMember = await res.json();
        setUsers((prev) => prev.map((u) => u.id === id ? updatedMember : u));
        
        // If we updated our own role in real-time, modify current logged-in state!
        if (currentUser?.id === id) {
          setCurrentUser(updatedMember);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!currentUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50/50 flex items-center justify-center font-sans">
        <div className="text-center space-y-3">
          <Loader2 className="w-10 h-10 animate-spin text-amber-600 mx-auto" />
          <h4 className="font-bold text-slate-500 text-sm uppercase tracking-wider">Synchronizing Corporate Estimates...</h4>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
      
      {/* Top Workspace Header (Hidden in direct print mode) */}
      <header className="bg-white border-b border-[#e2e8f0]/80 px-6 py-4 flex items-center justify-between sticky top-0 z-40 print:hidden shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 bg-amber-500 flex items-center justify-center rounded-xl text-black font-bold select-none cursor-pointer hover:bg-amber-600 transition-colors" onClick={() => { setSelectedBoq(null); setActiveTab("dashboard"); }}>
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <span className="font-extrabold text-slate-900 tracking-tight text-base cursor-pointer uppercase" onClick={() => { setSelectedBoq(null); setActiveTab("dashboard"); }}>BuildEstimate Pro</span>
            <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">Construction Suite</span>
          </div>
        </div>

        {/* Workspace Central Navigation tabs */}
        {!selectedBoq && (
          <nav className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-500 border border-slate-200">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all cursor-pointer ${
                activeTab === "dashboard" ? "bg-amber-500/15 text-amber-800 shadow-xs border border-amber-500/10 font-bold" : "hover:text-slate-800 hover:bg-slate-200/50"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              Estimates Hub
            </button>
            <button
              onClick={() => setActiveTab("knowledge")}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all cursor-pointer ${
                activeTab === "knowledge" ? "bg-amber-500/15 text-amber-800 shadow-xs border border-amber-500/10 font-bold" : "hover:text-slate-800 hover:bg-slate-200/50"
              }`}
            >
              <Database className="w-4 h-4" />
              Rate applier Rules
            </button>
            <button
              onClick={() => setActiveTab("team")}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all cursor-pointer ${
                activeTab === "team" ? "bg-amber-500/15 text-amber-800 shadow-xs border border-amber-500/10 font-bold" : "hover:text-slate-800 hover:bg-slate-200/50"
              }`}
            >
              <Users className="w-4 h-4" />
              Team Roles
            </button>
            <button
              onClick={() => setActiveTab("ai")}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all cursor-pointer ${
                activeTab === "ai" ? "bg-indigo-50 text-indigo-700 shadow-xs border border-indigo-200/50 font-bold" : "hover:text-slate-800 hover:bg-slate-200/50"
              }`}
            >
              <Bot className="w-4 h-4 text-indigo-500" />
              Gemini Copilot
            </button>
          </nav>
        )}

        {/* Current user Profile information & Logout banner */}
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="flex items-center gap-1.5 justify-end">
              <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded border leading-none ${
                currentUser.role === 'admin' 
                  ? "text-rose-600 bg-rose-50 border-rose-200" 
                  : currentUser.role === 'estimator' 
                  ? "text-blue-600 bg-blue-50 border-blue-200"
                  : "text-emerald-600 bg-emerald-50 border-emerald-200"
              }`}>
                {currentUser.role}
              </span>
              <span className="font-bold text-slate-800 text-xs hidden sm:inline">{currentUser.name}</span>
            </div>
            <span className="block text-[10px] text-slate-400 font-medium hidden sm:inline">{currentUser.email}</span>
          </div>

          <button
            onClick={handleLogout}
            className="p-2 border border-slate-200 hover:border-red-200 hover:bg-red-50 text-slate-500 hover:text-red-600 rounded-xl cursor-pointer transition-all bg-white shadow-xs"
            title="Log Out"
          >
            <LogOut className="w-4.5 h-4.5" />
          </button>
        </div>
      </header>

      {/* Mobile Top Navigation tabs */}
      {!selectedBoq && (
        <div className="md:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center justify-between overflow-x-auto gap-2 text-[11px] font-semibold text-slate-500 print:hidden shadow-xs">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`flex-1 text-center py-2 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
              activeTab === "dashboard" ? "bg-amber-500/15 text-amber-800 font-bold" : "hover:text-slate-800"
            }`}
          >
            Hub
          </button>
          <button
            onClick={() => setActiveTab("knowledge")}
            className={`flex-1 text-center py-2 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
              activeTab === "knowledge" ? "bg-amber-500/15 text-amber-800 font-bold" : "hover:text-slate-800"
            }`}
          >
            Rules
          </button>
          <button
            onClick={() => setActiveTab("team")}
            className={`flex-1 text-center py-2 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
              activeTab === "team" ? "bg-amber-500/15 text-amber-800 font-bold" : "hover:text-slate-800"
            }`}
          >
            Team
          </button>
          <button
            onClick={() => setActiveTab("ai")}
            className={`flex-1 text-center py-2 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
              activeTab === "ai" ? "bg-indigo-50 text-indigo-700 font-bold" : "hover:text-slate-800"
            }`}
          >
            Gemini
          </button>
        </div>
      )}

      {/* Main Container body spacer */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
        
        {/* Editor component is overlayed above tabs if a BOQ is active */}
        {selectedBoq ? (
          <BOQEditor
            boq={selectedBoq}
            currentUser={currentUser}
            onBack={() => { setSelectedBoq(null); setActiveTab("dashboard"); }}
            onSave={handleSaveBoq}
            onApplyRateApplier={handleApplyRateApplier}
          />
        ) : (
          <>
            {activeTab === "dashboard" && (
              <Dashboard
                boqs={boqs}
                currentUser={currentUser}
                onSelectBoq={setSelectedBoq}
                onDeleteBoq={handleDeleteBoq}
                onCreateBoq={handleCreateBoq}
              />
            )}

            {activeTab === "knowledge" && (
              <RateApplierManager
                currentUser={currentUser}
                rates={rates}
                onAddRate={handleAddRate}
                onDeleteRate={handleDeleteRate}
              />
            )}

            {activeTab === "team" && (
              <MemberManager
                currentUser={currentUser}
                users={users}
                onAddUser={handleAddUser}
                onUpdateUserRole={handleUpdateUserRole}
              />
            )}

            {activeTab === "ai" && (
              <AIQueryPanel
                currentUser={currentUser}
                currentBoq={null}
              />
            )}
          </>
        )}

      </main>

      <footer className="py-6 border-t border-slate-200/80 text-center text-[11px] text-slate-400 font-medium bg-white print:hidden">
        BuildEstimate Pro Platform • Designed for Engineering estimating and Construction surveyor workflow orchestration • Version 1.4.0
      </footer>

      {boqToDelete && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 flex flex-col gap-4 text-slate-800 animate-scale-up">
            <h3 className="font-bold text-lg text-slate-900">Delete Bill of Quantities?</h3>
            <p className="text-sm text-slate-500 leading-relaxed">Are you sure you want to delete this structural bill of quantities estimation permanently? This action cannot be undone.</p>
            <div className="flex gap-3 justify-end mt-2">
              <button 
                onClick={() => setBoqToDelete(null)} 
                className="px-4 py-2 text-sm font-semibold rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={() => { 
                  if (boqToDelete) {
                    performDeleteBoq(boqToDelete); 
                    setBoqToDelete(null); 
                  }
                }} 
                className="px-4 py-2 text-sm font-bold rounded-xl bg-red-600 hover:bg-red-500 text-white cursor-pointer shadow-xs transition-colors"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
