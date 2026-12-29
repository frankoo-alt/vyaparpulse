"""FastAPI entrypoint for VyaparPulse — MSME Decision Intelligence OS."""

from __future__ import annotations

import csv
import io
import json
from pathlib import Path
from typing import Dict, List, Optional

from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from .analytics import (
    compute_customer_insights,
    compute_forecast,
    compute_inventory_analysis,
    compute_kpis_and_overview,
    compute_profitability,
    generate_recommendations,
    simulate_what_if,
)
from .assistant import AI_ASSISTANTS, SUGGESTED_QUESTIONS, answer_question
from .company_store import (
    add_manual_transaction,
    attach_csv_to_company,
    build_company_dataset,
    create_or_update_company,
    delete_company,
    get_company_config,
    list_user_companies,
)
from .data_generator import PROFILES, generate_business_dataset, list_businesses
from .ingestion import ingest_custom_csv, preview_csv

app = FastAPI(
    title="VyaparPulse API",
    description="AI-enabled Business Analytics & Decision Intelligence API for Indian MSMEs (INR)",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Optional ephemeral CSV workspace when uploaded standalone
_CUSTOM_STORE: Dict[str, Dict] = {}


def _get_dataset(business_id: str) -> Dict:
    if business_id in PROFILES:
        return generate_business_dataset(business_id)
    if business_id == "custom":
        if "custom" not in _CUSTOM_STORE:
            raise HTTPException(status_code=404, detail="No standalone CSV dataset uploaded yet.")
        return _CUSTOM_STORE["custom"]
    try:
        return build_company_dataset(business_id)
    except KeyError:
        raise HTTPException(status_code=404, detail=f"Company not found: {business_id}")


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "VyaparPulse API", "currency": "INR"}


@app.get("/api/businesses")
def businesses():
    items = list_businesses() + list_user_companies()
    if "custom" in _CUSTOM_STORE:
        items.append(_CUSTOM_STORE["custom"]["profile"])
    return {"businesses": items}


# ---- Manual Company CRUD ----
class SkuInput(BaseModel):
    sku: Optional[str] = None
    product_name: str
    category: str = "General"
    unit_price: float
    unit_cost: Optional[float] = None
    gst: float = 12
    current_stock: int = 20
    lead_time_days: int = 7
    supplier: str = "Primary Supplier"


class ExpenseInput(BaseModel):
    expense_head: str
    amount: float
    month: Optional[str] = None


class CompanyCreateRequest(BaseModel):
    id: Optional[str] = None
    name: str
    sector: str = "MSME Business"
    city: str = "India"
    tagline: str = ""
    skus: List[SkuInput] = []
    expenses: List[ExpenseInput] = []
    generate_starter_sales: bool = False


class ManualTransactionRequest(BaseModel):
    date: Optional[str] = None
    sku: Optional[str] = None
    product_name: Optional[str] = None
    category: str = "General"
    quantity: int = 1
    unit_price: Optional[float] = None
    unit_cost: Optional[float] = None
    discount_pct: float = 0.0
    customer_name: str = "Walk-in Customer"
    payment_mode: str = "UPI"
    payment_status: str = "Paid"
    order_id: Optional[str] = None


@app.get("/api/companies/{company_id}")
def get_company(company_id: str):
    cfg = get_company_config(company_id)
    if not cfg:
        raise HTTPException(status_code=404, detail="Company not found.")
    return cfg


@app.post("/api/companies")
def save_company(req: CompanyCreateRequest):
    if not req.name.strip():
        raise HTTPException(status_code=400, detail="Company name is required.")
    ds = create_or_update_company(
        name=req.name,
        sector=req.sector,
        city=req.city,
        tagline=req.tagline,
        skus=[s.model_dump() for s in req.skus],
        expenses=[e.model_dump() for e in req.expenses],
        company_id=req.id,
        generate_starter_sales=req.generate_starter_sales,
    )
    return {"profile": ds["profile"], "data_quality": ds["data_quality"]}


@app.delete("/api/companies/{company_id}")
def remove_company(company_id: str):
    if company_id in PROFILES:
        raise HTTPException(status_code=400, detail="Built-in demo businesses cannot be deleted.")
    if not delete_company(company_id):
        raise HTTPException(status_code=404, detail="Company not found.")
    return {"deleted": True, "id": company_id}


@app.post("/api/companies/{company_id}/transactions")
def add_transaction(company_id: str, req: ManualTransactionRequest):
    try:
        entry = add_manual_transaction(company_id, req.model_dump())
        return {"transaction": entry}
    except KeyError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# ---- Analytics Endpoints ----
@app.get("/api/overview")
def overview(business_id: str = Query("demo"), days: Optional[int] = Query(180)):
    return compute_kpis_and_overview(_get_dataset(business_id), days)


@app.get("/api/forecast")
def forecast(
    business_id: str = Query("demo"),
    horizon: int = Query(30, ge=7, le=120),
    category: Optional[str] = Query(None),
    sku: Optional[str] = Query(None),
):
    return compute_forecast(_get_dataset(business_id), horizon=horizon, category=category, sku=sku)


@app.get("/api/inventory")
def inventory(business_id: str = Query("demo")):
    return compute_inventory_analysis(_get_dataset(business_id))


@app.get("/api/customers")
def customers(business_id: str = Query("demo")):
    return compute_customer_insights(_get_dataset(business_id))


