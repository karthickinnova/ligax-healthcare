"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PiMagnifyingGlass, PiX, PiPlus, PiArrowRight, PiCheck,
  PiWarning, PiArrowsClockwise, PiUser, PiChartBar, PiCaretDown,
  PiPrinter, PiArrowUpRight, PiTray, PiPackage, PiTruck,
  PiArrowDown, PiArrowUp, PiReceipt, PiList, PiListBullets,
  PiFilePdf, PiFileText, PiDownloadSimple, PiArrowsLeftRight,
  PiCheckCircle, PiXCircle, PiClockCounterClockwise, PiStar,
  PiStorefront, PiArrowsClockwise as PiRefresh,
  PiChartLine, PiChartPie,
} from "react-icons/pi";
import { PANEL_SPRING, SPRING_HOVER, POP_SPRING } from "@/lib/motion";

// ─── Health Icon helper ───────────────────────────────────────────────────────
function HIcon({ src, size = 14, className = "" }: { src: string; size?: number; className?: string }) {
  return (
    <span aria-hidden="true" className={className} style={{
      display:"inline-block", width:size, height:size, flexShrink:0,
      maskImage:`url('${src}')`, WebkitMaskImage:`url('${src}')`,
      maskSize:"contain", WebkitMaskSize:"contain",
      maskRepeat:"no-repeat", WebkitMaskRepeat:"no-repeat",
      maskPosition:"center", WebkitMaskPosition:"center",
      backgroundColor:"currentColor",
    }} />
  );
}
const hi = (f: string, n: string) => `/health-icons/filled/${f}/${n}.svg`;

// ─── Clock ────────────────────────────────────────────────────────────────────
function useClock() {
  const [c, setC] = useState(() => new Date().toLocaleTimeString("en-US", { hour:"2-digit", minute:"2-digit", second:"2-digit" }));
  useEffect(() => { const t = setInterval(() => setC(new Date().toLocaleTimeString("en-US", { hour:"2-digit", minute:"2-digit", second:"2-digit" })), 1000); return () => clearInterval(t); }, []);
  return c;
}

// ─── Types ────────────────────────────────────────────────────────────────────
type MedCategory  = "Antibiotic" | "Analgesic" | "Cardiac" | "Antidiabetic" | "Antihypertensive" | "GIT" | "Respiratory" | "Neurological" | "Hormones" | "Anticoagulant" | "Oncology" | "Other";
type DrugForm     = "Tablet" | "Capsule" | "Injection" | "Syrup" | "Inhaler" | "Cream" | "Drops" | "Patch";
type SupplierType = "Manufacturer" | "Distributor" | "Local Vendor";
type PRStatus     = "draft" | "pending" | "approved" | "rejected" | "converted";
type POStatus     = "draft" | "sent" | "partial" | "received" | "cancelled";
type GRNStatus    = "pending" | "completed" | "partial" | "rejected";
type TxfrStatus   = "requested" | "approved" | "dispatched" | "received" | "cancelled";
type LedgerType   = "GRN" | "Dispense" | "Transfer-Out" | "Transfer-In" | "Adjustment" | "Expiry-Write-Off";

interface Medicine {
  id: string; name: string; genericName: string;
  category: MedCategory; form: DrugForm; strength: string; sku: string;
  stock: number; reorderPoint: number; maxStock: number; unit: string;
  supplierId: string; pricePerUnit: number; mrp: number;
  expiryDate: string; batchNo: string; location: string;
  status: "active" | "low-stock" | "out-of-stock" | "discontinued";
}

interface Supplier {
  id: string; name: string; type: SupplierType;
  contact: string; email: string; phone: string; city: string;
  licenseNo: string; gstin: string;
  rating: number; paymentTerms: string; leadTimeDays: number;
  status: "active" | "inactive" | "blacklisted";
  totalOrders: number; totalValueINR: number;
}

interface PRItem   { medicineId: string; name: string; qty: number; unit: string; remarks?: string; }
interface POItem   { medicineId: string; name: string; qty: number; unitPrice: number; total: number; receivedQty: number; }
interface GRNItem  { medicineId: string; name: string; orderedQty: number; receivedQty: number; unit: string; batchNo: string; expiryDate: string; condition: "good" | "damaged" | "short"; }
interface TxfrItem { medicineId: string; name: string; qty: number; unit: string; }

interface PR {
  id: string; requestedBy: string; department: string;
  items: PRItem[]; status: PRStatus; priority: "Normal" | "Urgent" | "Emergency";
  requestedAt: string; approvedBy?: string; approvedAt?: string; remarks?: string;
}

interface PO {
  id: string; prId?: string; supplierId: string; supplierName: string;
  items: POItem[]; status: POStatus;
  orderedAt: string; expectedDelivery: string; totalAmount: number;
  paymentStatus: "unpaid" | "partial" | "paid"; paymentTerms: string;
}

interface GRN {
  id: string; poId: string; supplierId: string; supplierName: string;
  items: GRNItem[]; status: GRNStatus;
  receivedAt: string; receivedBy: string;
  invoiceNo: string; invoiceAmount: number; qualityCheck: "passed" | "failed" | "partial";
}

interface Transfer {
  id: string; fromDept: string; toDept: string;
  items: TxfrItem[]; status: TxfrStatus;
  requestedBy: string; requestedAt: string;
  dispatchedAt?: string; receivedAt?: string;
  type: "Internal" | "External"; priority: "Normal" | "Urgent";
  remarks?: string;
}

