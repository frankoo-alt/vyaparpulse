"""Deterministic Demo Client dataset generator for VyaparPulse.

All previous named businesses have been removed. The app now ships with a single
neutral, clearly labeled "Demo Client" workspace showcasing every VyaparPulse
capability in Indian Rupees (INR / Rs.) with realistic seasonality, stock states,
delayed credit invoices, customer segments, expenses, and anomalies.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, timedelta
from typing import Dict, List, Tuple

import numpy as np
import pandas as pd

END_DATE = date(2026, 12, 28)
START_DATE = END_DATE - timedelta(days=545)  # ~18 months

# Indian festival demand lift windows (2025-2026)
FESTIVAL_WINDOWS: List[Tuple[str, date, date, float]] = [
    ("Independence Day Sale", date(2025, 8, 12), date(2025, 8, 16), 1.30),
    ("Onam / Ganesh Chaturthi", date(2025, 8, 26), date(2025, 9, 6), 1.34),
    ("Navratri & Dussehra", date(2025, 9, 25), date(2025, 10, 4), 1.50),
    ("Diwali Peak Season", date(2025, 10, 12), date(2025, 10, 23), 1.94),
    ("Wedding & Year-End", date(2025, 11, 18), date(2025, 12, 31), 1.35),
    ("Pongal / Makar Sankranti", date(2026, 1, 12), date(2026, 1, 17), 1.25),
    ("Holi Festive Week", date(2026, 3, 1), date(2026, 3, 6), 1.32),
    ("Gudi Padwa / Vishu", date(2026, 4, 12), date(2026, 4, 16), 1.24),
    ("Independence Day Sale", date(2026, 8, 12), date(2026, 8, 16), 1.30),
    ("Onam / Ganesh Chaturthi", date(2026, 8, 24), date(2026, 9, 4), 1.36),
    ("Navratri & Dussehra", date(2026, 10, 11), date(2026, 10, 21), 1.52),
    ("Diwali Peak Season", date(2026, 10, 30), date(2026, 11, 10), 1.96),
    ("Wedding & Year-End", date(2026, 11, 20), date(2026, 12, 28), 1.38),
]


def festival_multiplier(d: date, sensitivity: float) -> Tuple[float, str]:
    for name, start, end, lift in FESTIVAL_WINDOWS:
        if start <= d <= end:
            return 1.0 + (lift - 1.0) * sensitivity, name
    return 1.0, ""


@dataclass
class BusinessProfile:
    id: str
    name: str
    sector: str
    city: str
    tagline: str
    currency: str
    festival_sensitivity: float
    weekend_lift: float
    daily_orders_base: float
    growth_rate_18m: float
    credit_share: float
    payment_weights: Dict[str, float]
    skus: List[Dict]
    fixed_expenses_monthly: Dict[str, float]
    customers_count: int
    seed: int


DEMO_PROFILE = BusinessProfile(
    id="demo",
    name="Demo Client (Sample MSME)",
    sector="Demo Retail & Wholesale",
    city="Kochi, Kerala",
    tagline="Interactive sample workspace — explore forecasting, inventory, receivables, customers, what-if & AI assistants",
    currency="INR",
    festival_sensitivity=0.95,
    weekend_lift=1.28,
    daily_orders_base=32,
    growth_rate_18m=0.22,
    credit_share=0.28,
    payment_weights={"UPI": 0.44, "Credit": 0.28, "Card": 0.16, "Cash": 0.12},
    customers_count=180,
    seed=404,
    fixed_expenses_monthly={
        "Store & Godown Rent": 75000,
        "Staff Salaries": 138000,
        "Digital Marketing": 42000,
        "Electricity & Utilities": 21500,
        "Logistics & Delivery": 28000,
        "Software & Compliance": 11500,
    },
    # Balanced mix of Fast Movers (Critical/Reorder), Healthy, Overstock, Dead Stock & Margin Traps
    skus=[
        {"sku": "DM-101", "name": "Demo Staple Pack 5kg", "category": "Essentials", "price": 540, "cost": 468, "gst": 5, "stock": 14, "lead_days": 5, "demand_w": 1.48, "supplier": "Demo Agro Supplier"},
        {"sku": "DM-102", "name": "Demo Premium Oil 5L", "category": "Essentials", "price": 760, "cost": 652, "gst": 5, "stock": 16, "lead_days": 6, "demand_w": 1.32, "supplier": "Demo Agro Supplier"},
        {"sku": "DM-103", "name": "Demo Spice Combo Box", "category": "Essentials", "price": 420, "cost": 265, "gst": 5, "stock": 19, "lead_days": 5, "demand_w": 1.18, "supplier": "Demo Spice Co."},
        {"sku": "DM-104", "name": "Demo Artisan Coffee 500g", "category": "Beverages", "price": 680, "cost": 410, "gst": 18, "stock": 62, "lead_days": 7, "demand_w": 0.96, "supplier": "Demo Estate Foods"},
        {"sku": "DM-105", "name": "Demo Heritage Tea Tin 1kg", "category": "Beverages", "price": 590, "cost": 415, "gst": 5, "stock": 12, "lead_days": 6, "demand_w": 0.92, "supplier": "Demo Estate Foods"},
        {"sku": "DM-106", "name": "Demo Festive Gift Hamper", "category": "Festive & Gifts", "price": 1850, "cost": 1060, "gst": 18, "stock": 10, "lead_days": 10, "demand_w": 0.78, "supplier": "Demo Packaging Hub"},
        {"sku": "DM-107", "name": "Demo Dry Fruit Assortment", "category": "Festive & Gifts", "price": 990, "cost": 695, "gst": 5, "stock": 260, "lead_days": 8, "demand_w": 0.52, "supplier": "Demo Imports"},
        {"sku": "DM-108", "name": "Demo Luxury Chocolate Box", "category": "Festive & Gifts", "price": 650, "cost": 465, "gst": 18, "stock": 240, "lead_days": 10, "demand_w": 0.22, "supplier": "Demo Imports"},
        {"sku": "DM-109", "name": "Demo Home Care Bundle", "category": "Home & Care", "price": 820, "cost": 590, "gst": 18, "stock": 15, "lead_days": 5, "demand_w": 1.12, "supplier": "Demo Wholesale Depot"},
        {"sku": "DM-110", "name": "Demo Surface Cleaner 2L", "category": "Home & Care", "price": 395, "cost": 260, "gst": 18, "stock": 78, "lead_days": 5, "demand_w": 0.88, "supplier": "Demo Wholesale Depot"},
        {"sku": "DM-111", "name": "Demo Herbal Wellness Pack", "category": "Wellness", "price": 1190, "cost": 610, "gst": 12, "stock": 44, "lead_days": 9, "demand_w": 0.62, "supplier": "Demo Naturals"},
        {"sku": "DM-112", "name": "Demo Organic Protein Mix", "category": "Wellness", "price": 1450, "cost": 890, "gst": 18, "stock": 175, "lead_days": 14, "demand_w": 0.14, "supplier": "Demo Naturals"},
        {"sku": "DM-113", "name": "Demo Eco Kitchen Kit", "category": "Lifestyle", "price": 1280, "cost": 740, "gst": 12, "stock": 52, "lead_days": 8, "demand_w": 0.72, "supplier": "Demo Craft Supply"},
        {"sku": "DM-114", "name": "Demo Cotton Tote Pack (5)", "category": "Lifestyle", "price": 490, "cost": 240, "gst": 5, "stock": 86, "lead_days": 7, "demand_w": 0.82, "supplier": "Demo Craft Supply"},
        {"sku": "DM-115", "name": "Demo Smart Storage Box", "category": "Lifestyle", "price": 940, "cost": 680, "gst": 18, "stock": 190, "lead_days": 12, "demand_w": 0.24, "supplier": "Demo Craft Supply"},
        {"sku": "DM-116", "name": "Demo Healthy Snack Trio", "category": "Snacks", "price": 320, "cost": 168, "gst": 12, "stock": 18, "lead_days": 5, "demand_w": 1.24, "supplier": "Demo Crunch Foods"},
    ],
)

DEMO_CAFE_PROFILE = BusinessProfile(
    id="demo-cafe",
    name="Demo Artisan Café & Bakery",
    sector="Demo Food & Beverage",
    city="Bengaluru, Karnataka",
    tagline="High-frequency café & bakery — UPI-heavy, weekend peaks, combo bundles & perishable stock",
    currency="INR",
    festival_sensitivity=0.65,
    weekend_lift=1.52,
    daily_orders_base=46,
    growth_rate_18m=0.28,
    credit_share=0.05,
    payment_weights={"UPI": 0.68, "Card": 0.21, "Cash": 0.06, "Credit": 0.05},
    customers_count=210,
    seed=505,
    fixed_expenses_monthly={
        "Café Rent (Indiranagar)": 115000,
        "Baristas & Kitchen Staff": 148000,
        "Electricity & Cold Storage": 32000,
        "Digital Ads & Delivery Fees": 54000,
        "Packaging & Disposables": 29000,
    },
    skus=[
        {"sku": "CF-101", "name": "Specialty Cappuccino 300ml", "category": "Hot Coffee", "price": 220, "cost": 68, "gst": 5, "stock": 18, "lead_days": 3, "demand_w": 1.65, "supplier": "Chikmagalur Roasters"},
        {"sku": "CF-102", "name": "Iced Hazelnut Latte", "category": "Cold Brews", "price": 265, "cost": 88, "gst": 5, "stock": 14, "lead_days": 4, "demand_w": 1.42, "supplier": "Chikmagalur Roasters"},
        {"sku": "CF-103", "name": "Classic Cold Coffee Jar", "category": "Cold Brews", "price": 240, "cost": 82, "gst": 5, "stock": 22, "lead_days": 3, "demand_w": 1.28, "supplier": "Dairy Fresh Hub"},
        {"sku": "CF-104", "name": "Butter Croissant", "category": "Bakery", "price": 175, "cost": 64, "gst": 5, "stock": 12, "lead_days": 2, "demand_w": 1.38, "supplier": "In-House Bakery"},
        {"sku": "CF-105", "name": "Chocolate Truffle Slice", "category": "Desserts", "price": 290, "cost": 112, "gst": 18, "stock": 10, "lead_days": 2, "demand_w": 1.05, "supplier": "In-House Bakery"},
        {"sku": "CF-106", "name": "Sourdough Paneer Sandwich", "category": "Savory Bites", "price": 320, "cost": 145, "gst": 5, "stock": 16, "lead_days": 2, "demand_w": 1.18, "supplier": "Artisan Kitchen Co."},
        {"sku": "CF-107", "name": "Masala Chai Flask (4 cup)", "category": "Tea & Infusions", "price": 280, "cost": 92, "gst": 5, "stock": 48, "lead_days": 4, "demand_w": 0.94, "supplier": "Assam Leaf Guild"},
        {"sku": "CF-108", "name": "Filter Coffee Pack 500g", "category": "Retail Beans", "price": 460, "cost": 295, "gst": 5, "stock": 120, "lead_days": 7, "demand_w": 0.42, "supplier": "Coorg Estates"},
        {"sku": "CF-109", "name": "Single-Origin Pour Over Tin", "category": "Retail Beans", "price": 790, "cost": 540, "gst": 12, "stock": 145, "lead_days": 10, "demand_w": 0.16, "supplier": "Coorg Estates"},
        {"sku": "CF-110", "name": "Blueberry Cheesecake Jar", "category": "Desserts", "price": 340, "cost": 152, "gst": 18, "stock": 38, "lead_days": 3, "demand_w": 0.78, "supplier": "In-House Bakery"},
        {"sku": "CF-111", "name": "Peri Peri Veg Puff (2pc)", "category": "Savory Bites", "price": 150, "cost": 74, "gst": 5, "stock": 56, "lead_days": 2, "demand_w": 1.10, "supplier": "Artisan Kitchen Co."},
        {"sku": "CF-112", "name": "Sparkling Water Bottle 500ml", "category": "Beverages", "price": 95, "cost": 72, "gst": 18, "stock": 210, "lead_days": 5, "demand_w": 0.85, "supplier": "AquaBev Wholesale"},
        {"sku": "CF-113", "name": "Matcha Green Tea Tin 100g", "category": "Tea & Infusions", "price": 680, "cost": 465, "gst": 12, "stock": 110, "lead_days": 12, "demand_w": 0.14, "supplier": "Zen Imports"},
        {"sku": "CF-114", "name": "Corporate Cookie Gift Box", "category": "Bakery", "price": 850, "cost": 420, "gst": 18, "stock": 44, "lead_days": 6, "demand_w": 0.54, "supplier": "In-House Bakery"},
    ],
)

DEMO_PHARMACY_PROFILE = BusinessProfile(
    id="demo-pharmacy",
    name="Demo MedCare Pharmacy",
    sector="Demo Healthcare & Retail",
    city="Chennai, Tamil Nadu",
    tagline="Neighborhood pharmacy & wellness store — high repeat refills, OTC staples & steady demand",
    currency="INR",
    festival_sensitivity=0.22,
    weekend_lift=0.92,
    daily_orders_base=38,
    growth_rate_18m=0.16,
    credit_share=0.12,
    payment_weights={"UPI": 0.54, "Cash": 0.22, "Card": 0.12, "Credit": 0.12},
    customers_count=195,
    seed=606,
    fixed_expenses_monthly={
        "Store Rent (Anna Nagar)": 62000,
        "Pharmacists & Staff": 126000,
        "Cold-Chain & Power": 19500,
        "Billing Software & Compliance": 11000,
        "Home Delivery Riders": 24000,
    },
    skus=[
        {"sku": "PH-101", "name": "Paracetamol 650mg Strip (15)", "category": "OTC Essentials", "price": 34, "cost": 22, "gst": 12, "stock": 42, "lead_days": 3, "demand_w": 1.85, "supplier": "SouthMed Pharma"},
        {"sku": "PH-102", "name": "Vitamin D3 Weekly Pack", "category": "Supplements", "price": 185, "cost": 118, "gst": 12, "stock": 18, "lead_days": 5, "demand_w": 1.25, "supplier": "VitaPlus Dist."},
        {"sku": "PH-103", "name": "ORS Electrolyte Sachet (10pk)", "category": "OTC Essentials", "price": 210, "cost": 148, "gst": 12, "stock": 14, "lead_days": 4, "demand_w": 1.15, "supplier": "SouthMed Pharma"},
        {"sku": "PH-104", "name": "Omega-3 Softgels (60ct)", "category": "Supplements", "price": 690, "cost": 430, "gst": 18, "stock": 52, "lead_days": 7, "demand_w": 0.72, "supplier": "VitaPlus Dist."},
        {"sku": "PH-105", "name": "Digital Thermometer Pro", "category": "Diagnostics", "price": 395, "cost": 238, "gst": 12, "stock": 15, "lead_days": 6, "demand_w": 0.76, "supplier": "MediTech Supply"},
        {"sku": "PH-106", "name": "Blood Pressure Monitor", "category": "Diagnostics", "price": 2150, "cost": 1480, "gst": 12, "stock": 46, "lead_days": 10, "demand_w": 0.24, "supplier": "MediTech Supply"},
        {"sku": "PH-107", "name": "Diabetic Glucometer Strips 50", "category": "Chronic Care", "price": 1120, "cost": 890, "gst": 12, "stock": 12, "lead_days": 5, "demand_w": 1.32, "supplier": "CareSync Labs"},
        {"sku": "PH-108", "name": "Daily Multivitamin (30 tabs)", "category": "Supplements", "price": 360, "cost": 210, "gst": 18, "stock": 64, "lead_days": 6, "demand_w": 1.05, "supplier": "VitaPlus Dist."},
        {"sku": "PH-109", "name": "Hand Sanitizer Gel 500ml", "category": "Hygiene", "price": 220, "cost": 152, "gst": 18, "stock": 310, "lead_days": 6, "demand_w": 0.44, "supplier": "CleanCare Wholesale"},
        {"sku": "PH-110", "name": "N95 Mask Box (20pc)", "category": "Hygiene", "price": 490, "cost": 310, "gst": 5, "stock": 210, "lead_days": 9, "demand_w": 0.14, "supplier": "CleanCare Wholesale"},
        {"sku": "PH-111", "name": "Herbal Cough Syrup 100ml", "category": "OTC Essentials", "price": 135, "cost": 84, "gst": 12, "stock": 19, "lead_days": 4, "demand_w": 1.18, "supplier": "AyurCure Hub"},
        {"sku": "PH-112", "name": "Antiseptic Liquid 1L", "category": "Hygiene", "price": 385, "cost": 272, "gst": 18, "stock": 58, "lead_days": 5, "demand_w": 0.88, "supplier": "CleanCare Wholesale"},
        {"sku": "PH-113", "name": "Infant Formula Tin 400g", "category": "Baby Care", "price": 540, "cost": 468, "gst": 18, "stock": 16, "lead_days": 5, "demand_w": 0.96, "supplier": "NutriBaby Dist."},
        {"sku": "PH-114", "name": "Infrared Forehead Scanner", "category": "Diagnostics", "price": 1850, "cost": 1240, "gst": 12, "stock": 92, "lead_days": 14, "demand_w": 0.12, "supplier": "MediTech Supply"},
    ],
)

PROFILES: Dict[str, BusinessProfile] = {
    DEMO_PROFILE.id: DEMO_PROFILE,
    DEMO_CAFE_PROFILE.id: DEMO_CAFE_PROFILE,
    DEMO_PHARMACY_PROFILE.id: DEMO_PHARMACY_PROFILE,
}

CLIENT_FIRST = [
    "Aarav", "Ananya", "Rohan", "Priya", "Karthik", "Divya", "Arjun", "Meera",
    "Nikhil", "Sneha", "Rahul", "Kavita", "Vikram", "Pooja", "Suresh", "Lakshmi",
    "Deepak", "Neha", "Manish", "Shruti", "Gaurav", "Ritu", "Ajay", "Nandini",
]
CLIENT_LAST = [
    "Nair", "Menon", "Patel", "Sharma", "Reddy", "Iyer", "Kulkarni", "Gupta",
    "Verma", "Rao", "Pillai", "Joshi", "Deshmukh", "Shetty", "Bansal", "Singh",
]

# Cross-sell affinity pairs for Market-Basket analysis
AFFINITY_PAIRS: List[Tuple[int, int, float]] = [
    (0, 1, 0.58),   # Staple Pack + Premium Oil
    (0, 2, 0.46),   # Staple Pack + Spice Combo
    (3, 4, 0.52),   # Artisan Coffee + Heritage Tea
    (5, 6, 0.55),   # Festive Hamper + Dry Fruit
    (8, 9, 0.62),   # Home Care Bundle + Surface Cleaner
    (12, 13, 0.48), # Eco Kitchen Kit + Cotton Tote
]

_CACHE: Dict[str, Dict] = {}


def _generate_customers(profile: BusinessProfile, rng: np.random.Generator) -> pd.DataFrame:
    rows = []
    for i in range(profile.customers_count):
        cid = f"CL-{i + 1:04d}"
        name = f"{rng.choice(CLIENT_FIRST)} {rng.choice(CLIENT_LAST)}"
        hint = str(rng.choice(["vip", "regular", "occasional", "churned"], p=[0.16, 0.36, 0.30, 0.18]))
        weight = {"vip": 4.2, "regular": 1.85, "occasional": 0.72, "churned": 1.25}[hint]
        terms_days = int(rng.choice([15, 30, 45]))
        rows.append({
            "customer_id": cid,
            "customer_name": name,
            "city": profile.city.split(",")[0],
            "weight": weight,
            "hint": hint,
            "credit_terms_days": terms_days,
        })
    return pd.DataFrame(rows)


def _get_affinity_pairs(business_id: str) -> List[Tuple[int, int, float]]:
    if business_id == "demo-cafe":
        return [(0, 3, 0.62), (1, 4, 0.50), (2, 5, 0.48), (0, 10, 0.44), (6, 10, 0.42)]
    if business_id == "demo-pharmacy":
        return [(0, 2, 0.54), (1, 7, 0.58), (6, 4, 0.46), (10, 0, 0.52), (12, 11, 0.40)]
    return AFFINITY_PAIRS


def generate_business_dataset(business_id: str = "demo") -> Dict:
    if business_id in _CACHE:
        return _CACHE[business_id]
    if business_id not in PROFILES:
        raise KeyError(f"Unknown business id: {business_id}")

    profile = PROFILES[business_id]
    rng = np.random.default_rng(profile.seed)

    customers_df = _generate_customers(profile, rng)
    cust_ids = customers_df["customer_id"].to_numpy()
    cust_names = customers_df["customer_name"].to_numpy()
    cust_hints = customers_df["hint"].to_numpy()
    cust_terms = customers_df["credit_terms_days"].to_numpy()
    base_weights = customers_df["weight"].to_numpy()

    sku_df = pd.DataFrame(profile.skus)
    sku_probs = sku_df["demand_w"].to_numpy() / sku_df["demand_w"].sum()

    pay_modes = list(profile.payment_weights.keys())
    pay_probs = np.array(list(profile.payment_weights.values()), dtype=float)
    pay_probs = pay_probs / pay_probs.sum()

    tx_rows = []
    order_counter = 1
    total_days = (END_DATE - START_DATE).days + 1

    # Realistic anomalies for Anomaly Radar showcase
    anomaly_dips = {END_DATE - timedelta(days=42), END_DATE - timedelta(days=112)}
    anomaly_spikes = {END_DATE - timedelta(days=21), END_DATE - timedelta(days=84)}

    for day_idx in range(total_days):
        d = START_DATE + timedelta(days=day_idx)
        progress = day_idx / max(total_days - 1, 1)

        trend = 1.0 + profile.growth_rate_18m * progress
        monsoon = 0.90 if d.month in (7, 8) else 1.0
        fest, fest_name = festival_multiplier(d, profile.festival_sensitivity)
        dow = d.weekday()
        wknd = profile.weekend_lift if dow == 5 else (profile.weekend_lift * 1.05 if dow == 6 else 1.0)
        anomaly_mult = 0.40 if d in anomaly_dips else (1.90 if d in anomaly_spikes else 1.0)

        expected_orders = max(3, profile.daily_orders_base * trend * monsoon * fest * wknd * anomaly_mult)
        n_orders = int(rng.poisson(expected_orders))

        if day_idx > total_days - 105:
            active_w = np.where(cust_hints == "churned", 0.03, base_weights)
        else:
            active_w = base_weights.copy()
        active_p = active_w / active_w.sum()

        for _ in range(n_orders):
            order_id = f"DEMO-INV-{order_counter:06d}"
            order_counter += 1
            c_idx = int(rng.choice(len(cust_ids), p=active_p))
            cid = cust_ids[c_idx]
            cname = cust_names[c_idx]
            pay_mode = str(rng.choice(pay_modes, p=pay_probs))

            first_idx = int(rng.choice(len(sku_df), p=sku_probs))
            item_indices = [first_idx]
            for a, b, prob in _get_affinity_pairs(business_id):
                if first_idx == a and rng.random() < prob:
                    item_indices.append(b)
                elif first_idx == b and rng.random() < prob * 0.65:
                    item_indices.append(a)
            if len(item_indices) == 1 and rng.random() < 0.28:
                second = int(rng.choice(len(sku_df), p=sku_probs))
                if second != first_idx:
                    item_indices.append(second)
            item_indices = list(dict.fromkeys(item_indices))[:3]

            if d in anomaly_spikes:
                disc_pct = float(rng.uniform(12, 22))
            elif fest > 1.25:
                disc_pct = float(rng.choice([0, 5, 8, 10, 12], p=[0.25, 0.25, 0.25, 0.15, 0.10]))
            else:
                disc_pct = float(rng.choice([0, 0, 2, 5, 8], p=[0.46, 0.18, 0.14, 0.14, 0.08]))

            age_days = (END_DATE - d).days
            terms = int(cust_terms[c_idx])
            if pay_mode != "Credit":
                pay_status = "Paid"
                due_date = d.isoformat()
                paid_days = 0
            else:
                due_date = (d + timedelta(days=terms)).isoformat()
                if age_days <= 18:
                    pay_status = "Paid" if rng.random() < 0.28 else "Pending"
                elif age_days <= 70:
                    pay_status = "Paid" if rng.random() < 0.50 else "Overdue"
                else:
                    pay_status = "Paid" if rng.random() < 0.84 else "Overdue"
                paid_days = int(rng.integers(max(1, terms - 4), terms + 24)) if pay_status == "Paid" else age_days

            for s_idx in item_indices:
                s = sku_df.iloc[s_idx]
                qty = int(rng.choice([1, 1, 2, 3, 4], p=[0.44, 0.18, 0.22, 0.11, 0.05]))
                unit_price = float(s["price"])
                unit_cost = float(s["cost"])
                gross_line = qty * unit_price
                discount_amt = round(gross_line * (disc_pct / 100.0), 2)
                revenue = round(gross_line - discount_amt, 2)
                cogs = round(qty * unit_cost, 2)
                gst_amt = round(revenue * (float(s["gst"]) / 100.0), 2)

                tx_rows.append({
                    "order_id": order_id,
                    "date": d.isoformat(),
                    "sku": s["sku"],
                    "product_name": s["name"],
                    "category": s["category"],
                    "quantity": qty,
                    "unit_price": unit_price,
                    "unit_cost": unit_cost,
                    "discount_pct": round(disc_pct, 1),
                    "discount_amount": discount_amt,
                    "revenue": revenue,
                    "cogs": cogs,
                    "profit": round(revenue - cogs, 2),
                    "gst_amount": gst_amt,
                    "customer_id": cid,
                    "customer_name": cname,
                    "payment_mode": pay_mode,
                    "payment_status": pay_status,
                    "due_date": due_date,
                    "days_to_pay": paid_days,
                    "returned": 0,
                    "festival": fest_name,
                })

    tx_df = pd.DataFrame(tx_rows)

    exp_rows = []
    months = pd.period_range(START_DATE, END_DATE, freq="M")
    for m in months:
        for head, base_amt in profile.fixed_expenses_monthly.items():
            noise = float(rng.uniform(0.95, 1.07))
            if "Marketing" in head and m.month in (9, 10, 11):
                noise *= 1.35
            if "Electricity" in head and m.month in (4, 5, 6):
                noise *= 1.22
            exp_rows.append({
                "month": str(m),
                "expense_head": head,
                "amount": round(base_amt * noise, 0),
            })
    exp_df = pd.DataFrame(exp_rows)

    payload = {
        "profile": {
            "id": profile.id,
            "name": profile.name,
            "sector": profile.sector,
            "city": profile.city,
            "tagline": profile.tagline,
            "currency": profile.currency,
            "is_custom": False,
            "is_demo": True,
        },
        "transactions": tx_df,
        "inventory": sku_df.rename(columns={
            "name": "product_name",
            "price": "unit_price",
            "cost": "unit_cost",
            "stock": "current_stock",
            "lead_days": "lead_time_days",
        }),
        "expenses": exp_df,
        "data_quality": {
            "total_rows": int(len(tx_df)),
            "date_range": f"{tx_df['date'].min()} to {tx_df['date'].max()}",
            "duplicates_removed": 0,
            "missing_values_imputed": 0,
            "outliers_flagged": 4,
            "status": "Verified Demo Client dataset (Indian Rupees ₹)",
        },
    }
    _CACHE[business_id] = payload
    return payload


def list_businesses() -> List[Dict]:
    return [
        {
            "id": p.id,
            "name": p.name,
            "sector": p.sector,
            "city": p.city,
            "tagline": p.tagline,
            "currency": p.currency,
            "is_custom": False,
            "is_demo": True,
        }
        for p in PROFILES.values()
    ]
