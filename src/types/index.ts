// ═══════════════════════════════════════════════════════
// src/types/index.ts — Всі типи даних застосунку
// ═══════════════════════════════════════════════════════

export interface Pharmacy {
    id: number;
    name: string;
    address: string;
    district: string;
    latitude: number;
    longitude: number;
    phone: string;
    is_24h: number;          // 0 або 1
    opening_hours: string;   // JSON рядок
    rating: number;
    created_at: string;
  }
  
  export interface Medicine {
    id: number;
    name: string;
    inn: string;            // Міжнародна непатентована назва
    category: string;
    requires_rx: number;    // 0 або 1
    barcode: string;
    description: string;
  }
  
  export interface PharmacyMedicine {
    id: number;
    pharmacy_id: number;
    medicine_id: number;
    price: number;
    in_stock: number;
    quantity: number;
    updated_at: string;
    // Joined поля
    pharmacy_name?: string;
    medicine_name?: string;
    address?: string;
  }
  
  export interface SearchFilters {
    is24h: boolean;
    district: string;
    inStockOnly: boolean;
    requiresRx: boolean | null;
    sortBy: 'price' | 'rating' | 'distance';
  }
  
  export interface CsvRow {
    name: string;
    address: string;
    district: string;
    latitude: string;
    longitude: string;
    phone: string;
    is_24h: string;
    rating: string;
  }