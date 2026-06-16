import React, { useState, useRef } from "react";
import { BOQ, BOQItem, User } from "../types";
import { 
  FileText, Upload, Plus, Trash2, Check, Download, Printer, 
  Sparkles, Save, ArrowLeft, RefreshCw, Layers, Calculator, 
  Lock, CheckCircle2, ChevronDown, ListPlus, FileSpreadsheet,
  AlertCircle
} from "lucide-react";

interface BOQEditorProps {
  boq: BOQ;
  currentUser: User;
  onBack: () => void;
  onSave: (updatedBoq: BOQ) => void;
  onApplyRateApplier: (boqId: string, itemIds?: string[]) => Promise<{ appliedCount: number; boq: BOQ }>;
}

export default function BOQEditor({ 
  boq, 
  currentUser, 
  onBack, 
  onSave, 
  onApplyRateApplier 
}: BOQEditorProps) {
  
  // Local state for modified BOQ
  const [currentBoq, setCurrentBoq] = useState<BOQ>(boq);
  const [activeLot, setActiveLot] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [markupPercent, setMarkupPercent] = useState<number>(0);
  
  // PDF Parsing states
  const [isParsing, setIsParsing] = useState(false);
  const [parseStep, setParseStep] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [customUploadName, setCustomUploadName] = useState("");
  
  // Editing state
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Group items by LOT Name for filter selection
  const uniqueLots = Array.from(new Set(currentBoq.items.map(i => i.lotName))) as string[];

  // Calculate totals
  const totalBasePrice = currentBoq.items.reduce((sum, item) => sum + (item.totalRate || 0), 0);
  const totalMarkupPrice = totalBasePrice * (1 + (markupPercent / 100));

  const totalQuantitySum = currentBoq.items.reduce((sum, item) => sum + (item.quantity || 0), 0);
  const ratedItemsCount = currentBoq.items.filter(item => (item.unitRate || 0) > 0).length;
  const coveragePercent = currentBoq.items.length > 0 
    ? Math.round((ratedItemsCount / currentBoq.items.length) * 100) 
    : 0;

  // Filtered items based on LOT and search
  const filteredItems = currentBoq.items.filter(item => {
    const matchesLot = activeLot === "all" || item.lotName === activeLot;
    const matchesSearch = item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.itemCode.includes(searchTerm) ||
                          (item.subLotName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.unit.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesLot && matchesSearch;
  });

  // Handle local line edit updates
  const handleItemChange = (itemId: string, field: keyof BOQItem, value: any) => {
    const updatedItems = currentBoq.items.map(item => {
      if (item.id === itemId) {
        const updatedItem = { ...item, [field]: value };
        
        // Auto calculate multiplication
        if (field === "quantity" || field === "unitRate") {
          const qty = field === "quantity" ? Number(value) : item.quantity;
          const rate = field === "unitRate" ? Number(value) : item.unitRate;
          updatedItem.totalRate = qty * rate;
        }
        return updatedItem;
      }
      return item;
    });

    setCurrentBoq({
      ...currentBoq,
      items: updatedItems,
      lastModified: new Date().toISOString()
    });
  };

  // Add empty row
  const handleAddRow = () => {
    const lastCode = currentBoq.items.length > 0 ? currentBoq.items[currentBoq.items.length - 1].itemCode : "1.0";
    const nextCodeParts = lastCode.split(".");
    let nextCode = "1.1";
    if (nextCodeParts.length === 2 && !isNaN(Number(nextCodeParts[1]))) {
      nextCode = `${nextCodeParts[0]}.${Number(nextCodeParts[1]) + 1}`;
    }

    const defaultLot = activeLot !== "all" ? activeLot : "LOT 1: METAL AND MANSORY WORKS";
    const newRow: BOQItem = {
      id: "itm-new-" + Date.now(),
      itemCode: nextCode,
      lotName: defaultLot,
      subLotName: "MANUALLY ADDED ITEMS",
      description: "Supply and install new construction component as defined...",
      unit: "PC",
      quantity: 1,
      unitRate: 0,
      totalRate: 0
    };

    setCurrentBoq({
      ...currentBoq,
      items: [...currentBoq.items, newRow],
      lastModified: new Date().toISOString()
    });
  };

  // Delete row
  const handleDeleteRow = (itemId: string) => {
    const updatedItems = currentBoq.items.filter(i => i.id !== itemId);
    setCurrentBoq({
      ...currentBoq,
      items: updatedItems,
      lastModified: new Date().toISOString()
    });
  };

  // Auto trigger save to server DB
  const handleSaveToServer = async () => {
    setIsSaving(true);
    setSuccessMsg("");
    try {
      const res = await fetch(`/api/boqs/${currentBoq.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentBoq)
      });
      if (res.ok) {
        const savedData = await res.json();
        setCurrentBoq(savedData);
        onSave(savedData);
        setSuccessMsg("Estimate successfully saved to server database!");
        setTimeout(() => setSuccessMsg(""), 4000);
      } else {
        alert("Error saving BOQ.");
      }
    } catch (err) {
      console.error(err);
      alert("Network error while saving.");
    } finally {
      setIsSaving(false);
    }
  };

  // Run Rate Applier Action
  const handleTriggerRateApplier = async (itemIds?: string[]) => {
    setIsSaving(true);
    try {
      const res = await onApplyRateApplier(currentBoq.id, itemIds);
      setCurrentBoq(res.boq);
      setSuccessMsg(`Rate Applier complete! Automatically applied and calculated rates for ${res.appliedCount} items.`);
      setTimeout(() => setSuccessMsg(""), 5000);
    } catch (e: any) {
      alert("Rate Applier issue: " + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  // File Upload Handlers (PDF / Images)
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Ask premium info or name prompt
    const defaultName = file.name.split(".")[0].toUpperCase() + " ESTIMATE";
    const inputtedName = prompt("Please enter a custom name for this imported BOQ project:", defaultName);
    const boqName = inputtedName || defaultName;

    setIsParsing(true);
    setUploadProgress(10);
    setParseStep("Extracting binary byte buffers...");

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
      const base64Data = (reader.result as string).split(",")[1];
      const mimeType = file.type;

      setUploadProgress(35);
      setParseStep("Uploading file and activating Gemini AI flash models...");

      try {
        const res = await fetch("/api/boqs/parse-pdf", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            base64Data,
            mimeType,
            boqName,
            createdBy: currentUser.name
          })
        });

        setUploadProgress(75);
        setParseStep("Reconstructing table structure and checking row formulas...");

        if (res.ok) {
          const parsedRes = await res.json();
          setUploadProgress(100);
          setParseStep("Parsing successfully complete!");
          setTimeout(() => {
            setCurrentBoq(parsedRes.boq);
            setIsParsing(false);
            onSave(parsedRes.boq);
          }, 800);
        } else {
          const errRes = await res.json();
          alert("Extraction error: " + errRes.error);
          setIsParsing(false);
        }
      } catch (err: any) {
        console.error(err);
        alert("Upload parsing failed: " + err.message);
        setIsParsing(false);
      }
    };
  };

  // CSV Excel Export logic
  const handleExportCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    
    // Header information
    csvContent += `"${currentBoq.name.replace(/"/g, '""')}"\n`;
    csvContent += `"${(currentBoq.description || "").replace(/"/g, '""')}"\n`;
    csvContent += `Created on,${new Date(currentBoq.createdAt).toLocaleDateString()},Estimated By,${currentBoq.createdBy}\n`;
    csvContent += `Base BHD Total,${totalBasePrice},Bidding BHD Markup,${totalMarkupPrice}\n\n`;
    
    // Grid Header
    csvContent += "Item Code,Lot Name,Sub-Lot Name,Description,Unit,Quantity,Unit Rate (BHD),Total BHD\n";
    
    // Rows
    currentBoq.items.forEach(item => {
      csvContent += `"${item.itemCode}","${item.lotName.replace(/"/g, '""')}","${(item.subLotName || "").replace(/"/g, '""')}","${item.description.replace(/"/g, '""')}","${item.unit}",${item.quantity},${item.unitRate},${item.totalRate}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${currentBoq.name.replace(/\s+/g, "_")}_Export.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Direct print layouts (matches standard PDF print guidelines)
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 font-sans print:bg-white print:text-black">
      
      {/* Top action toolbar (Hidden in standard Print mode) */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-4 print:hidden">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800 transition-all cursor-pointer shadow-xs"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">Estimator Editor</span>
              <span className="text-[10px] uppercase font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">Persistent</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 uppercase tracking-tight">{currentBoq.name}</h2>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-stretch sm:self-auto">
          {currentUser.role !== 'viewer' && (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 border border-slate-200 bg-white hover:border-slate-350 rounded-xl hover:bg-slate-50 text-slate-600 font-semibold text-xs cursor-pointer transition-all shadow-xs"
            >
              <Upload className="w-4 h-4" />
              Upload PDF / Image
            </button>
          )}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".pdf,image/*"
            className="hidden"
          />

          <button
            onClick={handleExportCSV}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 rounded-xl font-semibold text-xs cursor-pointer transition-all border border-slate-200 shadow-xs"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Excel Exporter
          </button>

          <button
            onClick={handlePrint}
            className="flex border border-slate-200 hover:border-slate-350 items-center justify-center gap-1.5 px-4 py-2 bg-white text-slate-650 hover:bg-slate-50 hover:text-slate-900 rounded-xl font-semibold text-xs cursor-pointer transition-all shadow-xs"
          >
            <Printer className="w-4 h-4" />
            PDF Report (Print)
          </button>

          {currentUser.role !== 'viewer' && (
            <button
              onClick={handleSaveToServer}
              disabled={isSaving}
              className="px-4.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-md ml-2 transition-all"
            >
              <Save className="w-4 h-4" />
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          )}
        </div>
      </div>

      {/* Upload Parser Alert / Progress */}
      {isParsing && (
        <div className="bg-amber-50 border border-amber-205 rounded-2xl p-6 space-y-3 print:hidden shadow-xs">
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold text-amber-800 flex items-center gap-1.5 uppercase">
              <RefreshCw className="w-4 h-4 animate-spin text-amber-500" />
              Document Processing Engine Activating
            </span>
            <span className="font-extrabold text-amber-850 font-mono">{uploadProgress}%</span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200">
            <div 
              className="bg-amber-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
          <p className="text-xs text-slate-500">
            Status: <span className="italic font-bold text-slate-700">{parseStep}</span>
          </p>
        </div>
      )}

      {/* Success Banner */}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-204 rounded-xl p-4 flex items-center gap-3 text-xs text-emerald-850 font-bold print:hidden">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 animate-pulse" />
          {successMsg}
        </div>
      )}

      {/* Summary KPI Panel (Perfect for Estimating review) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Base price grand total */}
        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-4 flex flex-col justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Pure Construction Base Cost</span>
            <h3 className="text-2xl font-black text-slate-800">
              {totalBasePrice.toLocaleString()} <span className="text-sm font-bold text-slate-400 font-mono">BHD</span>
            </h3>
            <p className="text-xs text-slate-500">Accumulated line sum of custom inputs</p>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-400">Rate Completeness:</span>
            <span className={`px-2 py-0.5 rounded font-extrabold border ${coveragePercent === 100 ? "bg-emerald-50 text-emerald-700 border-emerald-200": "bg-amber-50 text-amber-700 border-amber-200"}`}>
              {coveragePercent}% ({ratedItemsCount} / {currentBoq.items.length})
            </span>
          </div>
        </div>

        {/* Dynamic Bid pricing with markup calculator slider */}
        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-4 flex flex-col justify-between print:hidden">
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Tender Margin & Markup Calculator</span>
              <span className="text-xs font-bold text-amber-600">+{markupPercent}% Margin</span>
            </div>
            
            <input
              type="range"
              min="0"
              max="50"
              step="1"
              value={markupPercent}
              onChange={(e) => setMarkupPercent(Number(e.target.value))}
              className="w-full h-1.2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
            
            <p className="text-[10px] text-slate-400">Drag to factor corporate-tax and material transport overhead into client bid totals.</p>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-450">Total Bidding price:</span>
            <span className="text-lg font-black text-indigo-700">
              {totalMarkupPrice.toLocaleString(undefined, { maximumFractionDigits: 0 })} <span className="text-xs text-slate-400 font-bold font-mono">BHD</span>
            </span>
          </div>
        </div>

        {/* Rate applier instant trigger */}
        <div className="p-6 bg-white border border-slate-202 text-slate-800 rounded-2xl shadow-xs flex flex-col justify-between md:col-span-1 print:hidden">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1 text-xs font-bold text-amber-600">
              <Sparkles className="w-4 h-4" />
              <span className="uppercase tracking-wider">Intelligent Automated Estimator</span>
            </div>
            <h4 className="text-sm font-bold text-slate-805 uppercase tracking-tight">Instant Pricing Rate Applier</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Processes item descriptions, matches them against historical approved contract rates, and fills estimated BHD blanks immediately.
            </p>
          </div>

          <div className="pt-3">
            {currentUser.role !== 'viewer' ? (
              <button
                onClick={() => handleTriggerRateApplier()}
                className="w-full bg-amber-500 hover:bg-amber-400 hover:translate-y-[-1px] text-black font-extrabold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Run Automatic Rate Applier
              </button>
            ) : (
              <div className="text-center rounded-lg bg-slate-50 border border-slate-150 text-[10px] py-2 text-slate-500 font-semibold px-2">
                <Lock className="w-3.5 h-3.5 mx-auto mb-1 text-slate-400" />
                Rate applier edits reserved for Admin/Estimator roles
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Editor Main Content Area */}
      <div className="bg-white border border-slate-200 rounded-3xl shadow-xs overflow-hidden print:border-none print:shadow-none">
        
        {/* Editor filters/toolbar (Hidden in print) */}
        <div className="p-6 border-b border-slate-150 bg-slate-50/70 flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center print:hidden">
          {/* Lot Tab selection */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
            <button
              onClick={() => setActiveLot("all")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap leading-none transition-all cursor-pointer ${
                activeLot === "all" 
                  ? "bg-amber-500 text-black font-extrabold shadow-sm" 
                  : "bg-transparent border border-slate-200 text-slate-500 hover:text-slate-800 hover:border-slate-350"
              }`}
            >
              All Lots
            </button>
            
            {uniqueLots.map((lot, idx) => (
              <button
                key={idx}
                onClick={() => setActiveLot(lot)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap leading-none transition-all cursor-pointer ${
                  activeLot === lot 
                    ? "bg-amber-500 text-black font-extrabold shadow-sm" 
                    : "bg-transparent border border-slate-200 text-slate-500 hover:text-slate-800 hover:border-slate-350"
                }`}
              >
                {lot.length > 30 ? `${lot.substring(0, 30)}...` : lot}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {/* Plain search inside editor */}
            <input
              type="text"
              placeholder="Filter items description/units..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-4 py-1.5 border border-slate-200 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-550 rounded-xl text-xs text-slate-805 font-medium w-full sm:w-48 transition-all bg-white placeholder-slate-400"
            />

            {currentUser.role !== 'viewer' && (
              <button
                onClick={handleAddRow}
                className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" /> Add Item
              </button>
            )}
          </div>
        </div>

        {/* Current LOT title placeholder during print */}
        <div className="hidden print:block p-6 text-center space-y-2 border-b border-slate-250">
          <h1 className="text-2xl font-black">{currentBoq.name}</h1>
          <p className="text-xs text-slate-500">{currentBoq.description}</p>
          <div className="flex justify-between items-center text-[10px] text-slate-450 font-medium pt-3 max-w-xl mx-auto">
            <span>Estimated on: {new Date().toLocaleDateString()}</span>
            <span>By Enterprise Quantity Surveyor: {currentBoq.createdBy}</span>
          </div>
        </div>

        {/* Matrix Grid of Items */}
        <div className="overflow-x-auto font-sans">
          <table className="w-full text-left border-collapse text-xs print:text-[10px]">
            
            {/* Table Header */}
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-150 font-bold uppercase tracking-wider">
                <th className="py-3 px-4 w-12 text-center text-slate-400">Item</th>
                <th className="py-3 px-6">Description of Works</th>
                <th className="py-3 px-3 w-16 text-center">Unit</th>
                <th className="py-3 px-4 w-20 text-right">Qty</th>
                <th className="py-3 px-5 w-32 text-right">Unit Rate (BHD)</th>
                <th className="py-3 px-5 w-36 text-right font-black text-slate-600">Total BHD</th>
                <th className="py-3 px-3 w-14 text-center print:hidden">Edit</th>
              </tr>
            </thead>

            {/* Table Body */}
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 font-medium bg-white">
                    No items found matching the selected lot or search criteria.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, index) => {
                  const isEditing = editingItemId === item.id;
                  
                  return (
                    <tr 
                      key={item.id}
                      className={`border-b border-slate-100 hover:bg-slate-50/70 bg-white transition-colors ${
                        (item.unitRate || 0) === 0 ? "bg-amber-500/5 hover:bg-amber-500/10" : ""
                      }`}
                    >
                      {/* Item Code */}
                      <td className="py-4 px-4 text-center font-bold text-slate-450 select-none">
                        {item.itemCode}
                      </td>

                      {/* Item Description block */}
                      <td className="py-4 px-6 space-y-1">
                        {isEditing ? (
                          <textarea
                            className="w-full p-2 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-amber-500 bg-white font-medium text-slate-800 text-xs shadow-inner"
                            value={item.description}
                            rows={3}
                            onChange={(e) => handleItemChange(item.id, "description", e.target.value)}
                          />
                        ) : (
                          <div className="space-y-1">
                            {/* lot details */}
                            {activeLot === "all" && (
                              <span className="inline-block text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 border border-slate-200 mb-1">
                                {item.lotName}
                              </span>
                            )}
                            <p className="font-semibold text-slate-800 leading-relaxed text-sm">{item.description}</p>
                            {item.subLotName && (
                              <p className="text-[10px] text-amber-705 font-mono tracking-wider uppercase mt-1">{item.subLotName}</p>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Unit */}
                      <td className="py-4 px-3 text-center">
                        {isEditing ? (
                          <input
                            type="text"
                            required
                            className="w-12 p-1 text-center border border-slate-200 bg-white rounded text-slate-805 text-xs font-bold"
                            value={item.unit}
                            onChange={(e) => handleItemChange(item.id, "unit", e.target.value)}
                          />
                        ) : (
                          <span className="font-bold text-slate-600 bg-slate-50 border border-slate-150 px-2 py-0.5 rounded font-mono">
                            {item.unit}
                          </span>
                        )}
                      </td>

                      {/* Quantity */}
                      <td className="py-4 px-4 text-right">
                        {isEditing ? (
                          <input
                            type="number"
                            required
                            min="0"
                            className="w-16 p-1 text-right border border-slate-200 bg-white rounded text-slate-805 text-xs font-bold"
                            value={item.quantity}
                            onChange={(e) => handleItemChange(item.id, "quantity", Number(e.target.value))}
                          />
                        ) : (
                          <span className="font-semibold text-slate-600">
                            {item.quantity}
                          </span>
                        )}
                      </td>

                      {/* Unit Rate editable directly or matched */}
                      <td className="py-4 px-5 text-right font-medium">
                        {isEditing ? (
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-1.5 flex items-center text-[10px] text-slate-400 font-bold">BHD</span>
                            <input
                              type="number"
                              required
                              min="0"
                              className="w-24 pl-8 p-1 text-right border border-slate-205 bg-white rounded text-slate-900 text-xs font-bold focus:ring-1 focus:ring-amber-500"
                              value={item.unitRate}
                              onChange={(e) => handleItemChange(item.id, "unitRate", Number(e.target.value))}
                            />
                          </div>
                        ) : (
                          <div className="space-y-0.5">
                            <span className="font-bold text-slate-800 font-mono">
                              {(item.unitRate || 0).toLocaleString()}
                            </span>
                            {(item.unitRate || 0) === 0 && (
                              <span className="block text-[9px] text-amber-800 bg-amber-50 px-1 py-0.5 rounded-sm font-bold border border-amber-200 animate-pulse print:hidden">Rate Missing</span>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Total Rate amount */}
                      <td className="py-4 px-5 text-right font-black text-slate-900 font-mono select-none text-sm">
                        {(item.totalRate || 0).toLocaleString()}
                      </td>

                      {/* Edit actions (Hidden in PDF print) */}
                      <td className="py-4 px-3 text-center print:hidden">
                        {currentUser.role !== 'viewer' ? (
                          <div className="flex items-center justify-center gap-1.5">
                            {isEditing ? (
                              <button
                                onClick={() => setEditingItemId(null)}
                                className="p-1 rounded-md bg-amber-500 text-black cursor-pointer hover:bg-amber-400 hover:scale-105 transition-transform"
                                title="Done"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <button
                                onClick={() => setEditingItemId(item.id)}
                                className="text-amber-600 hover:text-amber-500 font-bold hover:underline cursor-pointer"
                              >
                                Edit
                              </button>
                            )}

                            {currentUser.role === 'admin' && (
                              <button
                                onClick={() => handleDeleteRow(item.id)}
                                className="p-1.5 rounded-md hover:bg-red-50 text-red-500 hover:text-red-700 cursor-pointer"
                                title="Delete row"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-red-500" />
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}

              {/* Total calculations block */}
              <tr className="bg-slate-50 font-bold border-t border-slate-150 select-none">
                <td colSpan={3} className="py-4 px-4 text-left font-black text-slate-500 text-xs text-slate-500">
                  CUMULATIVE SUB-TOTAL
                </td>
                <td className="py-4 px-4 text-right font-black text-slate-600 font-mono">
                  {totalQuantitySum}
                </td>
                <td className="py-4 px-5 text-right">
                  -
                </td>
                <td className="py-4 px-5 text-right font-black text-slate-900 text-sm font-mono">
                  {totalBasePrice.toLocaleString()} BHD
                </td>
                <td className="py-3 px-3 print:hidden bg-white"></td>
              </tr>

              {/* Markup Margin block */}
              {markupPercent > 0 && (
                <tr className="bg-amber-500/5 font-bold border-t border-slate-100 select-none">
                  <td colSpan={5} className="py-3 px-4 text-left text-amber-800 font-black text-xs uppercase tracking-wider">
                    BIDDING ESTIMATED MARGIN MARKUP (+{markupPercent}%)
                  </td>
                  <td className="py-3 px-5 text-right text-amber-900 font-black font-mono">
                    {Math.round(totalBasePrice * (markupPercent / 100)).toLocaleString()} BHD
                  </td>
                  <td className="py-3 px-3 print:hidden"></td>
                </tr>
              )}

              {/* Final Grand Total Bid */}
              <tr className="bg-slate-900 text-white font-bold select-none border-t border-slate-200 print:bg-slate-100 print:text-black">
                <td colSpan={5} className="py-5 px-4 text-left text-xs font-bold tracking-wider text-slate-300 uppercase">
                  CLIENT NET PROPOSAL OFFER PRICE (GRAND TOTAL)
                </td>
                <td className="py-5 px-5 text-right text-base font-black text-amber-400 font-mono print:text-slate-950">
                  {totalMarkupPrice.toLocaleString(undefined, { maximumFractionDigits: 0 })} BHD
                </td>
                <td className="py-5 px-3 print:hidden"></td>
              </tr>
            </tbody>

          </table>
        </div>

      </div>

      {/* Signature & Stamp summary block */}
      <div className="bg-white border border-slate-200 rounded-3xl p-8 space-y-6 shadow-xs print:shadow-none print:border-none">
        <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider pb-2 border-b border-slate-100">
          Executive Endorsement & Stamp Signatures
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs font-semibold text-slate-550">
          <div className="space-y-4">
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400">ESTIMATING EXECUTIVE BY (CONTRACTOR):</p>
              <p className="font-bold text-slate-800 mt-1 text-sm">{currentBoq.createdBy}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400">ORGANIZATION REPRESENTED:</p>
              <p className="font-bold text-slate-800 mt-1 text-sm">Intelligent Construction Services Ltd.</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400">CERTIFIED SUBMISSION DATE:</p>
              <p className="font-bold text-slate-800 mt-1 text-sm font-mono">{new Date().toLocaleDateString()}</p>
            </div>
            <div className="pt-2">
              <p className="text-[10px] uppercase font-bold text-slate-400 mb-3">CONTRACT STAMP & AUTHORIZED SIGNATURE:</p>
              <div className="h-16 w-48 border-2 border-dashed border-slate-200 rounded-xl flex items-center justify-center text-[10px] text-slate-400 select-none bg-slate-50 hover:border-slate-350 hover:bg-slate-100 transition-all">
                Seal / Signature Frame
              </div>
            </div>
          </div>
        </div>
      </div>
      
    </div>
  );
}
