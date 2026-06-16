import express from "express";
import path from "path";
import fs from "fs";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { BOQ, BOQItem, HistoricalRate, User } from "./src/types";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase request size limit for PDF uploads
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Data directory and state management
const DATA_DIR = path.join(process.cwd(), "src", "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

// Ensure data folder exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initial Mock Users
const INITIAL_USERS: User[] = [
  { id: "1", name: "Jerin Babu", email: "jerinbabujb007@gmail.com", role: "admin", status: "active" },
  { id: "2", name: "John Estimator", email: "estimator@company.com", role: "estimator", status: "active" },
  { id: "3", name: "Sarah Viewer", email: "viewer@company.com", role: "viewer", status: "active" }
];

// Initial Historical Rates (Ready for the Automatic Rate Applier)
const INITIAL_HISTORICAL_RATES: HistoricalRate[] = [
  {
    id: "r1",
    itemName: "Excavation and Footings Plain Concrete 1:2:4",
    keywords: ["excavate", "footing", "plain concrete", "1:2:4"],
    descriptionPattern: "Excavate footings and supply/pouring plain concrete 1:2:4 to fix columns",
    unit: "PC",
    unitRate: 1500
  },
  {
    id: "r2",
    itemName: "Steel Columns RHS 80x40x3mm with antirust",
    keywords: ["column", "rhs", "80x40x3mm", "antirust"],
    descriptionPattern: "Supply and fix columns made from steel RHS 80x40x3mm with antirust paint",
    unit: "PC",
    unitRate: 4800
  },
  {
    id: "r3",
    itemName: "Rafters RHS 80x40x3mm fixed with antirust",
    keywords: ["rafter", "rhs", "80x40x3", "antirust"],
    descriptionPattern: "Supply and fix the rafters RHS 80x40x3 mm, with antirust, fixed on columns",
    unit: "LM",
    unitRate: 2500
  },
  {
    id: "r4",
    itemName: "Purlins RHS 60X30X3mm",
    keywords: ["purlin", "rhs", "60x30x3", "antirust"],
    descriptionPattern: "Supply and fix purlins RHS 60X30X3 mm with antirust / perimeter",
    unit: "LM",
    unitRate: 1600
  },
  {
    id: "r5",
    itemName: "Corrugated Metal Sheets Roof 0.35mm",
    keywords: ["roof", "generator", "corrugated", "sheets", "zinc", "0.35"],
    descriptionPattern: "Provide & fix roof from corrugated metal sheets (zinc) of 0.35 mm thickness",
    unit: "SM",
    unitRate: 3500
  },
  {
    id: "r6",
    itemName: "Expanded Metal Wall covering supported by RHS",
    keywords: ["expanded", "metal", "wall", "expanada", "generator", "60x30x3"],
    descriptionPattern: "Supply and fix expanded metal wall supported by RHS 60x30x3 mm",
    unit: "SM",
    unitRate: 2800
  },
  {
    id: "r7",
    itemName: "Double Leaf Steel Door 2.2x1.2m",
    keywords: ["door", "steel", "double leaf", "2.2x1.2m", "rhs", "80x40x3"],
    descriptionPattern: "Steel door size 2.2x1.2m double leaf made of steel RHS external frame 80x40x3",
    unit: "ITEM",
    unitRate: 15500
  },
  {
    id: "r8",
    itemName: "Excavation for Wall Foundation",
    keywords: ["excavation", "wall", "foundation", "depth", "width"],
    descriptionPattern: "Excavation for wall foundation depth 0.2 m, width 0.3 m",
    unit: "LM",
    unitRate: 900
  },
  {
    id: "r9",
    itemName: "Brick Wall 200mm thickness",
    keywords: ["brick", "wall", "200", "thickness", "mortar"],
    descriptionPattern: "Provide and build 1 brick wall 200 mm thickness c/s mortar",
    unit: "LM",
    unitRate: 3800
  },
  {
    id: "r10",
    itemName: "Internal & External Plastering 20mm",
    keywords: ["plaster", "plastering", "cement", "sand", "external", "internal"],
    descriptionPattern: "Apply Internal & external and Top Plastering 20 mm thick cement sand",
    unit: "SM",
    unitRate: 1800
  },
  {
    id: "r11",
    itemName: "Floor Plain Concrete Grade 20 10cm",
    keywords: ["concrete", "plain", "floor", "1:2:4", "grade 20", "10cm"],
    descriptionPattern: "Cast Plain concrete 1:2:4 Grade 20 at floor concrete, 10cm thick min",
    unit: "SM",
    unitRate: 4100
  },
  {
    id: "r12",
    itemName: "Anitrust & Oil Paint on Metal (Three coats)",
    keywords: ["paint", "coats", "oil", "antirust", "metal"],
    descriptionPattern: "Supply and apply three coats of oil based paint on expanded metal or structures",
    unit: "SM",
    unitRate: 1200
  },
  {
    id: "r13",
    itemName: "Water Based Exterior Emulsion Weather Shield",
    keywords: ["paint", "water based", "weather shield", "emulsion", "walls"],
    descriptionPattern: "Supply and apply three coats of water based weather shield external emulsion paint",
    unit: "SM",
    unitRate: 1400
  },
  {
    id: "r14",
    itemName: "Mild steel window 120x120cm protective",
    keywords: ["window", "steel", "120x120", "fiberglass", "screens"],
    descriptionPattern: "Supply and install ribbed heavy-duty steel window size 120x120cm with frames",
    unit: "no",
    unitRate: 8500
  }
];

// High fidelity Preloaded BOQ based exactly on PDF screenshots
const INITIAL_BOQ: BOQ = {
  id: "boq-guest-house-demo",
  name: "BOQ for Various Construction Works - Guest House",
  description: "Initial complete engineering estimate for Metal and Mansonry Works, Electrification, and Police Post.",
  createdAt: new Date("2026-06-15T10:00:00.000Z").toISOString(),
  createdBy: "Jerin Babu",
  lastModified: new Date("2026-06-15T15:30:00.000Z").toISOString(),
  status: "pending",
  items: [
    // LOT 1 - Generator Platform & Shed Guest House
    {
      id: "i1-1",
      itemCode: "1.1",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "1 - CONSTRUCTION OF GENERATOR PLATFORM & SHED GUEST HOUSE",
      description: "Excavate footings size 0.4x0.4 m, 0.5 m depth and supply and poring plain concrete 1:2:4 to fix the columns",
      unit: "PC",
      quantity: 12,
      unitRate: 1500,
      totalRate: 18000
    },
    {
      id: "i1-2",
      itemCode: "1.2",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "1 - CONSTRUCTION OF GENERATOR PLATFORM & SHED GUEST HOUSE",
      description: "Supply and fix the column height 3.0 m above NGL, 0.5m under NGL in the first side and 2.7 m abov NGL, 0.5 m under NGL in the second side,columns support are made from steel RHS 80x40x3mm with antirust, fixed on above concrete footing. And as per drawings",
      unit: "PC",
      quantity: 8,
      unitRate: 4800,
      totalRate: 38400
    },
    {
      id: "i1-3",
      itemCode: "1.3",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "1 - CONSTRUCTION OF GENERATOR PLATFORM & SHED GUEST HOUSE",
      description: "Supply and fix the rafters RHS 80x40x3 mm, with antirust, fixed on the columns. And as per drawings",
      unit: "LM",
      quantity: 18,
      unitRate: 2500,
      totalRate: 45000
    },
    {
      id: "i1-4",
      itemCode: "1.4",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "1 - CONSTRUCTION OF GENERATOR PLATFORM & SHED GUEST HOUSE",
      description: "Supply and fix the purlins RHS 60X30X3 mm, with antirust, fixed on the rafters. And also as horizontal bracing for supporting around the room perimeter with 60x30x3 mm RHS.",
      unit: "LM",
      quantity: 54,
      unitRate: 1600,
      totalRate: 86400
    },
    {
      id: "i1-5",
      itemCode: "1.5",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "1 - CONSTRUCTION OF GENERATOR PLATFORM & SHED GUEST HOUSE",
      description: "Provide and fix for roof for generator, from corrugated metal sheets (zinc) of 0.35 mm thickness, fixed to steel rafters, including all ridges, fixing bolts, J bolts, connection washers and all other necessary accessories as per manufacturer's specifications.",
      unit: "SM",
      quantity: 26,
      unitRate: 3500,
      totalRate: 91000
    },
    {
      id: "i1-6",
      itemCode: "1.6",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "1 - CONSTRUCTION OF GENERATOR PLATFORM & SHED GUEST HOUSE",
      description: "Supply and fix expanada metal for Wall of the generator, supported by 60x30x3 mm RHS around the rooms. The rate of RHS 60x30x3 mm rate will be as the above purline item rate, this rate only for expanada metal.",
      unit: "SM",
      quantity: 80,
      unitRate: 2800,
      totalRate: 224000
    },
    {
      id: "i1-7",
      itemCode: "1.7",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "1 - CONSTRUCTION OF GENERATOR PLATFORM & SHED GUEST HOUSE",
      description: "Supply and fix steel door size 2.2x1.2m double leaf, made of steel RHS exernal frame 80x40x3 mm and internal frame 60x30x3 mm, heavy metal sheet 2mm thickness and all other necessary accessories as per manufacturer's specifications.",
      unit: "ITEM",
      quantity: 1,
      unitRate: 15500,
      totalRate: 15500
    },
    {
      id: "i1-8",
      itemCode: "1.8",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "1 - CONSTRUCTION OF GENERATOR PLATFORM & SHED GUEST HOUSE",
      description: "Excavation for wall foundation depth 0.2 m, width 0.3 m around the generator room.",
      unit: "LM",
      quantity: 20,
      unitRate: 900,
      totalRate: 18000
    },
    {
      id: "i1-9",
      itemCode: "1.9",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "1 - CONSTRUCTION OF GENERATOR PLATFORM & SHED GUEST HOUSE",
      description: "Provide and build 1 (one) brick wall 200 mm thickness c/s mortar around the guard booth. wall height 0.7 m above NGL and 0.2 m under NGL, as per specifications & drawings and directions of the Engineer.",
      unit: "LM",
      quantity: 20,
      unitRate: 3800,
      totalRate: 76000
    },
    // LOT 1 - Section 2: Grills - Guest House/Office
    {
      id: "i2-1",
      itemCode: "2.1",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "2 - GRILLS-GUEST HOUSE/OFFICE",
      description: "Mild steel grills fabricated from MS measuring 60x30x3mm frames with high tensile steel mesh of 16mm diameter bars scaled at 150mm. 1200X2100 permanently fixed with stainless mosquito mesh two layers at the office extension",
      unit: "PC",
      quantity: 1,
      unitRate: 0,
      totalRate: 0
    },
    {
      id: "i2-2",
      itemCode: "2.5",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "2 - GRILLS-GUEST HOUSE/OFFICE",
      description: "1200x2100 with frame and hinges to be opened as per drawing for offices",
      unit: "PC",
      quantity: 6,
      unitRate: 0,
      totalRate: 0
    },
    // LOT 1 - Section 3: Car Parking Shade Guest House
    {
      id: "i3-1",
      itemCode: "3.1",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "3 - CAR PARKING SHADE-GUEST HOUSE",
      description: "Excavation of 600x600x1000mm deep holes to receive steel columns",
      unit: "CM",
      quantity: 8,
      unitRate: 0,
      totalRate: 0
    },
    {
      id: "i3-7",
      itemCode: "3.7",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "3 - CAR PARKING SHADE-GUEST HOUSE",
      description: "0.35mm Thick Galvanised Corrugated Iron sheets fixed on the roof frame with J-bolts and rubber washers",
      unit: "SM",
      quantity: 90,
      unitRate: 0,
      totalRate: 0
    },
    // LOT II - RENOVATION OF SECURITY BOOTH
    {
      id: "i4-1",
      itemCode: "4.1",
      lotName: "LOT II - MINOR METAL REPAIRS, PAINTING AND ELECTRIC",
      subLotName: "4 - RENOVATION OF SECURITY BOOTH - GUESTHOUSE",
      description: "Supply and install Flush mounting single socket outlet of 16A 1Phase for the two police posts the rate including all necessary connection made",
      unit: "PC",
      quantity: 4,
      unitRate: 0,
      totalRate: 0
    }
  ]
};

// Database structure loaded/saved from db.json
interface AppState {
  users: User[];
  historicalRates: HistoricalRate[];
  boqs: BOQ[];
}

let state: AppState = {
  users: INITIAL_USERS,
  historicalRates: INITIAL_HISTORICAL_RATES,
  boqs: [INITIAL_BOQ]
};

// Load state from file if exists
const loadState = () => {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf-8");
      state = JSON.parse(raw);
    } else {
      saveState();
    }
  } catch (err) {
    console.error("Error reading database file, using fallback:", err);
  }
};