@app.get("/api/profitability")
def profitability(business_id: str = Query("demo"), days: Optional[int] = Query(180)):
    return compute_profitability(_get_dataset(business_id), days)


@app.get("/api/actions")
def actions(business_id: str = Query("demo"), days: Optional[int] = Query(180)):
    return {"actions": generate_recommendations(_get_dataset(business_id), days)}


class WhatIfRequest(BaseModel):
    business_id: str = "demo"
    days: int = 180
    price_change_pct: float = 0.0
    discount_change_pct: float = 0.0
    marketing_boost_pct: float = 0.0
    restock_budget_pct: float = 0.0
    collection_recovery_pct: float = 0.0


@app.post("/api/what-if")
def what_if(req: WhatIfRequest):
    return simulate_what_if(
        _get_dataset(req.business_id),
        price_change_pct=req.price_change_pct,
        discount_change_pct=req.discount_change_pct,
        marketing_boost_pct=req.marketing_boost_pct,
        restock_budget_pct=req.restock_budget_pct,
        collection_recovery_pct=req.collection_recovery_pct,
        days=req.days,
    )


# ---- AI Assistants ----
class AskRequest(BaseModel):
    business_id: str = "demo"
    days: int = 180
    question: str
    assistant_id: str = "advisor"
    llm_provider: Optional[str] = None
    llm_api_key: Optional[str] = None


@app.get("/api/assistant/assistants")
def assistant_personas():
    return {"assistants": AI_ASSISTANTS}


@app.get("/api/assistant/suggestions")
def assistant_suggestions():
    return {"questions": SUGGESTED_QUESTIONS}


@app.post("/api/assistant/ask")
async def assistant_ask(req: AskRequest):
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")
    return await answer_question(
        req.question,
        _get_dataset(req.business_id),
        days=req.days,
        assistant_id=req.assistant_id,
        llm_provider=req.llm_provider,
        llm_api_key=req.llm_api_key,
    )


# ---- CSV Upload ----
@app.post("/api/upload/preview")
async def upload_preview(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a .csv file.")
    content = await file.read()
    try:
        return preview_csv(content)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not parse CSV: {e}")


@app.post("/api/upload/commit")
async def upload_commit(
    file: UploadFile = File(...),
    mapping_json: str = Form(...),
    dataset_name: str = Form("My Company CSV"),
    target_company_id: Optional[str] = Form(None),
):
    content = await file.read()
    try:
        mapping = json.loads(mapping_json)
        ds = ingest_custom_csv(content, mapping, dataset_name)
        if target_company_id and target_company_id not in PROFILES and target_company_id != "custom":
            updated = attach_csv_to_company(target_company_id, ds)
            return {"profile": updated["profile"], "data_quality": ds["data_quality"]}
        _CUSTOM_STORE["custom"] = ds
        return {"profile": ds["profile"], "data_quality": ds["data_quality"]}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


# ---- Exports ----
@app.get("/api/export/po-csv")
def export_po_csv(business_id: str = Query("demo"), skus: Optional[str] = Query(None)):
    inv = compute_inventory_analysis(_get_dataset(business_id))
    selected = set(s.strip() for s in skus.split(",") if s.strip()) if skus else None
    rows = [
        i for i in inv["items"]
        if i["recommended_order_qty"] > 0 and (selected is None or i["sku"] in selected)
    ]
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["SKU", "Product", "Category", "Supplier", "Current Stock", "Days Cover", "Reorder Point", "Order Qty", "Unit Cost (INR)", "Est. PO Cost (INR)"])
    for r in rows:
        writer.writerow([
            r["sku"], r["product_name"], r["category"], r["supplier"],
            r["current_stock"], r["days_of_cover"], r["reorder_point"],
            r["recommended_order_qty"], r["unit_cost"], r["est_po_cost"],
        ])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="purchase_order_{business_id}.csv"'},
    )


@app.get("/api/export/actions-csv")
def export_actions_csv(business_id: str = Query("demo"), days: int = Query(180)):
    acts = generate_recommendations(_get_dataset(business_id), days)
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Priority", "Category", "Action", "Detail", "Impact", "How Computed"])
    for a in acts:
        writer.writerow([a["priority"], a["category"], a["title"], a["detail"], a["impact_label"], a["how_computed"]])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="action_plan_{business_id}.csv"'},
    )


@app.get("/api/export/sample-csv")
def export_sample_csv(business_id: str = Query("demo")):
    ds = _get_dataset(business_id)
    cols = ["order_id", "date", "sku", "product_name", "category", "quantity", "unit_price", "unit_cost", "discount_pct", "revenue", "customer_id", "customer_name", "payment_mode", "payment_status"]
    sample = ds["transactions"].tail(150)[cols] if len(ds["transactions"]) else ds["transactions"][cols]
    buf = io.StringIO()
    sample.to_csv(buf, index=False)
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="sample_{business_id}.csv"'},
    )


# ---- Serve production React frontend build (used by VyaparPulse.exe desktop app) ----
_DIST_DIR = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
if (_DIST_DIR / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=str(_DIST_DIR / "assets")), name="assets")


@app.get("/{full_path:path}")
def serve_spa(full_path: str):
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="API endpoint not found.")
    candidate = _DIST_DIR / full_path
    if full_path and candidate.is_file():
        return FileResponse(str(candidate))
    index_file = _DIST_DIR / "index.html"
    if index_file.is_file():
        return FileResponse(str(index_file))
    raise HTTPException(status_code=404, detail="Frontend build not found. Run 'npm run build' in frontend/.")
