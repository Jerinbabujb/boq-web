import React, { useState } from "react";
import { BOQ, User, UserRole } from "../types";
import { 
  FileText, Plus, Calendar, Clock, UserCheck, 
  Trash2, Edit, CheckCircle2, AlertCircle, FileSpreadsheet, 
  Search, ArrowRight, DollarSign, ListOrdered, Percent, Eye 
} from "lucide-react";

interface DashboardProps {
  boqs: BOQ[];
  currentUser: User;
  onSelectBoq: (boq: BOQ) => void;
  onDeleteBoq: (id: string) => void;
  onCreateBoq: (name: string, description: string) => void;
}

export default function Dashboard({ 
  boqs, 
  currentUser, 
  onSelectBoq, 
  onDeleteBoq, 
  onCreateBoq 
}: DashboardProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "draft" | "pending" | "approved">("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newBoqName, setNewBoqName] = useState("");
  const [newBoqDesc, setNewBoqDesc] = useState("");

  // Calculations for dashboard summary KPIs
  const totalBoqs = boqs.length;
  
  // Calculate total active estimated budget across all approved or pending BOQs
  const totalBudget = boqs.reduce((acc, boq) => {
    const boqTotal = boq.items.reduce((sum, item) => sum + (item.totalRate || 0), 0);
    return acc + boqTotal;
  }, 0);

  // Total items across all BOQs
  const totalItemsCount = boqs.reduce((acc, boq) => acc + boq.items.length, 0);

  // Rate coverage (how many items have a filled unit rate > 0)
  const totalFilledItems = boqs.reduce((acc, boq) => {
    return acc + boq.items.filter(item => (item.unitRate || 0) > 0).length;
  }, 0);

  const globalRateCoverage = totalItemsCount > 0 
    ? Math.round((totalFilledItems / totalItemsCount) * 100) 
    : 0;

  // Filtered BOQs
  const filteredBoqs = boqs.filter(boq => {
    const matchesSearch = boq.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (boq.description || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || boq.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBoqName.trim()) return;
    onCreateBoq(newBoqName, newBoqDesc);
    setNewBoqName("");
    setNewBoqDesc("");
    setShowCreateModal(false);
  };

  // Helper inside dashboard cards to get individual stats
  const getBoqTotals = (boq: BOQ) => {
    const itemsCount = boq.items.length;
    const filledCount = boq.items.filter(i => (i.unitRate || 0) > 0).length;
    const boqTotal = boq.items.reduce((sum, item) => sum + (item.totalRate || 0), 0);
    const coveragePercent = itemsCount > 0 ? Math.round((filledCount / itemsCount) * 100) : 0;
    
    return {
      total: boqTotal,
      itemsCount,
      coverage: coveragePercent
    };
  };

  return (
    <div className="space-y-8 font-sans">
      {/* Top Welcome Title */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-xl border border-slate-950">
        <div className="absolute right-0 bottom-0 translate-x-10 translate-y-10 opacity-5">
          <FileText className="w-96 h-96 text-amber-500" />
        </div>
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <span className="bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs uppercase tracking-widest font-extrabold px-3 py-1 rounded-full">
              Enterprise Dashboard
            </span>
            <h1 className="text-3xl font-black mt-3 text-white uppercase tracking-tight">
              Welcome back, {currentUser.name}
            </h1>
            <p className="text-slate-300 text-sm mt-1.5 max-w-xl leading-relaxed">
              You are signed in as an <strong className="text-amber-400 underline decoration-amber-500/30 capitalize">{currentUser.role}</strong>. 
              {currentUser.role === 'viewer' && " You can inspect details, run queries, and print reports with read-only controls."}
              {currentUser.role === 'estimator' && " You have access to upload construction PDFs, manage unit rates, and run the automatic Rate Applier."}
              {currentUser.role === 'admin' && " You hold full control over the organizational workspace, membership roles, databases, and structural estimates."}
            </p>
          </div>
          
          {currentUser.role !== 'viewer' && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="self-start md:self-center flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold tracking-tight shadow-md transition-all shrink-0 hover:translate-y-[-1px] cursor-pointer"
            >
              <Plus className="w-5 h-5 pointer-events-none" />
              New BOQ Estimate
            </button>
          )}
        </div>
      </div>

      {/* Corporate KPIs Rows */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* KPI 1 */}
        <div className="bg-white p-6 border border-slate-200/80 rounded-2xl shadow-xs hover:shadow-md transition-all relative overflow-hidden group">
          <div className="absolute top-2 right-2 w-1.5 h-12 bg-blue-500 rounded-full" />
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Active Estimates</p>
              <h3 className="text-3xl font-black text-slate-800 mt-2">{totalBoqs}</h3>
            </div>
            <div className="p-3 rounded-xl bg-blue-50 text-blue-600">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Across active lot profiles</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white p-6 border border-slate-200/80 rounded-2xl shadow-xs hover:shadow-md transition-all relative overflow-hidden group">
          <div className="absolute top-2 right-2 w-1.5 h-12 bg-amber-500 rounded-full" />
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Estimated Budget</p>
              <h3 className="text-3xl font-black text-slate-800 mt-2">
                {totalBudget.toLocaleString(undefined, { maximumFractionDigits: 0 })} <span className="text-sm font-semibold text-slate-400">BHD</span>
              </h3>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 text-amber-600">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Summed materials & labor</span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white p-6 border border-slate-200/80 rounded-2xl shadow-xs hover:shadow-md transition-all relative overflow-hidden group">
          <div className="absolute top-2 right-2 w-1.5 h-12 bg-indigo-500 rounded-full" />
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Items Surveyed</p>
              <h3 className="text-3xl font-black text-slate-800 mt-2">{totalItemsCount}</h3>
            </div>
            <div className="p-3 rounded-xl bg-indigo-55 text-indigo-600">
              <ListOrdered className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Distinct product rows extracted</span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white p-6 border border-slate-200/80 rounded-2xl shadow-xs hover:shadow-md transition-all relative overflow-hidden group">
          <div className="absolute top-2 right-2 w-1.5 h-12 bg-emerald-500 rounded-full" />
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Auto Rate Coverage</p>
              <h3 className="text-3xl font-black text-emerald-600 mt-2">
                {globalRateCoverage}%
              </h3>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
              <Percent className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 w-full bg-slate-100 h-1.5 rounded-full overflow-hidden border border-slate-200">
            <div 
              className="bg-emerald-500 h-full rounded-full transition-all duration-500" 
              style={{ width: `${globalRateCoverage}%` }}
            />
          </div>
        </div>
      </div>

      {/* BOQ Estimations Listing */}
      <div className="bg-white border border-slate-200 rounded-3xl shadow-xs overflow-hidden">
        
        {/* Header toolbar */}
        <div className="p-6 border-b border-slate-150 flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-800 uppercase tracking-tight">Operational Bills of Quantities (BOQ)</h2>
            <p className="text-xs text-slate-400 mt-0.5">Edit, model rates, or extract PDF files to fill the rows.</p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-stretch gap-3">
            {/* Search Input */}
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                <Search className="w-4 h-4 text-slate-400" />
              </span>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search estimate file name..."
                className="pl-9 pr-4 py-2 border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-500/55 text-sm text-slate-800 rounded-xl w-full sm:w-64 transition-all placeholder-slate-400"
              />
            </div>

            {/* Filter buttons */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1 self-start sm:self-auto text-xs font-semibold border border-slate-200">
              {(["all", "draft", "pending", "approved"] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-lg capitalize transition-all cursor-pointer ${
                    statusFilter === status 
                      ? "bg-amber-500/20 text-amber-900 border border-amber-500/10 shadow-sm font-bold" 
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* List table */}
        {filteredBoqs.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-12 h-12 text-slate-300 mx-auto" />
            <h4 className="font-bold text-slate-400 mt-4">No estimates found</h4>
            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
              No BOQ records matching filters. Click the &quot;New BOQ Estimate&quot; button to set up a new sheet or try another keyword.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredBoqs.map((boq) => {
              const stats = getBoqTotals(boq);
              return (
                <div 
                  key={boq.id}
                  className="p-6 hover:bg-slate-50/50 transition-all flex flex-col md:flex-row gap-6 items-start md:items-center justify-between"
                >
                  <div className="space-y-1 max-w-lg">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-extrabold text-slate-900 text-base hover:text-amber-600 transition-colors cursor-pointer" onClick={() => onSelectBoq(boq)}>
                        {boq.name}
                      </h3>
                      <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded border ${
                        boq.status === "approved" 
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                          : boq.status === "pending"
                          ? "bg-amber-55 text-amber-700 border-amber-200 animate-pulse"
                          : "bg-slate-100 text-slate-500 border-slate-300"
                      }`}>
                        {boq.status}
                      </span>
                    </div>
                    {boq.description && (
                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {boq.description}
                      </p>
                    )}
                    
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-400 font-medium pt-1">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> Updated {new Date(boq.lastModified).toLocaleDateString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5" /> By {boq.createdBy}
                      </span>
                      <span className="flex items-center gap-1">
                        <ListOrdered className="w-3.5 h-3.5" /> {stats.itemsCount} rows
                      </span>
                    </div>
                  </div>

                  {/* Estimation stats column */}
                  <div className="flex items-center gap-8 self-stretch md:self-auto justify-between md:justify-end border-t md:border-t-0 border-slate-100 pt-4 md:pt-0">
                    <div className="text-left md:text-right space-y-1">
                      <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Estimated Total</p>
                      <p className="text-lg font-black text-slate-900">
                        {stats.total.toLocaleString(undefined, { maximumFractionDigits: 0 })}{" "}
                        <span className="text-xs font-semibold text-slate-400 font-mono">BHD</span>
                      </p>
                      
                      <div className="flex items-center gap-2 justify-end">
                        <span className="text-[11px] font-bold text-slate-400">Rate Complete:</span>
                        <span className={`text-xs font-bold ${stats.coverage === 100 ? "text-emerald-600" : "text-amber-600"}`}>
                          {stats.coverage}%
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onSelectBoq(boq)}
                        className="p-2.5 rounded-xl border border-slate-200 hover:border-slate-350 hover:bg-slate-50 text-slate-500 hover:text-slate-800 transition-all flex items-center justify-center cursor-pointer bg-white shadow-xs"
                        title="View & Edit"
                      >
                        <Edit className="w-4.5 h-4.5" />
                      </button>

                      {currentUser.role !== 'viewer' && (
                        <button
                          onClick={() => onDeleteBoq(boq.id)}
                          className="p-2.5 rounded-xl border border-red-200 hover:border-red-400 hover:bg-red-50 text-red-600 hover:text-red-700 transition-all flex items-center justify-center cursor-pointer bg-white shadow-xs animate-pulse-once"
                          title="Delete BOQ"
                        >
                          <Trash2 className="w-4.5 h-4.5" />
                        </button>
                      )}
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Corporate Construction Showcase / Guidance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-indigo-50 p-6 rounded-3xl relative overflow-hidden shadow-md">
          <div className="absolute right-0 top-0 translate-x-12 translate-y-[-12px] text-white/5 font-black text-9xl select-none">
            AI
          </div>
          <h3 className="font-bold text-lg text-white">How the smart Rate Applier works</h3>
          <p className="text-xs text-indigo-100 leading-relaxed mt-2.5">
            Our proprietary Estimating Engine scans standard descriptions of items inside bills of quantities 
            (such as &quot;0.35mm corrugated metal sheets&quot;, &quot;excavate footings&quot;, or &quot;3 coats weather shield emulsion paint&quot;) 
            and computes a semantic Jaccard matching coeff against approved historical pricing lists.
            It then injects the unit cost automatically, allowing your team to complete full tenders inside seconds.
          </p>
          <div className="mt-4 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-indigo-100 bg-white/10 text-[11px] font-semibold border border-white/10">
            <CheckCircle2 className="w-3.5 h-3.5 text-amber-300" /> Active with 14 system rules.
          </div>
        </div>

        <div className="bg-white border border-slate-200 text-slate-800 p-6 rounded-3xl relative overflow-hidden shadow-xs">
          <h3 className="font-bold text-lg text-slate-905">Assigned Role Matrix & Permissions</h3>
          <div className="space-y-2 mt-4 text-xs">
            <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
              <span className="font-bold text-amber-600 min-w-16 uppercase text-[10px]">ADMIN:</span>
              <span className="text-slate-600">Creates/deletes BOQs, updates client roles, configures auto rate databases, edits sheets.</span>
            </div>
            <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
              <span className="font-bold text-blue-600 min-w-16 uppercase text-[10px]">ESTIMATOR:</span>
              <span className="text-slate-600">Uploads scanned files, edits quantities/costs, applies rate matches, print sheets.</span>
            </div>
            <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
              <span className="font-bold text-emerald-600 min-w-16 uppercase text-[10px]">VIEWER:</span>
              <span className="text-slate-600">Read-only tabs. Can analyze items, run chatbot assist queries, and export reports.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Create BOQ Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4">
          <div className="relative bg-white rounded-3xl overflow-hidden shadow-2xl max-w-md w-full border border-slate-100 p-6 space-y-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900 uppercase tracking-tight">Initialize New BOQ Estimation</h3>
              <p className="text-xs text-slate-400">Provide naming references for your construction bid proposal.</p>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                  BOQ Tender Name
                </label>
                <input
                  type="text"
                  required
                  value={newBoqName}
                  onChange={(e) => setNewBoqName(e.target.value)}
                  placeholder="e.g., Sudan Police Post Reconstruction"
                  className="w-full px-4 py-2.5 border border-slate-205 bg-slate-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/50 font-medium text-slate-900 text-sm placeholder-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Project Description
                </label>
                <textarea
                  rows={3}
                  value={newBoqDesc}
                  onChange={(e) => setNewBoqDesc(e.target.value)}
                  placeholder="Provide scope, lot indicators, site coordinates, and supervisor remarks..."
                  className="w-full px-4 py-2.5 border border-slate-205 bg-slate-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/50 font-medium text-slate-900 text-xs placeholder-slate-400"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-500 hover:text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer border border-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-sm font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  Create Proposal
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
