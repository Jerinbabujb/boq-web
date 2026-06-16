export type UserRole = 'admin' | 'estimator' | 'viewer';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  status?: 'active' | 'inactive';
}

export interface BOQItem {
  id: string;
  itemCode: string; // e.g., '1.1', '1.2', '8.45'
  lotName: string; // e.g., 'LOT 1: METAL AND MANSORY WORKS', 'LOT II - MINOR METAL REPAIRS'
  subLotName?: string; // e.g., '1 - CONSTRUCTION OF GENERATOR PLATFORM', 'GRILLS-GUEST HOUSE/OFFICE'
  description: string;
  unit: string; // e.g., 'PC', 'LM', 'SM', 'ITEM', 'm3', 'm2'
  quantity: number;
  unitRate: number; // rate per unit
  totalRate: number; // quantity * unitRate
}

export interface BOQ {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  createdBy: string;
  lastModified: string;
  status: 'draft' | 'pending' | 'approved';
  items: BOQItem[];
}

export interface HistoricalRate {
  id: string;
  itemName: string; // Brief descriptive name
  keywords: string[]; // Match keywords (lowercased) for rate applier
  descriptionPattern: string; // Full text pattern description
  unit: string;
  unitRate: number;
}