interface LedgerEntry {
  id: string; date: string; medicineId: string; medicineName: string;
  transactionType: LedgerType; qtyIn: number; qtyOut: number;
  balance: number; reference: string; department: string; unitCost: number;
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const SUPPLIERS: Supplier[] = [
  { id:"S01", name:"Cipla Limited",          type:"Manufacturer",   contact:"Mr. Rajesh Shah",    email:"orders@cipla.com",         phone:"+91 22 2482 6000", city:"Mumbai",  licenseNo:"MFG-MH-2021-001", gstin:"27AABCC1234F1Z5", rating:4.8, paymentTerms:"Net 30", leadTimeDays:7,  status:"active",      totalOrders:128, totalValueINR:4850000 },
  { id:"S02", name:"Sun Pharmaceutical",     type:"Manufacturer",   contact:"Ms. Priya Mehta",    email:"supply@sunpharma.com",      phone:"+91 22 4324 4324", city:"Mumbai",  licenseNo:"MFG-MH-2021-002", gstin:"27AACCS5678G1Z3", rating:4.6, paymentTerms:"Net 45", leadTimeDays:10, status:"active",      totalOrders:94,  totalValueINR:3200000 },
  { id:"S03", name:"Abbott Healthcare",      type:"Distributor",    contact:"Dr. Aamir Khan",     email:"india@abbott.com",          phone:"+91 22 6798 0000", city:"Mumbai",  licenseNo:"DIST-MH-2022-044", gstin:"27AAACA9012H1Z1", rating:4.9, paymentTerms:"Net 30", leadTimeDays:5,  status:"active",      totalOrders:76,  totalValueINR:6700000 },
  { id:"S04", name:"MedPlus Distributors",   type:"Distributor",    contact:"Mr. Venkat Rao",     email:"supply@medplus.in",         phone:"+91 40 4444 5555", city:"Hyderabad",licenseNo:"DIST-TS-2022-011",gstin:"36AABCM3456I1Z2", rating:4.2, paymentTerms:"Net 15", leadTimeDays:3,  status:"active",      totalOrders:211, totalValueINR:1900000 },
  { id:"S05", name:"GlaxoSmithKline India",  type:"Manufacturer",   contact:"Ms. Sara Thomas",    email:"ind.supply@gsk.com",        phone:"+91 80 2229 6969", city:"Bengaluru",licenseNo:"MFG-KA-2020-007", gstin:"29AABCG7890J1Z8", rating:4.7, paymentTerms:"Net 60", leadTimeDays:14, status:"active",      totalOrders:52,  totalValueINR:8100000 },
  { id:"S06", name:"Chennai Pharma Traders", type:"Local Vendor",   contact:"Mr. Murugan",        email:"cptraders@gmail.com",       phone:"+91 44 2815 6677", city:"Chennai", licenseNo:"LV-TN-2023-188",  gstin:"33AAACT1234K1Z9", rating:3.8, paymentTerms:"Advance",leadTimeDays:1,  status:"active",      totalOrders:340, totalValueINR:580000  },
  { id:"S07", name:"Pfizer India",           type:"Manufacturer",   contact:"Mr. David Pinto",    email:"india@pfizer.com",          phone:"+91 22 6693 2000", city:"Mumbai",  licenseNo:"MFG-MH-2019-003", gstin:"27AABCP2345L1Z4", rating:4.5, paymentTerms:"Net 30", leadTimeDays:12, status:"active",      totalOrders:41,  totalValueINR:5400000 },
  { id:"S08", name:"Lupin Pharmaceuticals",  type:"Manufacturer",   contact:"Ms. Neha Joshi",     email:"domestic@lupin.com",        phone:"+91 22 6640 2323", city:"Mumbai",  licenseNo:"MFG-MH-2021-009", gstin:"27AAACL6789M1Z7", rating:4.4, paymentTerms:"Net 45", leadTimeDays:8,  status:"inactive",    totalOrders:33,  totalValueINR:1100000 },
];

const MEDICINES: Medicine[] = [
  { id:"M001", name:"Metoprolol Succinate 50mg", genericName:"Metoprolol",        category:"Cardiac",          form:"Tablet",   strength:"50mg",     sku:"MED-001-TAB-50",  stock:240, reorderPoint:50,  maxStock:500, unit:"Tab",     supplierId:"S01", pricePerUnit:4.50,   mrp:6.00,   expiryDate:"2027-03-01", batchNo:"MT2024A", location:"A-12", status:"active" },
  { id:"M002", name:"Warfarin Sodium 5mg",        genericName:"Warfarin",          category:"Anticoagulant",    form:"Tablet",   strength:"5mg",      sku:"MED-002-TAB-5",   stock:18,  reorderPoint:30,  maxStock:200, unit:"Tab",     supplierId:"S03", pricePerUnit:8.00,   mrp:12.00,  expiryDate:"2026-08-15", batchNo:"WF2024B", location:"A-14", status:"low-stock" },
  { id:"M003", name:"Amlodipine 5mg",             genericName:"Amlodipine",        category:"Antihypertensive", form:"Tablet",   strength:"5mg",      sku:"MED-003-TAB-5",   stock:320, reorderPoint:60,  maxStock:600, unit:"Tab",     supplierId:"S02", pricePerUnit:2.80,   mrp:4.00,   expiryDate:"2027-06-01", batchNo:"AM2025C", location:"B-03", status:"active" },
  { id:"M004", name:"Metformin HCl 500mg",        genericName:"Metformin",         category:"Antidiabetic",     form:"Tablet",   strength:"500mg",    sku:"MED-004-TAB-500", stock:450, reorderPoint:80,  maxStock:800, unit:"Tab",     supplierId:"S01", pricePerUnit:1.20,   mrp:2.00,   expiryDate:"2027-01-20", batchNo:"MF2025A", location:"B-07", status:"active" },
  { id:"M005", name:"Atorvastatin 40mg",          genericName:"Atorvastatin",      category:"Cardiac",          form:"Tablet",   strength:"40mg",     sku:"MED-005-TAB-40",  stock:280, reorderPoint:50,  maxStock:500, unit:"Tab",     supplierId:"S08", pricePerUnit:5.60,   mrp:8.50,   expiryDate:"2027-04-10", batchNo:"AT2025B", location:"A-08", status:"active" },
  { id:"M006", name:"Furosemide 40mg",            genericName:"Furosemide",        category:"Cardiac",          form:"Tablet",   strength:"40mg",     sku:"MED-006-TAB-40",  stock:8,   reorderPoint:40,  maxStock:300, unit:"Tab",     supplierId:"S01", pricePerUnit:3.00,   mrp:5.00,   expiryDate:"2026-07-01", batchNo:"FR2024A", location:"A-15", status:"low-stock" },
  { id:"M007", name:"Amoxicillin+Clavulanate 625mg",genericName:"Co-amoxiclav",   category:"Antibiotic",       form:"Tablet",   strength:"625mg",    sku:"MED-007-TAB-625", stock:145, reorderPoint:30,  maxStock:300, unit:"Tab",     supplierId:"S05", pricePerUnit:18.00,  mrp:28.00,  expiryDate:"2027-02-28", batchNo:"AX2025A", location:"C-01", status:"active" },
  { id:"M008", name:"Omeprazole 20mg",            genericName:"Omeprazole",        category:"GIT",              form:"Capsule",  strength:"20mg",     sku:"MED-008-CAP-20",  stock:390, reorderPoint:60,  maxStock:700, unit:"Cap",     supplierId:"S03", pricePerUnit:2.50,   mrp:4.00,   expiryDate:"2027-05-15", batchNo:"OM2025B", location:"C-05", status:"active" },
  { id:"M009", name:"Paracetamol 500mg",          genericName:"Acetaminophen",     category:"Analgesic",        form:"Tablet",   strength:"500mg",    sku:"MED-009-TAB-500", stock:820, reorderPoint:100, maxStock:1200,unit:"Tab",     supplierId:"S01", pricePerUnit:0.80,   mrp:1.20,   expiryDate:"2028-01-01", batchNo:"PC2025C", location:"D-01", status:"active" },
  { id:"M010", name:"Insulin Glargine 100IU",     genericName:"Insulin Glargine",  category:"Antidiabetic",     form:"Injection",strength:"100IU/mL", sku:"MED-010-INJ-100", stock:22,  reorderPoint:15,  maxStock:100, unit:"Vial",    supplierId:"S07", pricePerUnit:850.00, mrp:1200.00,expiryDate:"2026-09-30", batchNo:"IG2025A", location:"COLD-01", status:"active" },
  { id:"M011", name:"Salbutamol Inhaler 100mcg",  genericName:"Salbutamol",        category:"Respiratory",      form:"Inhaler",  strength:"100mcg",   sku:"MED-011-INH-100", stock:36,  reorderPoint:20,  maxStock:150, unit:"Inhaler", supplierId:"S05", pricePerUnit:220.00, mrp:310.00, expiryDate:"2027-08-01", batchNo:"SB2025A", location:"E-02", status:"active" },
  { id:"M012", name:"Clopidogrel 75mg",           genericName:"Clopidogrel",       category:"Anticoagulant",    form:"Tablet",   strength:"75mg",     sku:"MED-012-TAB-75",  stock:5,   reorderPoint:30,  maxStock:250, unit:"Tab",     supplierId:"S02", pricePerUnit:12.00,  mrp:18.00,  expiryDate:"2026-06-30", batchNo:"CL2024A", location:"A-16", status:"low-stock" },
  { id:"M013", name:"Azithromycin 500mg",         genericName:"Azithromycin",      category:"Antibiotic",       form:"Tablet",   strength:"500mg",    sku:"MED-013-TAB-500", stock:90,  reorderPoint:25,  maxStock:200, unit:"Tab",     supplierId:"S01", pricePerUnit:22.00,  mrp:32.00,  expiryDate:"2027-09-01", batchNo:"AZ2025A", location:"C-03", status:"active" },
  { id:"M014", name:"Pantoprazole Injection 40mg",genericName:"Pantoprazole",      category:"GIT",              form:"Injection",strength:"40mg",     sku:"MED-014-INJ-40",  stock:64,  reorderPoint:20,  maxStock:200, unit:"Vial",    supplierId:"S04", pricePerUnit:45.00,  mrp:68.00,  expiryDate:"2027-01-15", batchNo:"PP2025B", location:"C-08", status:"active" },
  { id:"M015", name:"Prednisolone 10mg",          genericName:"Prednisolone",      category:"Other",            form:"Tablet",   strength:"10mg",     sku:"MED-015-TAB-10",  stock:175, reorderPoint:30,  maxStock:300, unit:"Tab",     supplierId:"S01", pricePerUnit:4.00,   mrp:6.00,   expiryDate:"2027-04-20", batchNo:"PR2025A", location:"B-09", status:"active" },
];

const PRS: PR[] = [
  { id:"PR001", requestedBy:"Pharm. Anita Sinha", department:"Pharmacy", items:[{ medicineId:"M002", name:"Warfarin Sodium 5mg", qty:200, unit:"Tab" }, { medicineId:"M006", name:"Furosemide 40mg", qty:300, unit:"Tab" }, { medicineId:"M012", name:"Clopidogrel 75mg", qty:250, unit:"Tab" }], status:"approved", priority:"Urgent", requestedAt:"2026-05-22 08:00", approvedBy:"Dr. Admin", approvedAt:"2026-05-22 08:45", remarks:"Critical low stock — urgent reorder" },
  { id:"PR002", requestedBy:"Sr. Nurse Meena",    department:"ICU",      items:[{ medicineId:"M010", name:"Insulin Glargine 100IU", qty:20, unit:"Vial" }, { medicineId:"M014", name:"Pantoprazole Inj 40mg", qty:50, unit:"Vial" }], status:"pending", priority:"Normal", requestedAt:"2026-05-22 09:30" },
  { id:"PR003", requestedBy:"Dr. Priya Ramesh",   department:"Cardiology",items:[{ medicineId:"M001", name:"Metoprolol Succinate 50mg", qty:500, unit:"Tab" }, { medicineId:"M005", name:"Atorvastatin 40mg", qty:300, unit:"Tab" }], status:"converted", priority:"Normal", requestedAt:"2026-05-21 14:00", approvedBy:"Dr. Admin", approvedAt:"2026-05-21 15:30" },
  { id:"PR004", requestedBy:"Tech. Ravi Nair",    department:"Lab",      items:[{ medicineId:"M009", name:"Paracetamol 500mg", qty:1000, unit:"Tab" }, { medicineId:"M008", name:"Omeprazole 20mg", qty:500, unit:"Cap" }], status:"draft", priority:"Normal", requestedAt:"2026-05-22 11:00" },
];

const POS: PO[] = [
  { id:"PO001", prId:"PR003", supplierId:"S01", supplierName:"Cipla Limited",       items:[{ medicineId:"M001", name:"Metoprolol Succinate 50mg", qty:500, unitPrice:4.50, total:2250, receivedQty:500 }, { medicineId:"M005", name:"Atorvastatin 40mg", qty:300, unitPrice:5.60, total:1680, receivedQty:300 }], status:"received",   orderedAt:"2026-05-21 16:00", expectedDelivery:"2026-05-28", totalAmount:3930,  paymentStatus:"paid",    paymentTerms:"Net 30" },
  { id:"PO002", prId:"PR001", supplierId:"S03", supplierName:"Abbott Healthcare",   items:[{ medicineId:"M002", name:"Warfarin Sodium 5mg", qty:200, unitPrice:8.00, total:1600, receivedQty:0 }, { medicineId:"M012", name:"Clopidogrel 75mg", qty:250, unitPrice:12.00, total:3000, receivedQty:0 }], status:"sent",       orderedAt:"2026-05-22 09:00", expectedDelivery:"2026-05-27", totalAmount:4600,  paymentStatus:"unpaid",  paymentTerms:"Net 30" },
  { id:"PO003", prId:"PR001", supplierId:"S01", supplierName:"Cipla Limited",       items:[{ medicineId:"M006", name:"Furosemide 40mg", qty:300, unitPrice:3.00, total:900, receivedQty:0 }], status:"sent",       orderedAt:"2026-05-22 09:05", expectedDelivery:"2026-05-29", totalAmount:900,   paymentStatus:"unpaid",  paymentTerms:"Net 30" },
  { id:"PO004", supplierId:"S04", supplierName:"MedPlus Distributors", items:[{ medicineId:"M009", name:"Paracetamol 500mg", qty:2000, unitPrice:0.80, total:1600, receivedQty:1000 }, { medicineId:"M008", name:"Omeprazole 20mg", qty:700, unitPrice:2.50, total:1750, receivedQty:700 }], status:"partial",    orderedAt:"2026-05-20 10:00", expectedDelivery:"2026-05-22", totalAmount:3350,  paymentStatus:"partial", paymentTerms:"Net 15" },
];

const GRNS: GRN[] = [
  { id:"GRN001", poId:"PO001", supplierId:"S01", supplierName:"Cipla Limited",   items:[{ medicineId:"M001", name:"Metoprolol Succinate 50mg", orderedQty:500, receivedQty:500, unit:"Tab", batchNo:"MT2025B", expiryDate:"2028-01-01", condition:"good" }, { medicineId:"M005", name:"Atorvastatin 40mg", orderedQty:300, receivedQty:300, unit:"Tab", batchNo:"AT2025C", expiryDate:"2028-03-15", condition:"good" }], status:"completed", receivedAt:"2026-05-22 10:00", receivedBy:"Pharm. Ravi Nair", invoiceNo:"CIP-INV-24501", invoiceAmount:3930, qualityCheck:"passed" },
  { id:"GRN002", poId:"PO004", supplierId:"S04", supplierName:"MedPlus Distributors", items:[{ medicineId:"M009", name:"Paracetamol 500mg", orderedQty:2000, receivedQty:1000, unit:"Tab", batchNo:"PC2025D", expiryDate:"2028-06-01", condition:"good" }, { medicineId:"M008", name:"Omeprazole 20mg", orderedQty:700, receivedQty:700, unit:"Cap", batchNo:"OM2025C", expiryDate:"2028-04-01", condition:"good" }], status:"partial", receivedAt:"2026-05-21 14:30", receivedBy:"Pharm. Aisha Patel", invoiceNo:"MP-INV-8872", invoiceAmount:3350, qualityCheck:"partial" },
];

const TRANSFERS: Transfer[] = [
  { id:"TR001", fromDept:"Central Pharmacy", toDept:"Cardiac ICU",      items:[{ medicineId:"M001", name:"Metoprolol 50mg", qty:60, unit:"Tab" }, { medicineId:"M014", name:"Pantoprazole Inj", qty:10, unit:"Vial" }], status:"received",   requestedBy:"Sr. Nurse ICU",    requestedAt:"2026-05-22 07:00", dispatchedAt:"2026-05-22 07:30", receivedAt:"2026-05-22 07:45", type:"Internal", priority:"Urgent" },
  { id:"TR002", fromDept:"Central Pharmacy", toDept:"Cardiology Ward",  items:[{ medicineId:"M003", name:"Amlodipine 5mg", qty:90, unit:"Tab" }, { medicineId:"M005", name:"Atorvastatin 40mg", qty:60, unit:"Tab" }], status:"dispatched", requestedBy:"Dr. Priya Ramesh", requestedAt:"2026-05-22 09:00", dispatchedAt:"2026-05-22 09:45", type:"Internal", priority:"Normal" },
  { id:"TR003", fromDept:"Central Pharmacy", toDept:"Apollo Hospitals", items:[{ medicineId:"M010", name:"Insulin Glargine", qty:5, unit:"Vial" }], status:"approved",   requestedBy:"Dr. R. Krishnan",  requestedAt:"2026-05-22 10:00", type:"External", priority:"Urgent", remarks:"Emergency stock sharing — critical patient" },
  { id:"TR004", fromDept:"Central Pharmacy", toDept:"Gen Medicine Ward",items:[{ medicineId:"M004", name:"Metformin 500mg", qty:180, unit:"Tab" }, { medicineId:"M009", name:"Paracetamol 500mg", qty:100, unit:"Tab" }], status:"requested",  requestedBy:"Staff Nurse Priya",requestedAt:"2026-05-22 11:00", type:"Internal", priority:"Normal" },
];

const LEDGER: LedgerEntry[] = [
  { id:"L001", date:"2026-05-22 10:00", medicineId:"M001", medicineName:"Metoprolol Succinate 50mg", transactionType:"GRN",           qtyIn:500,  qtyOut:0,  balance:740, reference:"GRN001", department:"Central Pharmacy", unitCost:4.50 },
  { id:"L002", date:"2026-05-22 09:45", medicineId:"M003", medicineName:"Amlodipine 5mg",             transactionType:"Transfer-Out",  qtyIn:0,    qtyOut:90, balance:230, reference:"TR002",  department:"Cardiology Ward",  unitCost:2.80 },
  { id:"L003", date:"2026-05-22 09:00", medicineId:"M009", medicineName:"Paracetamol 500mg",           transactionType:"Dispense",      qtyIn:0,    qtyOut:30, balance:790, reference:"RX004",  department:"Surgical ICU",     unitCost:0.80 },
  { id:"L004", date:"2026-05-22 07:30", medicineId:"M001", medicineName:"Metoprolol Succinate 50mg",   transactionType:"Transfer-Out",  qtyIn:0,    qtyOut:60, balance:240, reference:"TR001",  department:"Cardiac ICU",      unitCost:4.50 },
  { id:"L005", date:"2026-05-21 14:30", medicineId:"M009", medicineName:"Paracetamol 500mg",           transactionType:"GRN",           qtyIn:1000, qtyOut:0,  balance:820, reference:"GRN002", department:"Central Pharmacy", unitCost:0.80 },
  { id:"L006", date:"2026-05-21 16:00", medicineId:"M002", medicineName:"Warfarin Sodium 5mg",         transactionType:"Dispense",      qtyIn:0,    qtyOut:10, balance:18,  reference:"RX003",  department:"Cardiology",       unitCost:8.00 },
  { id:"L007", date:"2026-05-21 12:00", medicineId:"M006", medicineName:"Furosemide 40mg",             transactionType:"Expiry-Write-Off",qtyIn:0,  qtyOut:12, balance:8,   reference:"EXP-001",department:"Central Pharmacy", unitCost:3.00 },
  { id:"L008", date:"2026-05-20 09:00", medicineId:"M008", medicineName:"Omeprazole 20mg",             transactionType:"GRN",           qtyIn:700,  qtyOut:0,  balance:390, reference:"GRN002", department:"Central Pharmacy", unitCost:2.50 },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeSince(ts: string) {
  const d = (Date.now() - new Date(ts).getTime()) / 60000;
  return d < 60 ? `${Math.round(d)}m ago` : d < 1440 ? `${Math.round(d/60)}h ago` : `${Math.round(d/1440)}d ago`;
}

function stockPct(m: Medicine) { return Math.min(100, (m.stock / m.maxStock) * 100); }
function stockColor(m: Medicine) {
  if (m.stock === 0) return "oklch(0.55 0.15 10)";
  if (m.stock <= m.reorderPoint * 0.5) return "oklch(0.62 0.22 22)";
  if (m.stock <= m.reorderPoint) return "oklch(0.70 0.18 50)";
  return "oklch(0.65 0.22 145)";
}

const STATUS_COLOR = {
  pr: { draft:"oklch(0.55 0.08 250)", pending:"oklch(0.60 0.16 200)", approved:"oklch(0.65 0.22 145)", rejected:"oklch(0.55 0.15 10)", converted:"oklch(0.65 0.20 290)" },
  po: { draft:"oklch(0.55 0.08 250)", sent:"oklch(0.60 0.16 200)", partial:"oklch(0.70 0.18 50)", received:"oklch(0.65 0.22 145)", cancelled:"oklch(0.55 0.15 10)" },
  grn:{ pending:"oklch(0.55 0.08 250)", completed:"oklch(0.65 0.22 145)", partial:"oklch(0.70 0.18 50)", rejected:"oklch(0.55 0.15 10)" },
  txfr:{ requested:"oklch(0.55 0.08 250)", approved:"oklch(0.60 0.16 200)", dispatched:"oklch(0.65 0.18 80)", received:"oklch(0.65 0.22 145)", cancelled:"oklch(0.55 0.15 10)" },
  ledger:{ GRN:"oklch(0.65 0.22 145)", Dispense:"oklch(0.60 0.16 200)", "Transfer-Out":"oklch(0.70 0.18 50)", "Transfer-In":"oklch(0.65 0.20 160)", Adjustment:"oklch(0.65 0.18 80)", "Expiry-Write-Off":"oklch(0.55 0.15 10)" },
};

// ─── Small Components ─────────────────────────────────────────────────────────

function KpiChip({ label, value, sub, accent }: { label:string; value:number|string; sub?:string; accent?:string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-2xl px-4 py-3 border border-border/60 bg-background/80 min-w-[120px]">
      <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/45">{label}</p>
      <p className="font-mono text-xl font-black" style={accent ? { color:accent } : { color:"var(--foreground)" }}>{value}</p>
      {sub && <p className="font-sans text-[9px] text-foreground/35">{sub}</p>}
    </div>
  );
}

function Badge({ label, color }: { label:string; color:string }) {
  return (
    <span className="rounded-full px-2 py-0.5 font-sans text-[8px] font-bold capitalize"
      style={{ background:`${color}18`, color, border:`1px solid ${color}28` }}>{label}</span>
  );
}

function StockBar({ m }: { m: Medicine }) {
  const pct = stockPct(m);
  const color = stockColor(m);
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full bg-foreground/8 overflow-hidden">
        <motion.div className="h-full rounded-full" style={{ background:color }}
          initial={{ width:0 }} animate={{ width:`${pct}%` }} transition={{ duration:0.6 }} />
      </div>
      <span className="font-mono text-[9px] font-bold w-6 text-right shrink-0" style={{ color }}>{m.stock}</span>
    </div>
  );
}

// ─── Medicines Tab ────────────────────────────────────────────────────────────

function MedicinesTab({ medicines }: { medicines: Medicine[] }) {
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState<MedCategory | "">("");
  const [stockFilter, setStockFilter] = useState<"all"|"low"|"critical"|"out">("all");
  const cats = Array.from(new Set(medicines.map(m => m.category))) as MedCategory[];

  const filtered = useMemo(() => {
    let l = medicines;
    if (search) { const q = search.toLowerCase(); l = l.filter(m => m.name.toLowerCase().includes(q) || m.sku.toLowerCase().includes(q) || m.genericName.toLowerCase().includes(q)); }
    if (catFilter) l = l.filter(m => m.category === catFilter);
    if (stockFilter === "low")      l = l.filter(m => m.stock <= m.reorderPoint && m.stock > 0);
    if (stockFilter === "critical") l = l.filter(m => m.stock <= m.reorderPoint * 0.5 && m.stock > 0);
    if (stockFilter === "out")      l = l.filter(m => m.stock === 0);
    return l;
  }, [medicines, search, catFilter, stockFilter]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-2 rounded-2xl border border-border/60 bg-foreground/[0.03] px-4 py-2 flex-1 min-w-[220px]">
          <PiMagnifyingGlass size={14} className="text-foreground/35 shrink-0" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search medicine, SKU, generic name…"
            className="flex-1 bg-transparent font-sans text-sm text-foreground placeholder:text-foreground/30 focus:outline-none" />
          {search && <button onClick={() => setSearch("")}><PiX size={12} className="text-foreground/30" /></button>}
        </div>
        <select value={catFilter} onChange={e => setCatFilter(e.target.value as MedCategory | "")}
          className="rounded-2xl border border-border/60 bg-[var(--popover)] px-3 py-2 font-sans text-[11px] text-foreground/70 focus:outline-none cursor-pointer">
          <option value="">All Categories</option>
          {cats.map(c => <option key={c}>{c}</option>)}
        </select>
        <div className="flex gap-1">
          {(["all","low","critical","out"] as const).map(f => (
            <button key={f} onClick={() => setStockFilter(f)}
              className="rounded-full px-3 py-1.5 font-sans text-[10px] font-bold border capitalize transition-colors"
              style={{
                background:  stockFilter === f ? "oklch(0.72 0.20 35 / 0.12)" : "transparent",
                borderColor: stockFilter === f ? "oklch(0.72 0.20 35 / 0.4)"  : "oklch(0.5 0 0 / 0.15)",
                color:       stockFilter === f ? "oklch(0.72 0.20 35)"         : "oklch(0.5 0 0 / 0.55)",
              }}>{f === "all" ? "All" : f === "out" ? "Out of Stock" : f.charAt(0).toUpperCase()+f.slice(1)+" Stock"}</button>
          ))}
        </div>
        <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
          className="flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-[11px] font-bold transition-all hover:brightness-110 ml-auto"
          style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
          <PiPlus size={13} /> Add Medicine
        </motion.button>
      </div>
      <div className="rounded-2xl border border-border/60 overflow-hidden">
        <table className="w-full">
          <thead><tr className="border-b border-border/40 bg-foreground/[0.02]">
            {["SKU","Name / Generic","Category","Form","Location","Stock Level","Reorder Pt","MRP","Expiry","Status",""].map(h => (
              <th key={h} className="px-3 py-2.5 text-left font-sans text-[8.5px] font-bold uppercase tracking-[0.15em] text-foreground/35">{h}</th>
            ))}
          </tr></thead>
          <tbody className="divide-y divide-border/25">
            {filtered.map(m => {
              const sc = stockColor(m);
              return (
                <motion.tr key={m.id} whileHover={{ backgroundColor:"oklch(0.72 0.20 35 / 0.03)" }} className="transition-colors group">
                  <td className="px-3 py-2.5"><p className="font-mono text-[8.5px] text-foreground/45">{m.sku}</p></td>
                  <td className="px-3 py-2.5">
                    <p className="font-sans text-[10.5px] font-bold text-foreground">{m.name}</p>
                    <p className="font-sans text-[8.5px] text-foreground/40">{m.genericName}</p>
                  </td>
                  <td className="px-3 py-2.5"><p className="font-sans text-[9px] text-foreground/55">{m.category}</p></td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1 text-foreground/50">
                      <HIcon src={hi("medications","pill_1")} size={10} />
                      <span className="font-sans text-[9px]">{m.form}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5"><span className="rounded-lg px-2 py-0.5 font-mono text-[8.5px] font-bold bg-foreground/6 text-foreground/55">{m.location}</span></td>
                  <td className="px-3 py-2.5 w-[130px]"><StockBar m={m} /></td>
                  <td className="px-3 py-2.5"><p className="font-mono text-[9px] text-foreground/45">{m.reorderPoint}</p></td>
                  <td className="px-3 py-2.5"><p className="font-mono text-[10px] font-bold text-foreground/65">₹{m.mrp.toFixed(2)}</p></td>
                  <td className="px-3 py-2.5">
                    <p className="font-sans text-[9px]" style={{ color: new Date(m.expiryDate) < new Date(Date.now()+90*86400000) ? "oklch(0.70 0.18 50)" : "var(--foreground-dim,oklch(0.5 0 0 / 0.55))" }}>{m.expiryDate}</p>
                  </td>
                  <td className="px-3 py-2.5">
                    {m.stock === 0 ? <Badge label="Out" color="oklch(0.55 0.15 10)" />
                     : m.stock <= m.reorderPoint ? <Badge label="Low Stock" color={sc} />
                     : <Badge label="Active" color="oklch(0.65 0.22 145)" />}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="rounded-lg p-1 hover:bg-foreground/8 text-foreground/40 hover:text-foreground"><PiArrowUpRight size={12}/></button>
                    </div>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Suppliers Tab ────────────────────────────────────────────────────────────

function SuppliersTab({ suppliers }: { suppliers: Supplier[] }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-foreground/40">{suppliers.length} suppliers</p>
        <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
          className="flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-[11px] font-bold transition-all hover:brightness-110"
          style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
          <PiPlus size={13} /> Add Supplier
        </motion.button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {suppliers.map(s => (
          <motion.div key={s.id} whileHover={{ y:-2, boxShadow:"0 8px 24px oklch(0 0 0 / 0.1)" }} transition={SPRING_HOVER}
            className="rounded-2xl border border-border/60 p-4 bg-card">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center font-sans text-sm font-black text-white"
                  style={{ background:`oklch(0.72 0.20 35 / ${s.status === "active" ? "0.8" : "0.3"})` }}>
                  {s.name.slice(0,2).toUpperCase()}
                </div>
                <div>
                  <p className="font-sans text-sm font-bold text-foreground">{s.name}</p>
                  <p className="font-sans text-[9px] text-foreground/40">{s.type} · {s.city}</p>
                </div>
              </div>
              <Badge label={s.status} color={s.status === "active" ? "oklch(0.65 0.22 145)" : s.status === "blacklisted" ? "oklch(0.55 0.15 10)" : "oklch(0.55 0.08 250)"} />
            </div>
            <div className="grid grid-cols-3 gap-2 mb-3">
              {[
                { l:"Orders",   v:String(s.totalOrders) },
                { l:"Value",    v:`₹${(s.totalValueINR/100000).toFixed(1)}L` },
                { l:"Lead Time",v:`${s.leadTimeDays}d` },
              ].map(i => (
                <div key={i.l} className="rounded-xl bg-foreground/[0.03] border border-border/40 px-2.5 py-2 text-center">
                  <p className="font-mono text-[12px] font-black text-foreground/75">{i.v}</p>
                  <p className="font-sans text-[7.5px] text-foreground/35 uppercase tracking-wide">{i.l}</p>
                </div>
              ))}
            </div>
            {/* Star rating */}
            <div className="flex items-center gap-2 mb-2">
              <div className="flex items-center gap-0.5">
                {[1,2,3,4,5].map(n => (
                  <PiStar key={n} size={11} style={{ color: n <= Math.round(s.rating) ? "oklch(0.72 0.20 35)" : "oklch(0.5 0 0 / 0.2)", fill: n <= Math.round(s.rating) ? "oklch(0.72 0.20 35)" : "transparent" }} />
                ))}
              </div>
              <span className="font-mono text-[9px] font-bold text-foreground/50">{s.rating}</span>
            </div>
            <div className="flex items-center gap-3 text-[8.5px] text-foreground/35 font-sans border-t border-border/40 pt-2">
              <span>{s.paymentTerms}</span><span>·</span><span>GST: {s.gstin}</span><span>·</span><span>{s.phone}</span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ─── Generic Table Tab ────────────────────────────────────────────────────────

function PRTab({ prs }: { prs: PR[] }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">
          {Object.entries(STATUS_COLOR.pr).map(([s, c]) => (
            <Badge key={s} label={s} color={c} />
          ))}
        </div>
        <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
          className="flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-[11px] font-bold transition-all hover:brightness-110"
          style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
          <PiPlus size={13} /> New PR
        </motion.button>
      </div>
      <div className="flex flex-col gap-2.5">
        {prs.map(pr => {
          const col = STATUS_COLOR.pr[pr.status];
          const urgCol = pr.priority === "Emergency" ? "oklch(0.62 0.22 22)" : pr.priority === "Urgent" ? "oklch(0.70 0.18 50)" : "oklch(0.55 0.08 250)";
          return (
            <motion.div key={pr.id} whileHover={{ y:-1, boxShadow:"0 6px 20px oklch(0 0 0 / 0.08)" }} transition={SPRING_HOVER}
              className="rounded-2xl border border-border/60 p-4 bg-card">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="font-mono text-[10px] font-bold text-foreground/55">{pr.id}</p>
                    <Badge label={pr.priority} color={urgCol} />
                    <Badge label={pr.status} color={col} />
                  </div>
                  <p className="font-sans text-[11px] text-foreground/55">{pr.requestedBy} · {pr.department} · {timeSince(pr.requestedAt)}</p>
                </div>
                <div className="flex items-center gap-2">
                  {pr.status === "pending" && (
                    <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
                      className="flex items-center gap-1 rounded-full px-3 py-1.5 font-sans text-[10px] font-bold text-white"
                      style={{ background:"oklch(0.72 0.20 35)" }}>
                      <PiCheck size={11} /> Approve
                    </motion.button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {pr.items.map(item => (
                  <span key={item.medicineId} className="flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-sans text-[9.5px] font-medium border border-border/50 bg-foreground/[0.03]">
                    <HIcon src={hi("medications","pill_1")} size={10} className="text-foreground/40" />
                    {item.name} <span className="font-mono font-bold text-foreground/50">×{item.qty}</span>
                  </span>
                ))}
              </div>
              {pr.approvedBy && <p className="mt-2 font-sans text-[9px] text-foreground/35">Approved by {pr.approvedBy} · {pr.approvedAt}</p>}
              {pr.remarks && <p className="mt-1 font-sans text-[9.5px] text-foreground/45 italic">{pr.remarks}</p>}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function POTab({ pos }: { pos: PO[] }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">{Object.entries(STATUS_COLOR.po).map(([s,c]) => <Badge key={s} label={s} color={c} />)}</div>
        <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
          className="flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-[11px] font-bold transition-all hover:brightness-110"
          style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
          <PiPlus size={13} /> New PO
        </motion.button>
      </div>
      <div className="rounded-2xl border border-border/60 overflow-hidden">
        <table className="w-full">
          <thead><tr className="border-b border-border/40 bg-foreground/[0.02]">
            {["PO ID","Supplier","PR Ref","Items","Total Amount","Payment","Status","Ordered","Expected",""].map(h => (
              <th key={h} className="px-4 py-2.5 text-left font-sans text-[9px] font-bold uppercase tracking-[0.15em] text-foreground/35">{h}</th>
            ))}
          </tr></thead>
          <tbody className="divide-y divide-border/25">
            {pos.map(po => (
              <motion.tr key={po.id} whileHover={{ backgroundColor:"oklch(0.72 0.20 35 / 0.03)" }} className="group transition-colors">
                <td className="px-4 py-3"><p className="font-mono text-[9.5px] font-bold text-foreground/55">{po.id}</p></td>
                <td className="px-4 py-3"><p className="font-sans text-[10.5px] font-bold text-foreground">{po.supplierName}</p></td>
                <td className="px-4 py-3"><p className="font-mono text-[9px] text-foreground/40">{po.prId ?? "—"}</p></td>
                <td className="px-4 py-3"><p className="font-mono text-[10px] text-foreground/60">{po.items.length} lines</p></td>
                <td className="px-4 py-3"><p className="font-mono text-[11px] font-black text-foreground/75">₹{po.totalAmount.toLocaleString()}</p></td>
                <td className="px-4 py-3"><Badge label={po.paymentStatus} color={po.paymentStatus === "paid" ? "oklch(0.65 0.22 145)" : po.paymentStatus === "partial" ? "oklch(0.70 0.18 50)" : "oklch(0.55 0.15 10)"} /></td>
                <td className="px-4 py-3"><Badge label={po.status} color={STATUS_COLOR.po[po.status]} /></td>
                <td className="px-4 py-3"><p className="font-sans text-[9px] text-foreground/35">{timeSince(po.orderedAt)}</p></td>
                <td className="px-4 py-3"><p className="font-sans text-[9px] text-foreground/45">{po.expectedDelivery}</p></td>
                <td className="px-4 py-3">
                  <motion.div className="opacity-0 group-hover:opacity-100 transition-opacity">
                    <PiArrowUpRight size={13} className="text-foreground/40" />
                  </motion.div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function GRNTab({ grns }: { grns: GRN[] }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">{Object.entries(STATUS_COLOR.grn).map(([s,c]) => <Badge key={s} label={s} color={c} />)}</div>
        <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
          className="flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-[11px] font-bold transition-all hover:brightness-110"
          style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
          <PiPlus size={13} /> New GRN
        </motion.button>
      </div>
      <div className="flex flex-col gap-3">
        {grns.map(grn => (
          <motion.div key={grn.id} whileHover={{ y:-1 }} transition={SPRING_HOVER}
            className="rounded-2xl border border-border/60 p-4 bg-card">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <div className="flex items-center gap-2 mb-0.5">
                  <p className="font-mono text-[10px] font-bold text-foreground/55">{grn.id}</p>
                  <Badge label={grn.status} color={STATUS_COLOR.grn[grn.status]} />
                  <Badge label={grn.qualityCheck === "passed" ? "QC Passed" : grn.qualityCheck === "failed" ? "QC Failed" : "QC Partial"}
                    color={grn.qualityCheck === "passed" ? "oklch(0.65 0.22 145)" : grn.qualityCheck === "failed" ? "oklch(0.55 0.15 10)" : "oklch(0.70 0.18 50)"} />
                </div>
                <p className="font-sans text-sm font-bold text-foreground">{grn.supplierName}</p>
                <p className="font-sans text-[9px] text-foreground/40">PO: {grn.poId} · Invoice: {grn.invoiceNo} · ₹{grn.invoiceAmount.toLocaleString()} · Received by {grn.receivedBy} · {timeSince(grn.receivedAt)}</p>
              </div>
            </div>
            <div className="rounded-xl border border-border/40 overflow-hidden">
              <table className="w-full">
                <thead><tr className="border-b border-border/30 bg-foreground/[0.02]">
                  {["Medicine","Ordered","Received","Unit","Batch","Expiry","Condition"].map(h => (
                    <th key={h} className="px-3 py-1.5 text-left font-sans text-[8px] font-bold uppercase tracking-wide text-foreground/30">{h}</th>
                  ))}
                </tr></thead>
                <tbody className="divide-y divide-border/20">
                  {grn.items.map(item => (
                    <tr key={item.medicineId} className="hover:bg-foreground/[0.02] transition-colors">
                      <td className="px-3 py-2"><p className="font-sans text-[10px] font-semibold text-foreground/70">{item.name}</p></td>
                      <td className="px-3 py-2"><p className="font-mono text-[10px] text-foreground/50">{item.orderedQty}</p></td>
                      <td className="px-3 py-2"><p className="font-mono text-[10px] font-bold" style={{ color: item.receivedQty < item.orderedQty ? "oklch(0.70 0.18 50)" : "oklch(0.65 0.22 145)" }}>{item.receivedQty}</p></td>
                      <td className="px-3 py-2"><p className="font-sans text-[9px] text-foreground/40">{item.unit}</p></td>
                      <td className="px-3 py-2"><p className="font-mono text-[8.5px] text-foreground/40">{item.batchNo}</p></td>
                      <td className="px-3 py-2"><p className="font-sans text-[9px] text-foreground/50">{item.expiryDate}</p></td>
                      <td className="px-3 py-2">
                        <Badge label={item.condition} color={item.condition === "good" ? "oklch(0.65 0.22 145)" : item.condition === "damaged" ? "oklch(0.55 0.15 10)" : "oklch(0.70 0.18 50)"} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function TransfersTab({ transfers }: { transfers: Transfer[] }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">{Object.entries(STATUS_COLOR.txfr).map(([s,c]) => <Badge key={s} label={s} color={c} />)}</div>
        <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
          className="flex items-center gap-1.5 rounded-full px-4 py-2 font-sans text-[11px] font-bold transition-all hover:brightness-110"
          style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
          <PiPlus size={13} /> New Transfer
        </motion.button>
      </div>
      <div className="flex flex-col gap-2.5">
        {transfers.map(tr => {
          const col = STATUS_COLOR.txfr[tr.status];
          return (
            <motion.div key={tr.id} whileHover={{ y:-1 }} transition={SPRING_HOVER}
              className="rounded-2xl border border-border/60 p-4 bg-card">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <p className="font-mono text-[10px] font-bold text-foreground/55">{tr.id}</p>
                    <Badge label={tr.type} color={tr.type === "External" ? "oklch(0.60 0.16 200)" : "oklch(0.55 0.08 250)"} />
                    <Badge label={tr.priority} color={tr.priority === "Urgent" ? "oklch(0.70 0.18 50)" : "oklch(0.55 0.08 250)"} />
                    <Badge label={tr.status} color={col} />
                  </div>
                  <div className="flex items-center gap-2 text-foreground/60">
                    <p className="font-sans text-sm font-bold text-foreground">{tr.fromDept}</p>
                    <PiArrowRight size={13} className="text-foreground/40" />
                    <p className="font-sans text-sm font-bold" style={{ color: tr.type === "External" ? "oklch(0.60 0.16 200)" : "var(--foreground)" }}>{tr.toDept}</p>
                  </div>
                  <p className="font-sans text-[9px] text-foreground/35 mt-0.5">By {tr.requestedBy} · {timeSince(tr.requestedAt)}</p>
                </div>
                {tr.status === "requested" && (
                  <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
                    className="flex items-center gap-1 rounded-full px-3 py-1.5 font-sans text-[10px] font-bold text-white"
                    style={{ background:"oklch(0.72 0.20 35)" }}>
                    <PiCheck size={11} /> Approve
                  </motion.button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {tr.items.map(i => (
                  <span key={i.medicineId} className="flex items-center gap-1 rounded-xl px-2.5 py-1.5 border border-border/50 bg-foreground/[0.03] font-sans text-[9.5px]">
                    {i.name} <span className="font-mono font-bold text-foreground/50">×{i.qty} {i.unit}</span>
                  </span>
                ))}
              </div>
              {tr.remarks && <p className="font-sans text-[9.5px] text-foreground/40 italic">{tr.remarks}</p>}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function LedgerTab({ ledger }: { ledger: LedgerEntry[] }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl border border-border/60 overflow-hidden">
        <table className="w-full">
          <thead><tr className="border-b border-border/40 bg-foreground/[0.02]">
            {["Date","Medicine","Transaction","Qty In","Qty Out","Balance","Reference","Department","Unit Cost"].map(h => (
              <th key={h} className="px-4 py-2.5 text-left font-sans text-[8.5px] font-bold uppercase tracking-[0.15em] text-foreground/35">{h}</th>
            ))}
          </tr></thead>
          <tbody className="divide-y divide-border/25">
            {ledger.map(e => {
              const tc = STATUS_COLOR.ledger[e.transactionType];
              return (
                <motion.tr key={e.id} whileHover={{ backgroundColor:"oklch(0.72 0.20 35 / 0.02)" }} className="transition-colors">
                  <td className="px-4 py-2.5"><p className="font-mono text-[9px] text-foreground/50">{e.date}</p></td>
                  <td className="px-4 py-2.5"><p className="font-sans text-[10.5px] font-semibold text-foreground/80 max-w-[160px] truncate">{e.medicineName}</p></td>
                  <td className="px-4 py-2.5"><Badge label={e.transactionType} color={tc} /></td>
                  <td className="px-4 py-2.5">
                    {e.qtyIn > 0 ? <span className="flex items-center gap-0.5 font-mono text-[11px] font-black" style={{ color:"oklch(0.65 0.22 145)" }}><PiArrowDown size={10}/>{e.qtyIn}</span> : <span className="text-foreground/20 text-[10px]">—</span>}
                  </td>
                  <td className="px-4 py-2.5">
                    {e.qtyOut > 0 ? <span className="flex items-center gap-0.5 font-mono text-[11px] font-black" style={{ color:"oklch(0.62 0.22 22)" }}><PiArrowUp size={10}/>{e.qtyOut}</span> : <span className="text-foreground/20 text-[10px]">—</span>}
                  </td>
                  <td className="px-4 py-2.5"><p className="font-mono text-[11px] font-black text-foreground/70">{e.balance}</p></td>
                  <td className="px-4 py-2.5"><p className="font-mono text-[9px] text-foreground/45">{e.reference}</p></td>
                  <td className="px-4 py-2.5"><p className="font-sans text-[9.5px] text-foreground/50">{e.department}</p></td>
                  <td className="px-4 py-2.5"><p className="font-mono text-[10px] text-foreground/55">₹{e.unitCost.toFixed(2)}</p></td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Reports Tab ──────────────────────────────────────────────────────────────

const REPORTS = [
  { id:"R01", name:"Consumption Report",          desc:"Medicine-wise consumption by department",        icon:hi("devices","test_results"),  cat:"Inventory",   formats:["PDF","XLSX","CSV"] },
  { id:"R02", name:"Stock Valuation Report",       desc:"Current stock value by category and location",  icon:hi("medications","pill_1"),     cat:"Inventory",   formats:["PDF","XLSX"] },
  { id:"R03", name:"Expiry Report",               desc:"Medicines expiring within 30/60/90 days",        icon:hi("symbols","risk_analysis"),  cat:"Inventory",   formats:["PDF","XLSX","CSV"] },
  { id:"R04", name:"Slow-Moving / Dead Stock",     desc:"Items with no movement in 90+ days",             icon:hi("symbols","clinical_f"),     cat:"Inventory",   formats:["PDF","XLSX"] },
  { id:"R05", name:"Purchase Order Summary",       desc:"All POs by supplier, value and status",          icon:hi("devices","test_tubes"),     cat:"Procurement", formats:["PDF","XLSX","CSV"] },
  { id:"R06", name:"Supplier Performance",         desc:"Rating, lead time, fulfilment rate by vendor",   icon:hi("people","community_healthworker"),cat:"Procurement", formats:["PDF","XLSX"] },
  { id:"R07", name:"GRN Discrepancy Report",       desc:"Short-supplied, damaged and rejected items",     icon:hi("symbols","risk_analysis"),  cat:"Procurement", formats:["PDF","XLSX"] },
  { id:"R08", name:"Pending PO Report",            desc:"Open purchase orders with overdue flag",         icon:hi("devices","test_results"),   cat:"Procurement", formats:["PDF","XLSX","CSV"] },
  { id:"R09", name:"Transfer Report",              desc:"Internal/external transfers log",                icon:hi("vehicles","ambulance"),     cat:"Transfers",   formats:["PDF","XLSX","CSV"] },
  { id:"R10", name:"Inter-Hospital Exchange Log",  desc:"External transfers to other hospitals",          icon:hi("places","ambulatory_clinic"),cat:"Transfers",   formats:["PDF","XLSX"] },
  { id:"R11", name:"ABC Analysis",                 desc:"High-value (A), medium (B), low-value (C) items",icon:hi("symbols","clinical_f"),     cat:"Analytics",   formats:["PDF","XLSX"] },
  { id:"R12", name:"Procurement vs Consumption",   desc:"Procurement vs actual usage over time",          icon:hi("symbols","heart_cardiogram"),cat:"Analytics",  formats:["PDF","XLSX"] },
];

function ReportsTab() {
  const [generating, setGenerating] = useState<string | null>(null);
  const cats = Array.from(new Set(REPORTS.map(r => r.cat)));

  async function generate(id: string) {
    setGenerating(id);
    await new Promise(r => setTimeout(r, 1500));
    setGenerating(null);
  }

  return (
    <div className="flex flex-col gap-6">
      {cats.map(cat => (
        <div key={cat}>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/40 mb-3">{cat}</p>
          <div className="grid grid-cols-3 gap-3">
            {REPORTS.filter(r => r.cat === cat).map(rep => (
              <motion.div key={rep.id} whileHover={{ y:-2, boxShadow:"0 8px 24px oklch(0 0 0 / 0.1)" }} transition={SPRING_HOVER}
                className="rounded-2xl border border-border/60 p-4 bg-card flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-foreground/6 shrink-0">
                    <HIcon src={rep.icon} size={18} className="text-foreground/60" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-sans text-[11px] font-bold text-foreground leading-tight">{rep.name}</p>
                    <p className="font-sans text-[9px] text-foreground/40 mt-0.5 leading-relaxed">{rep.desc}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 mt-auto">
                  {rep.formats.map(fmt => (
                    <motion.button key={fmt} whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
                      onClick={() => generate(rep.id)}
                      className="flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[8.5px] font-bold border border-border/50 transition-colors hover:border-[oklch(0.72_0.20_35/0.5)] hover:text-[oklch(0.72_0.20_35)]"
                      style={{ color:"oklch(0.5 0 0 / 0.6)" }}>
                      {generating === rep.id ? <PiRefresh size={9} className="animate-spin" /> : <PiDownloadSimple size={9} />}{fmt}
                    </motion.button>
                  ))}
                  <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
                    onClick={() => generate(rep.id)}
                    className="ml-auto flex items-center gap-1 rounded-full px-3 py-1.5 font-sans text-[9.5px] font-bold transition-all hover:brightness-110"
                    style={{ background:"oklch(0.72 0.20 35 / 0.12)", color:"oklch(0.72 0.20 35)" }}>
                    {generating === rep.id ? "Generating…" : "Generate"}
                  </motion.button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type Tab = "medicines" | "suppliers" | "pr" | "po" | "grn" | "transfers" | "ledger" | "reports";

export default function SupplyChainPage() {
  const clock = useClock();
  const [tab, setTab] = useState<Tab>("medicines");

  const kpi = useMemo(() => ({
    skus:      MEDICINES.length,
    suppliers: SUPPLIERS.filter(s => s.status === "active").length,
    pendingPR: PRS.filter(p => p.status === "pending").length,
    pendingPO: POS.filter(p => ["sent","partial"].includes(p.status)).length,
    lowStock:  MEDICINES.filter(m => m.stock <= m.reorderPoint).length,
    outOfStock:MEDICINES.filter(m => m.stock === 0).length,
    pendingTR: TRANSFERS.filter(t => t.status === "requested").length,
    inventoryValue: MEDICINES.reduce((s, m) => s + m.stock * m.pricePerUnit, 0),
  }), []);

  const TABS: { id: Tab; label: string; alert?: number }[] = [
    { id:"medicines",  label:"Medicines" },
    { id:"suppliers",  label:"Suppliers" },
    { id:"pr",         label:"PR",        alert: kpi.pendingPR },
    { id:"po",         label:"PO",        alert: kpi.pendingPO },
    { id:"grn",        label:"GRN" },
    { id:"transfers",  label:"Transfers", alert: kpi.pendingTR },
    { id:"ledger",     label:"Ledger" },
    { id:"reports",    label:"Reports" },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-6 pt-5 pb-4">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.25em] text-foreground/35">
            Diagnostics › Supply Chain
          </p>
          <h1 className="mt-1 font-display text-[26px] font-black leading-none tracking-[-0.04em] text-foreground">
            Supply Chain Control
          </h1>
          <p className="mt-1 flex items-center gap-3 font-sans text-[11px] text-muted-foreground">
            <span>{new Date().toLocaleDateString("en-US", { weekday:"long", day:"numeric", month:"long", year:"numeric" })}</span>
            <span className="h-3 w-px bg-border/60" />
            <span className="font-mono tabular-nums">{clock}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
            className="flex items-center gap-2 rounded-full border border-border/60 bg-card px-4 py-2 font-sans text-[11px] font-semibold hover:bg-muted transition-colors">
            <PiFilePdf size={13} /> Full Report
          </motion.button>
          <motion.button whileHover={SPRING_HOVER} whileTap={{ scale:0.95 }}
            className="flex items-center gap-2 rounded-full px-4 py-2 font-sans text-[11.5px] font-bold hover:brightness-110 transition-all"
            style={{ background:"var(--accent)", color:"var(--accent-foreground)" }}>
            <PiPlus size={14} /> New Medicine
          </motion.button>
        </div>
      </div>

      {/* ── KPI Strip ── */}
      <div className="flex gap-2.5 px-6 pb-4 overflow-x-auto">
        <KpiChip label="Medicine SKUs"    value={kpi.skus.toLocaleString()}  sub="active formulary" />
        <KpiChip label="Active Suppliers" value={kpi.suppliers}              sub="vendors" />
        <KpiChip label="Pending TR"       value={kpi.pendingTR}              sub="transfers" accent="oklch(0.70 0.18 50)" />
        <KpiChip label="Low Stock"        value={kpi.lowStock}               sub="below reorder pt" accent="oklch(0.62 0.22 22)" />
        <KpiChip label="Out of Stock"     value={kpi.outOfStock}             sub="zero units" accent="oklch(0.55 0.15 10)" />
        <KpiChip label="Pending PRs"      value={kpi.pendingPR}              sub="awaiting approval" accent="oklch(0.55 0.10 250)" />
        <KpiChip label="Open POs"         value={kpi.pendingPO}              sub="in transit" accent="oklch(0.60 0.16 200)" />
        <KpiChip label="Inventory Value"  value={`₹${(kpi.inventoryValue/1000).toFixed(0)}k`} sub="at cost price" accent="oklch(0.65 0.22 145)" />
      </div>

      {/* ── Alert ── */}
      {(kpi.lowStock > 0 || kpi.outOfStock > 0) && (
        <div className="mx-6 mb-4 flex items-center gap-3 rounded-2xl px-4 py-2.5"
          style={{ background:"oklch(0.62 0.22 22 / 0.07)", border:"1px solid oklch(0.62 0.22 22 / 0.25)" }}>
          <PiWarning size={14} style={{ color:"oklch(0.62 0.22 22)" }} />
          <p className="font-sans text-sm font-bold" style={{ color:"oklch(0.62 0.22 22)" }}>
            {kpi.lowStock} item{kpi.lowStock > 1 ? "s" : ""} below reorder point
            {kpi.outOfStock > 0 && ` · ${kpi.outOfStock} out of stock`}
          </p>
          <button onClick={() => setTab("medicines")}
            className="ml-auto font-sans text-[10px] font-bold underline" style={{ color:"oklch(0.62 0.22 22)" }}>
            View Stock
          </button>
        </div>
      )}

      {/* ── Tabs ── */}
      <div className="flex items-center gap-1 px-6 pb-4 overflow-x-auto">
        {TABS.map(t => (
          <motion.button key={t.id} whileHover={SPRING_HOVER} whileTap={{ scale:0.97 }}
            onClick={() => setTab(t.id)}
            className="relative flex items-center gap-1.5 rounded-full px-4 py-1.5 font-sans text-xs font-bold transition-colors shrink-0"
            style={{
              background: tab === t.id ? "oklch(0.72 0.20 35)" : "transparent",
              color:       tab === t.id ? "oklch(0.99 0 0)"     : "oklch(0.5 0 0 / 0.6)",
              border:      tab !== t.id ? "1px solid oklch(0.5 0 0 / 0.15)" : "1px solid transparent",
            }}>
            {t.label}
            {t.alert != null && t.alert > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center font-mono text-[8px] font-black text-white"
                style={{ background:"oklch(0.62 0.22 22)" }}>{t.alert}</span>
            )}
          </motion.button>
        ))}
      </div>

      {/* ── Content ── */}
      <div className="flex-1 px-6 pb-8">
        <AnimatePresence mode="wait">
          {tab === "medicines"  && <motion.div key="med"  initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}><MedicinesTab  medicines={MEDICINES} /></motion.div>}
          {tab === "suppliers"  && <motion.div key="sup"  initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}><SuppliersTab  suppliers={SUPPLIERS} /></motion.div>}
          {tab === "pr"         && <motion.div key="pr"   initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}><PRTab         prs={PRS}             /></motion.div>}
          {tab === "po"         && <motion.div key="po"   initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}><POTab         pos={POS}             /></motion.div>}
          {tab === "grn"        && <motion.div key="grn"  initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}><GRNTab        grns={GRNS}           /></motion.div>}
          {tab === "transfers"  && <motion.div key="txfr" initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}><TransfersTab  transfers={TRANSFERS} /></motion.div>}
          {tab === "ledger"     && <motion.div key="led"  initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}><LedgerTab     ledger={LEDGER}       /></motion.div>}
          {tab === "reports"    && <motion.div key="rep"  initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}><ReportsTab                          /></motion.div>}
        </AnimatePresence>
      </div>
    </div>
  );
}