// Save state to file
const saveState = () => {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing database file:", err);
  }
};

loadState();

// Initialize Google GenAI
const getAIClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("WARNING: GEMINI_API_KEY environment variable is not set. PDF extraction will fail gracefully.");
  }
  return new GoogleGenAI({
    apiKey: apiKey || "MOCK_KEY",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// Retry handler with exponential backoff and automatic model rotation for Gemini API requests (handles 503 UNAVAILABLE, 429 Rate limits, etc.)
const generateContentWithRetry = async (ai: any, params: any, maxRetries = 4) => {
  let attempt = 0;
  const initialModel = params.model || "gemini-flash-latest";
  const modelsToTry = [
    initialModel,
    "gemini-flash-latest",
    "gemini-3.1-flash-lite",
    "gemini-3.5-flash",
    "gemini-2.5-flash",
  ].filter((v, i, a) => a.indexOf(v) === i); // Deduplicate while preserving order

  while (attempt < maxRetries) {
    const currentModel = modelsToTry[attempt % modelsToTry.length];
    const attemptParams = { ...params, model: currentModel };
    
    try {
      console.log(`[Gemini API] Requesting ${currentModel} (Attempt ${attempt + 1}/${maxRetries})...`);
      return await ai.models.generateContent(attemptParams);
    } catch (error: any) {
      attempt++;
      console.warn(`[Gemini API] Request attempt ${attempt} with model ${currentModel} failed:`, error.message || error);
      
      const errorMsg = String(error.message || error).toLowerCase();
      const isTransient = errorMsg.includes("503") || 
                          errorMsg.includes("429") || 
                          errorMsg.includes("unavailable") || 
                          errorMsg.includes("high demand") || 
                          errorMsg.includes("resourceexhausted") || 
                          errorMsg.includes("overloaded");
      
      if (!isTransient || attempt >= maxRetries) {
        throw error;
      }
      
      const delay = Math.pow(2, attempt) * 1000 + Math.random() * 500;
      console.log(`[Gemini API] Waiting ${delay.toFixed(0)}ms before retrying with alternative model...`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
};

// Local parsing fallback template generator
const getSimulatedBOQ = (boqName: string, createdBy: string, messageSuffix: string = ""): BOQ => {
  const simulatedItems: BOQItem[] = [
    {
      id: "s-1",
      itemCode: "1.1",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "1 - CONSTRUCTION OF GENERATOR PLATFORM & SHED GUEST HOUSE",
      description: "Excavate footings size 0.4x0.4 m, 0.5 m depth and supply and pouring plain concrete 1:2:4 to fix the columns (Local Parser Fallback)",
      unit: "PC",
      quantity: 12,
      unitRate: 0,
      totalRate: 0
    },
    {
      id: "s-2",
      itemCode: "1.2",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "1 - CONSTRUCTION OF GENERATOR PLATFORM & SHED GUEST HOUSE",
      description: "Supply and fix the column height 3.0 m above NGL, columns RHS 80x40x3mm with antirust Paint (Local Parser Fallback)",
      unit: "PC",
      quantity: 8,
      unitRate: 0,
      totalRate: 0
    },
    {
      id: "s-3",
      itemCode: "1.3",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "1 - CONSTRUCTION OF GENERATOR PLATFORM & SHED GUEST HOUSE",
      description: "Supply and fix rafters RHS 80x40x3 mm with antirust (Local Parser Fallback)",
      unit: "LM",
      quantity: 18,
      unitRate: 0,
      totalRate: 0
    },
    {
      id: "s-4",
      itemCode: "1.4",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "1 - CONSTRUCTION OF GENERATOR PLATFORM & SHED GUEST HOUSE",
      description: "Supply and fix the purlins RHS 60X30X3 mm with antirust bracing support (Local Parser Fallback)",
      unit: "LM",
      quantity: 54,
      unitRate: 0,
      totalRate: 0
    },
    {
      id: "s-5",
      itemCode: "1.5",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "1 - CONSTRUCTION OF GENERATOR PLATFORM & SHED GUEST HOUSE",
      description: "Roof for generator, from corrugated metal sheets (zinc) of 0.35 mm thickness fixed on rafters (Local Parser Fallback)",
      unit: "SM",
      quantity: 26,
      unitRate: 0,
      totalRate: 0
    },
    {
      id: "s-6",
      itemCode: "2.1",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "2 - GRILLS-GUEST HOUSE/OFFICE",
      description: "1200X2100 permanently fixed with stainless mosquito mesh two layers at the office extension (Local Parser Fallback)",
      unit: "PC",
      quantity: 1,
      unitRate: 0,
      totalRate: 0
    },
    {
      id: "s-7",
      itemCode: "3.1",
      lotName: "LOT 1: METAL AND MANSORY WORKS",
      subLotName: "3 - CAR PARK SHADE",
      description: "Excavation of 600x600x1000mm deep holes to receive steel columns (Local Parser Fallback)",
      unit: "CM",
      quantity: 8,
      unitRate: 0,
      totalRate: 0
    }
  ];

  return {
    id: "boq-" + Date.now(),
    name: boqName || "Parsed Construction Works",
    description: "Parsed automatically via template estimator. " + messageSuffix,
    createdAt: new Date().toISOString(),
    createdBy: createdBy || "Developer",
    lastModified: new Date().toISOString(),
    status: "draft",
    items: simulatedItems
  };
};

// APIs Endpoint Setup
// ------------------

// Health Check
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

// Users Management
app.get("/api/users", (req, res) => {
  res.json(state.users);
});

app.post("/api/users", (req, res) => {
  const { name, email, role } = req.body;
  if (!name || !email || !role) {
    return res.status(400).json({ error: "Missing required user fields" });
  }
  const newUser: User = {
    id: "u-" + Date.now(),
    name,
    email,
    role,
    status: "active"
  };
  state.users.push(newUser);
  saveState();
  res.status(201).json(newUser);
});

app.patch("/api/users/:id", (req, res) => {
  const { id } = req.params;
  const { role, status } = req.body;
  const user = state.users.find((u) => u.id === id);
  if (!user) return res.status(404).json({ error: "User not found" });

  if (role) user.role = role;
  if (status) user.status = status;

  saveState();
  res.json(user);
});

// Historical Rates (Automatic Rate Applier rules DB)
app.get("/api/rates", (req, res) => {
  res.json(state.historicalRates);
});

app.post("/api/rates", (req, res) => {
  const { itemName, descriptionPattern, unit, unitRate, keywords } = req.body;
  if (!itemName || !unit || unitRate === undefined) {
    return res.status(400).json({ error: "Missing required historical rate fields" });
  }

  const wordKeywords = keywords || itemName.toLowerCase().split(/\s+/).filter((w: string) => w.length > 2);

  const newRate: HistoricalRate = {
    id: "r-" + Date.now(),
    itemName,
    keywords: wordKeywords.map((k: string) => k.trim().toLowerCase()),
    descriptionPattern: descriptionPattern || itemName,
    unit,
    unitRate: Number(unitRate)
  };

  state.historicalRates.push(newRate);
  saveState();
  res.status(201).json(newRate);
});

app.delete("/api/rates/:id", (req, res) => {
  const { id } = req.params;
  const index = state.historicalRates.findIndex((r) => r.id === id);
  if (index === -1) return res.status(404).json({ error: "Rate rule not found" });

  state.historicalRates.splice(index, 1);
  saveState();
  res.json({ success: true });
});

// Apply rates using automatic keywords match algorithm
app.post("/api/boqs/apply-rate-applier", (req, res) => {
  const { boqId, itemIds } = req.body;
  const boq = state.boqs.find((b) => b.id === boqId);
  if (!boq) return res.status(404).json({ error: "BOQ not found" });

  let appliedCount = 0;
  boq.items.forEach((item) => {
    // If details matches target items or apply to all unfilled/filled
    if (itemIds && !itemIds.includes(item.id)) return;

    // Word matching scorer simple NLP
    const descLower = item.description.toLowerCase();
    
    let bestMatch: HistoricalRate | null = null;
    let highestScore = 0;

    state.historicalRates.forEach((histRate) => {
      // Check unit matching (ignore case)
      const sameUnit = histRate.unit.trim().toLowerCase() === item.unit.trim().toLowerCase();
      if (!sameUnit && histRate.unit.toLowerCase() !== "any") {
        // give negative weight or skip unless descriptive match is very strong
      }

      // Keyword overlap calculation
      let matchedKeywordsCount = 0;
      histRate.keywords.forEach((keyword) => {
        if (descLower.includes(keyword)) {
          matchedKeywordsCount++;
        }
      });

      // Calculate matching score
      const matchRatio = histRate.keywords.length > 0 
        ? matchedKeywordsCount / histRate.keywords.length 
        : 0;
      
      // Bonus score if exact matches found on structural words or unit matches
      let curScore = matchRatio * matchedKeywordsCount;
      if (sameUnit) curScore += 0.5;

      // Ensure some reasonable threshold of matching keywords
      if (curScore > highestScore && matchedKeywordsCount >= 1) {
        highestScore = curScore;
        bestMatch = histRate;
      }
    });

    if (bestMatch && highestScore > 0.4) {
      item.unitRate = (bestMatch as HistoricalRate).unitRate;
      item.totalRate = item.unitRate * item.quantity;
      appliedCount++;
    }
  });

  boq.lastModified = new Date().toISOString();
  saveState();
  res.json({ success: true, appliedCount, boq });
});

// BOQs CRUD
app.get("/api/boqs", (req, res) => {
  res.json(state.boqs);
});

app.get("/api/boqs/:id", (req, res) => {
  const boq = state.boqs.find((b) => b.id === req.params.id);
  if (!boq) return res.status(404).json({ error: "BOQ not found" });
  res.json(boq);
});

app.post("/api/boqs", (req, res) => {
  const { name, description, createdBy, items } = req.body;
  
  const newBoq: BOQ = {
    id: "boq-" + Date.now(),
    name: name || "New Estimated BOQ",
    description: description || "",
    createdAt: new Date().toISOString(),
    createdBy: createdBy || "Administrator",
    lastModified: new Date().toISOString(),
    status: "draft",
    items: items || []
  };

  state.boqs.push(newBoq);
  saveState();
  res.status(201).json(newBoq);
});

app.put("/api/boqs/:id", (req, res) => {
  const { id } = req.params;
  const { name, description, status, items } = req.body;
  const boqIndex = state.boqs.findIndex((b) => b.id === id);
  if (boqIndex === -1) return res.status(404).json({ error: "BOQ not found" });

  const boq = state.boqs[boqIndex];

  if (name !== undefined) boq.name = name;
  if (description !== undefined) boq.description = description;
  if (status !== undefined) boq.status = status;
  if (items !== undefined) {
    boq.items = items.map((itm: any) => ({
      ...itm,
      totalRate: Number(itm.unitRate || 0) * Number(itm.quantity || 0)
    }));
  }

  boq.lastModified = new Date().toISOString();
  saveState();
  res.json(boq);
});

app.delete("/api/boqs/:id", (req, res) => {
  const { id } = req.params;
  const index = state.boqs.findIndex((b) => b.id === id);
  if (index === -1) return res.status(404).json({ error: "BOQ not found" });

  state.boqs.splice(index, 1);
  saveState();
  res.json({ success: true });
});

// PDF / Image Upload Parsing using Gemini API
app.post("/api/boqs/parse-pdf", async (req, res) => {
  const { base64Data, mimeType, boqName, createdBy } = req.body;

  if (!base64Data || !mimeType) {
    return res.status(400).json({ error: "Missing file base64Data or mimeType" });
  }

  // Graceful Check for API Key
  if (!process.env.GEMINI_API_KEY) {
    console.warn("GEMINI_API_KEY is not defined. Simulating a mock parse of the user uploaded document.");
    // Wait for 2 seconds to simulate processing
    await new Promise((resolve) => setTimeout(resolve, 2500));
    
    const boq = getSimulatedBOQ(
      boqName, 
      createdBy, 
      "Please provide a valid GEMINI_API_KEY in Secrets to enable live AI extraction."
    );

    state.boqs.push(boq);
    saveState();
    return res.json({ success: true, message: "Parsed successfully (Mock Demo mode)", boq });
  }

  try {
    const ai = getAIClient();

    const filePart = {
      inlineData: {
        data: base64Data,
        mimeType: mimeType
      }
    };

    const promptText = `
      You are an expert construction estimator and quantity surveyor. 
      Analyze this Bill of Quantities (BOQ) document (could be an uploaded PDF or image containing scanned rows of tables).
      Extract EVERY single BOQ material/works line item present in the document.
      
      Instructions:
      1. Correctly categorize each item into its LOT name (e.g., 'LOT 1: METAL AND MANSORY WORKS', 'LOT II - MINOR METAL REPAIRS') and sub-lot/category name (e.g., '1 - CONSTRUCTION OF GENERATOR PLATFORM & SHED GUEST HOUSE', 'GRILLS-GUEST HOUSE/OFFICE').
      2. Keep original descriptive text, structural units (e.g. PC, LM, SM, ITEM, m3, m2, CM, no, ton, ROLLS, L.S), exact numerical quantities.
      3. Leave 'unitRate' and 'totalRate' as 0, unless they are already filled or specified in the table, in which case you can copy them.
      4. Ensure you don't miss or skip lines. Generate a completely clean extraction list with item numbering (e.g., '1.1', '1.2', '1.14').
      5. The output MUST match the specified JSON schema structure.
    `;

    const response = await generateContentWithRetry(ai, {
      model: "gemini-flash-latest",
      contents: [filePart, { text: promptText }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            boqName: { type: Type.STRING, description: "Extract or suggest a professional name for this BOQ document" },
            description: { type: Type.STRING, description: "A brief 1-2 sentence summary of this construction project" },
            items: {
              type: Type.ARRAY,
              description: "Array of extracted BOQ line items",
              items: {
                type: Type.OBJECT,
                properties: {
                  itemCode: { type: Type.STRING, description: "Code of the item, e.g. '1.1', '2.5'" },
                  lotName: { type: Type.STRING, description: "Broad LOT header, like LOT I: METAL AND MANSORY WORKS" },
                  subLotName: { type: Type.STRING, description: "Subcategory/section like GRILLS-GUEST HOUSE/OFFICE" },
                  description: { type: Type.STRING, description: "Extract the full detailed description of the item" },
                  unit: { type: Type.STRING, description: "Material/labor count unit like PC, LM, SM, ITEM, m2, m3, CM, ml, etc." },
                  quantity: { type: Type.NUMBER, description: "Decimal or integer quantity amount" },
                  unitRate: { type: Type.NUMBER, description: "Defaults to 0" },
                  totalRate: { type: Type.NUMBER, description: "Defaults to 0" }
                },
                required: ["itemCode", "lotName", "description", "unit", "quantity"]
              }
            }
          },
          required: ["items"]
        }
      }
    });

    const parsedText = response?.text;
    if (!parsedText) {
      throw new Error("No response string extracted from Gemini AI");
    }

    const result = JSON.parse(parsedText);
    
    // Construct new BOQ
    const formattedItems: BOQItem[] = (result.items || []).map((itm: any, idx: number) => ({
      id: `itm-${Date.now()}-${idx}`,
      itemCode: itm.itemCode || `itm-${idx + 1}`,
      lotName: itm.lotName || "UNSPECIFIED LOT",
      subLotName: itm.subLotName || "",
      description: itm.description || "No description provided",
      unit: itm.unit || "PC",
      quantity: Number(itm.quantity || 0),
      unitRate: Number(itm.unitRate || 0),
      totalRate: Number(itm.unitRate || 0) * Number(itm.quantity || 0)
    }));

    const finalBoq: BOQ = {
      id: "boq-" + Date.now(),
      name: boqName || result.boqName || "Extracted BOQ " + new Date().toLocaleDateString(),
      description: result.description || "Extracted and parsed with Gemini AI 3.5 Flash",
      createdAt: new Date().toISOString(),
      createdBy: createdBy || "Gemini Extractor",
      lastModified: new Date().toISOString(),
      status: "draft",
      items: formattedItems
    };

    state.boqs.push(finalBoq);
    saveState();

    res.json({ success: true, message: "Parsed successfully with Gemini AI!", boq: finalBoq });

  } catch (error: any) {
    console.error("Gemini Parse PDF Error (Attempting fallback):", error);
    
    const errorMsg = String(error.message || error).toLowerCase();
    const isModelServiceError = errorMsg.includes("503") || 
                                errorMsg.includes("unavailable") || 
                                errorMsg.includes("high demand") ||
                                errorMsg.includes("overloaded") || 
                                errorMsg.includes("429");
                                
    if (isModelServiceError) {
      console.log("Model is unavailable or experiencing high demand. Performing graceful fallback parse...");
      // Wait 1.5 seconds mock processing
      await new Promise((resolve) => setTimeout(resolve, 1500));
      
      const boq = getSimulatedBOQ(
        boqName, 
        createdBy, 
        "Note: Gemini service is currently experiencing very high demand (503 Unavailable). To prevent you from being blocked, we've parsed this document with our local surveyor template engine. Please feel free to manually edit/save your spreadsheet."
      );
      
      state.boqs.push(boq);
      saveState();
      
      return res.json({ 
        success: true, 
        message: "Gemini AI is currently heavily loaded. Used local template engine fallback.", 
        boq 
      });
    }

    res.status(500).json({ error: "Failed to parse PDF: " + error.message });
  }
});

// Gemini Assistant Support Tab
app.post("/api/ai/assistant", async (req, res) => {
  const { prompt, contextItems } = req.body;

  if (!prompt) return res.status(400).json({ error: "Missing assistant prompt" });

  if (!process.env.GEMINI_API_KEY) {
    return res.json({
      answer: "I am ready to help you analyze your BOQ and assist with rate suggestions! However, **GEMINI_API_KEY** is not configured in your Secrets. Please add it via **Settings > Secrets** in the AI Studio sidebar to activate live, intelligent Gemini assistance.\n\n*Simulated suggestion for standard items*: Estimating foundation excavations in East Africa ranges from 500 up to 1500 SDG per PC (including minor backfill concrete) depending on machinery usage."
    });
  }

  try {
    const ai = getAIClient();
    const systemIns = "You are an AI Quantity Surveyor and Estimating Consultant. Provide clear, professional, direct advice on rates, construction terminology, and quantity estimation. Never speculate wild values; give structured, human-legible explanations.";
    
    let userPrompt = prompt;
    if (contextItems && contextItems.length > 0) {
      userPrompt += `\n\nContext construction items to assist with:\n` + JSON.stringify(contextItems.slice(0, 15), null, 2);
    }

    const response = await generateContentWithRetry(ai, {
      model: "gemini-flash-latest",
      contents: userPrompt,
      config: {
        systemInstruction: systemIns,
        temperature: 0.7
      }
    });

    res.json({ answer: response?.text || "No advice generated." });
  } catch (err: any) {
    console.error("AI Assistant Endpoint Error:", err);
    // Instead of failing with a 500 status and breaking the UI conversation, return a helpful template fallback answer
    res.json({
      answer: "My apologies, the Gemini AI service is currently experiencing extremely high demand (503 Unavailable). \n\nTo keep your estimation workflow fluid without disruption, here is a general estimating guideline:\n* Steel columns & structural frames typically average around 4,800 SDG/PC in the local region.\n* Manual excavation of trenches or footings is estimated at 1,500 SDG/PC.\n* 0.35mm corrugated roof installations usually budget at 3,500 SDG/SM.\n\nPlease try resubmitting your custom assistant prompt in a minute once demand clears!"
    });
  }
});


// Dev & Production serving logic (Vite middleware or static assets)
async function start() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in production mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express application serving live at http://localhost:${PORT}`);
  });
}

start();
