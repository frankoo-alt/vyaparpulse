"""Persistent store for manually added companies, products, expenses, and transactions.

Saves user-created companies to backend/data/user_companies.json (gitignored) so
all manually added business details persist cleanly across server restarts.
"""

from __future__ import annotations

import json
import re
from datetime import date, timedelta
from pathlib import Path
from typing import Dict, List, Optional

import numpy as np
import pandas as pd

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)
STORE_FILE = DATA_DIR / "user_companies.json"


def _slugify(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return slug[:28] or "company"


def _load_raw() -> Dict[str, Dict]:
    if not STORE_FILE.exists():
        return {}
    try:
        return json.loads(STORE_FILE.read_text(encoding="utf-8"))
    except Exception:
        return {}


def _save_raw(data: Dict[str, Dict]) -> None:
    STORE_FILE.write_text(json.dumps(data, indent=2), encoding="utf-8")


def list_user_companies() -> List[Dict]:
    raw = _load_raw()
    return [
        {
            "id": cid,
            "name": c["name"],
            "sector": c["sector"],
            "city": c["city"],
            "tagline": c.get("tagline", "") or f"{c['sector']} · {len(c.get('skus', []))} SKUs · {len(c.get('transactions', []))} transactions",
            "currency": "INR",
            "is_custom": True,
            "is_demo": False,
            "skus_count": len(c.get("skus", [])),
            "transactions_count": len(c.get("transactions", [])),
            "expenses_count": len(c.get("expenses", [])),
        }
        for cid, c in raw.items()
    ]


def get_company_config(company_id: str) -> Optional[Dict]:
    raw = _load_raw()
    c = raw.get(company_id)
    if not c:
        return None
    return {"id": company_id, **c}


def create_or_update_company(
    name: str,
    sector: str,
    city: str,
    tagline: str,
    skus: List[Dict],
    expenses: List[Dict],
    company_id: Optional[str] = None,
    generate_starter_sales: bool = False,
) -> Dict:
    raw = _load_raw()
    if company_id and company_id in raw:
        cid = company_id
        existing_tx = raw[cid].get("transactions", [])
    else:
        base = _slugify(name)
        cid = f"co-{base}"
        idx = 2
        while cid in raw or cid == "demo":
            cid = f"co-{base}-{idx}"
            idx += 1
        existing_tx = []

    clean_skus = []
    for i, s in enumerate(skus):
        pname = str(s.get("product_name") or s.get("name") or f"Product {i + 1}").strip()
        if not pname:
            continue
        sku_code = str(s.get("sku") or f"SKU-{i + 1:03d}").strip()
        price = max(0.0, float(s.get("unit_price") or s.get("price") or 0))
        cost = max(0.0, float(s.get("unit_cost") or s.get("cost") or round(price * 0.72, 2)))
        clean_skus.append({
            "sku": sku_code,
            "product_name": pname,
            "category": str(s.get("category") or "General").strip(),
            "unit_price": price,
            "unit_cost": cost,
            "gst": max(0.0, float(s.get("gst") or 12)),
            "current_stock": max(0, int(float(s.get("current_stock") or s.get("stock") or 20))),
            "lead_time_days": max(1, int(float(s.get("lead_time_days") or s.get("lead_days") or 7))),
            "supplier": str(s.get("supplier") or "Primary Supplier").strip(),
        })

    clean_expenses = []
    today_m = date.today().strftime("%Y-%m")
    for e in expenses:
        head = str(e.get("expense_head") or "").strip()
        amt = max(0.0, float(e.get("amount") or 0))
        if not head or amt <= 0:
            continue
        clean_expenses.append({
            "expense_head": head,
            "amount": amt,
            "month": str(e.get("month") or today_m),
        })

    tx_list = list(existing_tx)
    if generate_starter_sales and clean_skus and not tx_list:
        tx_list = _generate_starter_transactions(cid, clean_skus, days=120)

    raw[cid] = {
        "name": name.strip() or "New Company",
        "sector": sector.strip() or "MSME Business",
        "city": city.strip() or "India",
        "tagline": tagline.strip() or f"Manual workspace for {name.strip() or 'your company'} (INR ₹)",
        "skus": clean_skus,
        "expenses": clean_expenses,
        "transactions": tx_list,
    }
    _save_raw(raw)
    return build_company_dataset(cid)


def delete_company(company_id: str) -> bool:
    raw = _load_raw()
    if company_id not in raw:
        return False
    del raw[company_id]
    _save_raw(raw)
    return True


def add_manual_transaction(company_id: str, tx: Dict) -> Dict:
    raw = _load_raw()
    if company_id not in raw:
        raise KeyError(f"Company not found: {company_id}")

    comp = raw[company_id]
    sku_code = str(tx.get("sku") or "").strip()
    sku_match = next((s for s in comp["skus"] if s["sku"] == sku_code), None)
    if not sku_match and tx.get("product_name"):
        # Auto-add new SKU if user typed a brand-new product
        u_price = max(0.0, float(tx.get("unit_price") or 0))
        u_cost = max(0.0, float(tx.get("unit_cost") or round(u_price * 0.72, 2)))
        sku_code = sku_code or f"SKU-{len(comp['skus']) + 1:03d}"
        sku_match = {
            "sku": sku_code,
            "product_name": str(tx["product_name"]).strip(),
            "category": str(tx.get("category") or "General").strip(),
            "unit_price": u_price,
            "unit_cost": u_cost,
            "gst": float(tx.get("gst") or 12),
            "current_stock": max(0, int(tx.get("current_stock") or 25)),
            "lead_time_days": 7,
            "supplier": "Primary Supplier",
        }
        comp["skus"].append(sku_match)
    if not sku_match:
        raise ValueError("Please select an existing product or enter a new product name.")

    qty = max(1, int(float(tx.get("quantity") or 1)))
    unit_price = max(0.0, float(tx.get("unit_price") or sku_match["unit_price"]))
    unit_cost = max(0.0, float(tx.get("unit_cost") or sku_match["unit_cost"]))
    disc_pct = min(80.0, max(0.0, float(tx.get("discount_pct") or 0)))
    gross = qty * unit_price
    disc_amt = round(gross * disc_pct / 100.0, 2)
    revenue = round(gross - disc_amt, 2)
    cogs = round(qty * unit_cost, 2)
    tx_date = str(tx.get("date") or date.today().isoformat())
    pay_mode = str(tx.get("payment_mode") or "UPI").strip()
    pay_status = str(tx.get("payment_status") or ("Pending" if pay_mode == "Credit" else "Paid")).strip().title()
    cust_name = str(tx.get("customer_name") or "Walk-in Customer").strip()
    cust_id = re.sub(r"[^a-z0-9]+", "", cust_name.lower())[:10].upper() or "WALKIN"

    order_num = len(comp["transactions"]) + 1
    entry = {
        "order_id": str(tx.get("order_id") or f"INV-{order_num:05d}"),
        "date": tx_date,
        "sku": sku_match["sku"],
        "product_name": sku_match["product_name"],
        "category": sku_match["category"],
        "quantity": qty,
        "unit_price": unit_price,
        "unit_cost": unit_cost,
        "discount_pct": disc_pct,
        "discount_amount": disc_amt,
        "revenue": revenue,
        "cogs": cogs,
        "profit": round(revenue - cogs, 2),
        "gst_amount": round(revenue * sku_match.get("gst", 12) / 100.0, 2),
        "customer_id": f"CU-{cust_id}",
        "customer_name": cust_name,
        "payment_mode": pay_mode,
        "payment_status": pay_status,
        "due_date": tx_date,
        "days_to_pay": 0 if pay_status == "Paid" else 30,
        "returned": 0,
        "festival": "",
    }
    comp["transactions"].append(entry)
    _save_raw(raw)
    return entry


def attach_csv_to_company(company_id: str, ingested: Dict) -> Dict:
    """Attach cleaned CSV transactions/inventory/expenses into an existing manual company."""
    raw = _load_raw()
    if company_id not in raw:
        raise KeyError(f"Company not found: {company_id}")
    comp = raw[company_id]
    comp["transactions"] = ingested["transactions"].to_dict(orient="records")
    comp["skus"] = ingested["inventory"].to_dict(orient="records")
    if len(comp.get("expenses", [])) == 0:
        comp["expenses"] = ingested["expenses"].to_dict(orient="records")
    _save_raw(raw)
    return build_company_dataset(company_id)


def _generate_starter_transactions(company_id: str, skus: List[Dict], days: int = 120) -> List[Dict]:
    """Optional lightweight starter history so a newly created company shows forecasts right away."""
    rng = np.random.default_rng(abs(hash(company_id)) % (2**31))
    end = date(2026, 12, 28)
    start = end - timedelta(days=days - 1)
    names = ["Aarav Nair", "Priya Menon", "Rohan Patel", "Ananya Sharma", "Karthik Reddy", "Meera Iyer", "Vikram Joshi", "Divya Rao"]
    rows = []
    oid = 1
    for i in range(days):
        d = start + timedelta(days=i)
        n = int(rng.poisson(4.5 if d.weekday() < 5 else 6.5))
        for _ in range(n):
            s = skus[int(rng.integers(0, len(skus)))]
            qty = int(rng.choice([1, 1, 2, 3], p=[0.45, 0.2, 0.25, 0.1]))
            disc = float(rng.choice([0, 0, 5, 8], p=[0.5, 0.2, 0.2, 0.1]))
            gross = qty * float(s["unit_price"])
            d_amt = round(gross * disc / 100.0, 2)
            rev = round(gross - d_amt, 2)
            cogs = round(qty * float(s["unit_cost"]), 2)
            pm = str(rng.choice(["UPI", "Credit", "Card", "Cash"], p=[0.45, 0.25, 0.15, 0.15]))
            age = (end - d).days
            ps = "Paid" if pm != "Credit" else ("Pending" if age < 20 else ("Overdue" if rng.random() < 0.45 else "Paid"))
            cname = str(rng.choice(names))
            rows.append({
                "order_id": f"MAN-{oid:05d}",
                "date": d.isoformat(),
                "sku": s["sku"],
                "product_name": s["product_name"],
                "category": s["category"],
                "quantity": qty,
                "unit_price": float(s["unit_price"]),
                "unit_cost": float(s["unit_cost"]),
                "discount_pct": disc,
                "discount_amount": d_amt,
                "revenue": rev,
                "cogs": cogs,
                "profit": round(rev - cogs, 2),
                "gst_amount": round(rev * float(s.get("gst", 12)) / 100.0, 2),
                "customer_id": f"CU-{cname.split()[0].upper()}",
                "customer_name": cname,
                "payment_mode": pm,
                "payment_status": ps,
                "due_date": (d + timedelta(days=30)).isoformat() if pm == "Credit" else d.isoformat(),
                "days_to_pay": age if ps != "Paid" else 18,
                "returned": 0,
                "festival": "",
            })
            oid += 1
    return rows


def build_company_dataset(company_id: str) -> Dict:
    raw = _load_raw()
    if company_id not in raw:
        raise KeyError(f"Company not found: {company_id}")
    comp = raw[company_id]

    tx_list = comp.get("transactions", [])
    if tx_list:
        tx_df = pd.DataFrame(tx_list)
    else:
        # Clean empty-state DataFrame (valid schema so endpoints return graceful zeros instead of crashing!)
        tx_df = pd.DataFrame(columns=[
            "order_id", "date", "sku", "product_name", "category", "quantity",
            "unit_price", "unit_cost", "discount_pct", "discount_amount",
            "revenue", "cogs", "profit", "gst_amount", "customer_id",
            "customer_name", "payment_mode", "payment_status", "due_date",
            "days_to_pay", "returned", "festival",
        ])

    skus = comp.get("skus", [])
    inv_df = pd.DataFrame(skus) if skus else pd.DataFrame(columns=[
        "sku", "product_name", "category", "unit_price", "unit_cost",
        "gst", "current_stock", "lead_time_days", "supplier",
    ])

    expenses = comp.get("expenses", [])
    if expenses and len(tx_df):
        months = sorted(pd.to_datetime(tx_df["date"]).dt.to_period("M").astype(str).unique().tolist())
        exp_rows = []
        for e in expenses:
            for m in months:
                exp_rows.append({"month": m, "expense_head": e["expense_head"], "amount": float(e["amount"])})
        exp_df = pd.DataFrame(exp_rows)
    elif expenses:
        exp_df = pd.DataFrame(expenses)
    else:
        exp_df = pd.DataFrame(columns=["month", "expense_head", "amount"])

    date_range = f"{tx_df['date'].min()} to {tx_df['date'].max()}" if len(tx_df) else "No transactions yet"
    return {
        "profile": {
            "id": company_id,
            "name": comp["name"],
            "sector": comp["sector"],
            "city": comp["city"],
            "tagline": comp.get("tagline", ""),
            "currency": "INR",
            "is_custom": True,
            "is_demo": False,
        },
        "transactions": tx_df,
        "inventory": inv_df,
        "expenses": exp_df,
        "data_quality": {
            "total_rows": int(len(tx_df)),
            "date_range": date_range,
            "duplicates_removed": 0,
            "missing_values_imputed": 0,
            "outliers_flagged": 0,
            "status": f"Manual company workspace ({len(skus)} SKUs, {len(tx_df)} transactions)",
        },
    }
