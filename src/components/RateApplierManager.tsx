import React, { useState } from "react";
import { HistoricalRate, User } from "../types";
import { Sparkles, FileText, Plus, Trash2, CheckCircle2, ChevronRight, HelpCircle, HardHat } from "lucide-react";

interface RateApplierManagerProps {
  currentUser: User;
  rates: HistoricalRate[];
  onAddRate: (rate: Omit<HistoricalRate, 'id'>) => void;
  onDeleteRate: (id: string) => void;
}

export default function RateApplierManager({ 
  currentUser, 
  rates, 
  onAddRate, 
  onDeleteRate 
}: RateApplierManagerProps) {
  const [itemName, setItemName] = useState("");
  const [descriptionPattern, setDescriptionPattern] = useState("");
  const [unit, setUnit] = useState("PC");
  const [unitRate, setUnitRate] = useState<number>(0);
  const [keywordsInput, setKeywordsInput] = useState("");

  const [success, setSuccess] = useState("");

  const handleRateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName || unitRate <= 0) return;

    const keywords = keywordsInput 
      ? keywordsInput.split(",").map(k => k.trim().toLowerCase()) 
      : itemName.toLowerCase().split(/\s+/).filter(w => w.length > 2);

    onAddRate({
      itemName,
      descriptionPattern,
      unit,
      unitRate,
      keywords
    });

    setItemName("");
    setDescriptionPattern("");
    setUnit("PC");
    setUnitRate(0);
    setKeywordsInput("");
    
    setSuccess("Historical Rate Rule added successfully to corporate matching database!");
    setTimeout(() => setSuccess(""), 4000);
  };

  return (
    <div className="space-y-8 font-sans">
      
      {/* Title block */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-805 uppercase tracking-tight">Smart Rate Applier Knowledge Base</h2>
          <p className="text-sm text-slate-500 mt-1">Manage approved engineering units and corresponding pricing rules for semantic auto-estimation.</p>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white border border-slate-200 text-amber-800 rounded-xl text-xs font-semibold shadow-sm">
          <Sparkles className="w-3.5 h-3.5" /> Approved Rules Base: {rates.length}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Rules Input form */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs p-6 space-y-6 h-fit">
          <div>
            <h3 className="text-base font-bold text-slate-850 uppercase tracking-tight">Create Matching Rule</h3>
            <p className="text-xs text-slate-500 mt-0.5">Define trigger keywords to match standard material items.</p>
          </div>

          {currentUser.role === 'admin' ? (
            <form onSubmit={handleRateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Item Reference Name
                </label>
                <input
                  type="text"
                  required
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="e.g., Sudan Red Brick Masonry"
                  className="w-full px-4 py-2 border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-500/50 text-slate-800 rounded-xl text-xs font-medium placeholder-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Matching Keywords (Comma separated)
                </label>
                <input
                  type="text"
                  value={keywordsInput}
                  onChange={(e) => setKeywordsInput(e.target.value)}
                  placeholder="e.g., brick, masonry, 200mm, mortar"
                  className="w-full px-4 py-2 border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-500/50 text-slate-800 rounded-xl text-xs font-medium placeholder-slate-400"
                />
                <p className="text-[10px] text-slate-400 mt-1">If empty, we'll auto-extract relevant nouns from reference name.</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Standard Unit
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-500/50 text-slate-850 rounded-xl text-xs font-semibold"
                  >
                    {["PC", "LM", "SM", "ITEM", "m2", "m3", "CM", "ml", "no", "ton", "ROLLS", "L.S"].map(u => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Unit Price (SDG)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={unitRate || ""}
                    onChange={(e) => setUnitRate(Number(e.target.value))}
                    placeholder="e.g., 3800"
                    className="w-full px-4 py-2 border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-500/55 text-slate-900 rounded-xl text-xs font-bold placeholder-slate-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Standard Contract description
                </label>
                <textarea
                  rows={3}
                  value={descriptionPattern}
                  onChange={(e) => setDescriptionPattern(e.target.value)}
                  placeholder="Provide detailed engineering remarks about material grades, dimensions, or mixes..."
                  className="w-full px-4 py-2 border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-500/50 text-slate-800 rounded-xl text-xs font-medium placeholder-slate-400"
                />
              </div>

              {success && (
                <div className="bg-emerald-50 border border-emerald-205 rounded-xl p-3 text-[11px] text-emerald-800 font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  {success}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-extrabold rounded-xl text-xs flex items-center justify-center gap-1 shadow-sm cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4" /> Add Rate Rule
              </button>
            </form>
          ) : (
            <div className="space-y-4 text-center py-6">
              <HardHat className="w-10 h-10 text-slate-400 mx-auto" />
              <div className="space-y-1">
                <p className="font-bold text-slate-700 text-sm">Privileged settings blocked</p>
                <p className="text-xs text-slate-500">
                  Only signed in **Administrators** can adding or manipulate historical rate definitions. 
                  Please quickly switch to **Jerin Babu** on the profile selection to bypass constraints.
                </p>
              </div>
            </div>
          )}

        </div>

        {/* Knowledge database list */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden lg:col-span-2">
          
          <div className="p-6 border-b border-slate-100">
            <h3 className="font-bold text-slate-850 uppercase tracking-tight">Approved Item Rate Registers</h3>
            <p className="text-xs text-slate-500">These approved constants fuel the automatic &quot;Match Rates&quot; and Jaccard estimators inside the editor block.</p>
          </div>

          <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
            {rates.map(r => (
              <div key={r.id} className="p-5 flex justify-between items-start hover:bg-slate-50/55 gap-4 transition-colors">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-bold text-slate-800 text-sm">{r.itemName}</h4>
                    <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                      Matched
                    </span>
                  </div>
                  
                  {r.descriptionPattern && (
                    <p className="text-xs text-slate-550 leading-relaxed max-w-lg">{r.descriptionPattern}</p>
                  )}

                  <div className="flex items-center gap-2 flex-wrap pt-0.5">
                    <span className="text-[10px] font-bold text-slate-400">Keywords:</span>
                    {r.keywords.map((kw, i) => (
                      <span key={i} className="text-[9px] font-semibold text-slate-600 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="text-right flex items-center gap-4 shrink-0">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-900 font-mono">{r.unitRate.toLocaleString()} SDG</p>
                    <p className="text-[10px] font-bold text-slate-400 capitalize">Per {r.unit}</p>
                  </div>

                  {currentUser.role === 'admin' && (
                    <button
                      onClick={() => onDeleteRate(r.id)}
                      className="p-2 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-200 text-slate-400 hover:text-red-600 cursor-pointer transition-colors"
                      title="Delete Pricing Rule"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

        </div>

      </div>

    </div>
  );
}
