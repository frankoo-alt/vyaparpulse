"""Grounded AI Assistants ("Ask Vyapar") with 4 specialized MSME personas.

100% offline deterministic semantic router answering strictly from verified
KPIs, forecasts, inventory, RFM, and receivables tables—zero hallucinations.
Optionally upgrades narrative phrasing with a user-supplied Gemini or OpenAI
API key passed per request (never stored or committed).
"""

from __future__ import annotations

from typing import Dict, List, Optional

import httpx

from .analytics import (
    compute_customer_insights,
    compute_forecast,
    compute_inventory_analysis,
    compute_kpis_and_overview,
    compute_profitability,
    fmt_inr,
)

AI_ASSISTANTS: List[Dict] = [
    {
        "id": "advisor",
        "name": "Vyapar Advisor",
        "role": "Executive CFO & Health Briefing",
        "tagline": "Overall health score, P&L pulse, anomalies & top priorities",
        "default_prompt": "Give me a quick executive health summary",
        "quick_prompts": [
            "Give me a quick executive health summary",
            "Which products have high sales but low profit margins?",
            "What is my 30-day revenue forecast?",
        ],
    },
    {
        "id": "inventory",
        "name": "StockBot",
        "role": "Inventory & Reorder Manager",
        "tagline": "Stockout risks, EOQ order quantities, dead stock & PO planning",
        "default_prompt": "Which products should I reorder urgently this week?",
        "quick_prompts": [
            "Which products should I reorder urgently this week?",
            "Where is most of my working capital stuck?",
            "What is my 60-day revenue forecast?",
        ],
    },
    {
        "id": "cashflow",
        "name": "CashGuard",
        "role": "Working Capital & Receivables Copilot",
        "tagline": "Overdue invoices, DSO cycle, collections & credit readiness",
        "default_prompt": "How much cash is overdue from credit customers?",
        "quick_prompts": [
            "How much cash is overdue from credit customers?",
            "Where is most of my working capital stuck?",
            "Give me a quick executive health summary",
        ],
    },
    {
        "id": "growth",
        "name": "GrowthSpark",
        "role": "Sales, Customers & Marketing Strategist",
        "tagline": "Forecasts, cross-sell bundles, churn win-back & pricing traps",
        "default_prompt": "What cross-sell bundles should I promote?",
        "quick_prompts": [
            "What cross-sell bundles should I promote?",
            "Which customers are at risk of churning?",
            "Which products have high sales but low profit margins?",
        ],
    },
]

SUGGESTED_QUESTIONS = [
    "Give me a quick executive health summary",
    "Which products should I reorder urgently this week?",
    "How much cash is overdue from credit customers?",
    "What is my 30-day revenue forecast?",
    "Which products have high sales but low profit margins?",
    "Which customers are at risk of churning?",
    "What cross-sell bundles should I promote?",
    "Where is most of my working capital stuck?",
]

PERSONA_MAP = {a["id"]: a for a in AI_ASSISTANTS}


def _route_deterministic(question: str, dataset: Dict, days: int = 180, assistant_id: str = "advisor") -> Dict:
    persona = PERSONA_MAP.get(assistant_id, AI_ASSISTANTS[0])
    q = question.lower().strip()

    # Graceful reply for a brand-new manual company with 0 transactions
    if len(dataset["transactions"]) == 0:
        inv_cnt = len(dataset["inventory"])
        exp_sum = float(dataset["expenses"]["amount"].sum()) if len(dataset["expenses"]) else 0.0
        return {
            "answer": (
                f"**{dataset['profile']['name']}** is set up with **{inv_cnt} SKUs** and "
                f"**{fmt_inr(exp_sum)}** in monthly operating expenses, but has **no sales transactions yet**. "
                f"Head to **Data Hub** to add manual sales entries or upload a CSV file so I can compute forecasts, stockout alerts, and profit insights."
            ),
            "metrics": [
                {"label": "Saved SKUs", "value": str(inv_cnt)},
                {"label": "Monthly OpEx", "value": fmt_inr(exp_sum)},
                {"label": "Transactions", "value": "0"},
            ],
            "table": None,
            "source": f"{persona['name']} · Onboarding Check",
            "assistant": persona,
            "follow_ups": ["Give me a quick executive health summary"],
        }

    # 1. Reorder / stockout / inventory
    if any(k in q for k in ["reorder", "stockout", "out of stock", "low stock", "buy", "order this week", "purchase"]):
        inv = compute_inventory_analysis(dataset)
        crit = [i for i in inv["items"] if i["status"] in ("Critical", "Reorder Soon")][:8]
        if not crit:
            res = {
                "answer": "All SKUs currently sit above their safety reorder thresholds. No urgent purchase orders are required today.",
                "metrics": [{"label": "Total Inventory Value", "value": fmt_inr(inv["summary"]["total_inventory_value"])}],
                "table": None,
                "source": "Inventory EOQ & Safety Stock Engine",
                "follow_ups": ["Where is most of my working capital stuck?", "What is my 30-day revenue forecast?"],
            }
        else:
            res = {
                "answer": (
                    f"You have **{inv['summary']['stockout_risk_count']} SKUs** at stockout risk, threatening roughly "
                    f"**{fmt_inr(inv['summary']['potential_lost_sales'])}** in lost sales. "
                    f"Recommended total PO budget across flagged items is **{fmt_inr(inv['summary']['suggested_po_total'])}**. "
                    f"Top urgent item: **{crit[0]['product_name']}** ({crit[0]['days_of_cover']} days of cover vs {crit[0]['lead_time_days']}d lead time)."
                ),
                "metrics": [
                    {"label": "Critical / Reorder SKUs", "value": str(inv["summary"]["stockout_risk_count"])},
                    {"label": "Sales at Risk", "value": fmt_inr(inv["summary"]["potential_lost_sales"])},
                    {"label": "Est. PO Cost", "value": fmt_inr(inv["summary"]["suggested_po_total"])},
                ],
                "table": {
                    "headers": ["Product", "Stock", "Cover", "Order Qty", "PO Cost"],
                    "rows": [[c["product_name"], str(c["current_stock"]), f"{c['days_of_cover']}d", str(c["recommended_order_qty"]), fmt_inr(c["est_po_cost"])] for c in crit],
                },
                "source": "Inventory Optimizer (Safety stock z=1.65, EOQ formula, last 90d velocity)",
                "follow_ups": ["Where is most of my working capital stuck?", "How much cash is overdue from credit customers?"],
            }
        res["assistant"] = persona
        return res

    # 2. Overdue / receivables / cash flow / credit
    if any(k in q for k in ["overdue", "receivable", "unpaid", "credit", "cash flow", "cash", "dso", "invoice", "pending payment"]):
        inv = compute_inventory_analysis(dataset)
        rec = inv["receivables"]
        top_inv = rec["top_overdue_invoices"][:6]
        return {
            "answer": (
                f"Total unpaid credit receivables stand at **{fmt_inr(rec['total_receivables'])}**, of which "
                f"**{fmt_inr(rec['overdue_30_plus'])} ({rec['overdue_share_pct']}%)** is aged over 30 days. "
                f"Your average collection cycle (DSO) is **{rec['dso_days']} days**, giving a credit-readiness score of **{rec['credit_readiness_score']}/100**."
            ),
            "metrics": [
                {"label": "Total Receivables", "value": fmt_inr(rec["total_receivables"])},
                {"label": "30+ Days Overdue", "value": fmt_inr(rec["overdue_30_plus"])},
                {"label": "DSO", "value": f"{rec['dso_days']} days"},
                {"label": "Credit Score", "value": f"{rec['credit_readiness_score']}/100"},
            ],
            "table": {
                "headers": ["Invoice", "Customer", "Age", "Status", "Amount"],
                "rows": [[r["order_id"], r["customer_name"], f"{int(r['age_days'])}d", r["payment_status"], fmt_inr(r["amount"])] for r in top_inv],
            } if top_inv else None,
            "source": "Receivables Ledger & Aging Analyzer",
            "assistant": persona,
            "follow_ups": ["Where is most of my working capital stuck?", "Give me a quick executive health summary"],
        }

    # 3. Dead stock / working capital stuck
    if any(k in q for k in ["dead stock", "overstock", "working capital", "slow moving", "stuck", "tied up", "clearance"]):
        inv = compute_inventory_analysis(dataset)
        slow = [i for i in inv["items"] if i["status"] in ("Dead Stock", "Overstock")][:7]
        locked = inv["summary"]["dead_stock_value"] + inv["summary"]["overstock_value"]
        return {
            "answer": (
                f"Approximately **{fmt_inr(locked)}** of working capital is locked in excess inventory — "
                f"**{fmt_inr(inv['summary']['dead_stock_value'])}** in dead stock (>130 days cover) and "
                f"**{fmt_inr(inv['summary']['overstock_value'])}** in overstock (>75 days cover). "
                f"Pairing slow movers with fast sellers or running a 12–15% clearance combo frees liquidity quickly."
            ),
            "metrics": [
                {"label": "Total Locked Capital", "value": fmt_inr(locked)},
                {"label": "Dead Stock", "value": fmt_inr(inv["summary"]["dead_stock_value"])},
                {"label": "Overstock Excess", "value": fmt_inr(inv["summary"]["overstock_value"])},
            ],
            "table": {
                "headers": ["Product", "Stock", "Cover", "Status", "Capital Value"],
                "rows": [[s["product_name"], str(s["current_stock"]), f"{s['days_of_cover']}d", s["status"], fmt_inr(s["inventory_value"])] for s in slow],
            } if slow else None,
            "source": "Inventory Turnover & Capital Lock Analyzer",
            "assistant": persona,
            "follow_ups": ["Which products should I reorder urgently this week?", "What cross-sell bundles should I promote?"],
        }

    # 4. Forecast / demand
    if any(k in q for k in ["forecast", "predict", "next 30", "next 60", "next 90", "next month", "demand", "future", "projection"]):
        horizon = 90 if "90" in q else (60 if "60" in q else 30)
        fc = compute_forecast(dataset, horizon=horizon)
        if "error" in fc:
            return {"answer": fc["error"], "metrics": [], "table": None, "source": "Forecast Engine", "assistant": persona, "follow_ups": persona["quick_prompts"][:2]}
        s = fc["summary"]
        w = fc["winner_model"]
        return {
            "answer": (
                f"Projected revenue for the next **{horizon} days** is **{fmt_inr(s['projected_revenue'])}** "
                f"(~{fmt_inr(s['projected_daily_avg'])}/day), which is **{s['growth_vs_recent_pct']:+.1f}%** vs the prior {horizon}-day period. "
                f"Winning model: **{w['name']}** (backtested MAPE **{w['mape']}%**, RMSE {fmt_inr(w['rmse'])})."
            ),
            "metrics": [
                {"label": f"{horizon}d Projected Rev", "value": fmt_inr(s["projected_revenue"])},
                {"label": "vs Prior Period", "value": f"{s['growth_vs_recent_pct']:+.1f}%"},
                {"label": "Best Model MAPE", "value": f"{w['mape']}%"},
                {"label": "Festival Lift", "value": f"+{s['festival_lift_pct']}%"},
            ],
            "table": {
                "headers": ["Model", "MAPE", "RMSE", "MAE"],
                "rows": [[m["name"], f"{m['mape']}%", fmt_inr(m["rmse"]), fmt_inr(m["mae"])] for m in fc["model_comparison"]],
            },
            "source": f"Time-Series Backtest ({w['name']} selected by lowest MAPE)",
            "assistant": persona,
            "follow_ups": ["Which products should I reorder urgently this week?", "Give me a quick executive health summary"],
        }

    # 5. Low margin / profitability / expense
    if any(k in q for k in ["margin", "profit", "loss", "expense", "discount", "cost", "trap", "losing"]):
        prof = compute_profitability(dataset, days)
        s = prof["summary"]
        traps = sorted([x for x in prof["sku_quadrant"] if x["quadrant"] == "Margin Traps"], key=lambda x: x["revenue"], reverse=True)
        if not traps:
            traps = sorted(prof["sku_quadrant"], key=lambda x: x["margin_pct"])[:5]
        lead = (
            f"Watch **{traps[0]['product_name']}** — high revenue ({fmt_inr(traps[0]['revenue'])}) at only **{traps[0]['margin_pct']}%** margin."
            if traps else ""
        )
        return {
            "answer": (
                f"Over the last {days} days, net revenue was **{fmt_inr(s['net_revenue'])}**, gross margin **{s['gross_margin_pct']}%**, "
                f"and estimated net profit **{fmt_inr(s['net_profit'])} ({s['net_margin_pct']}%)** after {fmt_inr(s['total_opex'])} in OpEx. "
                f"Discounts leaked **{fmt_inr(s['total_discounts'])} ({s['discount_leak_pct']}%)**. {lead}"
            ),
            "metrics": [
                {"label": "Gross Margin", "value": f"{s['gross_margin_pct']}%"},
                {"label": "Est. Net Profit", "value": fmt_inr(s["net_profit"])},
                {"label": "Discount Leak", "value": fmt_inr(s["total_discounts"])},
                {"label": "OpEx", "value": fmt_inr(s["total_opex"])},
            ],
            "table": {
                "headers": ["SKU / Product", "Revenue", "Profit", "Margin %", "Quadrant"],
                "rows": [[t["product_name"], fmt_inr(t["revenue"]), fmt_inr(t["profit"]), f"{t['margin_pct']}%", t["quadrant"]] for t in traps[:6]],
            } if traps else None,
            "source": f"Profitability & Margin-Quadrant Engine ({days}d window)",
            "assistant": persona,
            "follow_ups": ["Which customers are at risk of churning?", "What is my 30-day revenue forecast?"],
        }

    # 6. Cross-sell / bundles
    if any(k in q for k in ["bundle", "combo", "cross-sell", "cross sell", "basket", "together", "affinity", "upsell"]):
        cust = compute_customer_insights(dataset)
        bundles = cust["bundles"][:6]
        if not bundles:
            return {"answer": "Not enough multi-item orders yet to extract strong product affinity pairs.", "metrics": [], "table": None, "source": "Market Basket Engine", "assistant": persona, "follow_ups": persona["quick_prompts"][:2]}
        b0 = bundles[0]
        return {
            "answer": (
                f"Strongest combo pair is **{b0['product_a']} + {b0['product_b']}**, purchased together **{b0['co_orders']} times** "
                f"(Lift **{b0['lift']}×**, attach rate **{b0['confidence_pct']}%**). Promoting top pairs with a modest 5% combo discount raises AOV without eroding margins."
            ),
            "metrics": [
                {"label": "Top Bundle Lift", "value": f"{b0['lift']}×"},
                {"label": "Co-Orders", "value": str(b0["co_orders"])},
                {"label": "Attach Rate", "value": f"{b0['confidence_pct']}%"},
            ],
            "table": {
                "headers": ["Item A", "Item B", "Co-Orders", "Lift", "Attach %"],
                "rows": [[b["product_a"], b["product_b"], str(b["co_orders"]), f"{b['lift']}×", f"{b['confidence_pct']}%"] for b in bundles],
            },
            "source": "Market-Basket Association Rule Engine",
            "assistant": persona,
            "follow_ups": ["Which customers are at risk of churning?", "Which products have high sales but low profit margins?"],
        }

    # 7. Customers / churn / RFM
    if any(k in q for k in ["customer", "churn", "rfm", "loyal", "champion", "repeat", "retention", "at risk", "at-risk"]):
        cust = compute_customer_insights(dataset)
        s = cust["summary"]
        watch = cust["churn_watchlist"][:6]
        return {
            "answer": (
                f"Out of **{s['total_customers']} customers**, **{s['champions_count']} are Champions** and **{s['repeat_customer_pct']}%** are repeat buyers (avg LTV **{fmt_inr(s['avg_ltv'])}**). "
                f"However, **{s['at_risk_count']} valuable buyers are At Risk**, representing **{fmt_inr(s['at_risk_revenue'])}** in historical revenue—reach out with a targeted WhatsApp win-back offer."
            ),
            "metrics": [
                {"label": "Total Customers", "value": str(s["total_customers"])},
                {"label": "Champions", "value": str(s["champions_count"])},
                {"label": "At Risk", "value": str(s["at_risk_count"])},
                {"label": "At-Risk Rev", "value": fmt_inr(s["at_risk_revenue"])},
            ],
            "table": {
                "headers": ["Customer", "Segment", "Inactive", "Orders", "LTV", "Churn Risk"],
                "rows": [[w["customer_name"], w["segment"], f"{w['recency_days']}d", str(w["orders"]), fmt_inr(w["lifetime_value"]), f"{w['churn_risk_pct']}%"] for w in watch],
            } if watch else None,
            "source": "RFM Segmentation & KMeans Clustering Engine",
            "assistant": persona,
            "follow_ups": ["What cross-sell bundles should I promote?", "How much cash is overdue from credit customers?"],
        }

    # 8. Persona-aware default briefing
    if assistant_id == "inventory":
        return _route_deterministic("reorder urgent stockout", dataset, days, assistant_id)
    if assistant_id == "cashflow":
        return _route_deterministic("overdue receivables cash flow", dataset, days, assistant_id)
    if assistant_id == "growth":
        return _route_deterministic("cross-sell bundles", dataset, days, assistant_id)

    ov = compute_kpis_and_overview(dataset, days)
    k = ov["kpis"]
    top_act = ov["actions"][0] if ov["actions"] else None
    return {
        "answer": (
            f"**{dataset['profile']['name']}** has a Business Health Score of **{k['health_score']}/100**. "
            f"In the last {days} days, revenue was **{fmt_inr(k['revenue'])} ({k['revenue_delta']:+.1f}%)**, gross margin **{k['gross_margin_pct']}%**, "
            f"and estimated net profit **{fmt_inr(k['net_profit_est'])}**. "
            + (f"Top priority today: **{top_act['title']}** ({top_act['impact_label']})." if top_act else "")
        ),
        "metrics": [
            {"label": "Health Score", "value": f"{k['health_score']}/100"},
            {"label": "Revenue", "value": fmt_inr(k["revenue"])},
            {"label": "Gross Margin", "value": f"{k['gross_margin_pct']}%"},
            {"label": "Overdue Cash", "value": fmt_inr(k["overdue_receivables"])},
        ],
        "table": {
            "headers": ["Priority", "Category", "Recommended Action", "Impact"],
            "rows": [[a["priority"], a["category"], a["title"], a["impact_label"]] for a in ov["actions"][:4]],
        } if ov["actions"] else None,
        "source": f"Semantic KPI Engine ({ov['period']['start']} to {ov['period']['end']})",
        "assistant": persona,
        "follow_ups": [
            "Which products should I reorder urgently this week?",
            "How much cash is overdue from credit customers?",
            "What is my 30-day revenue forecast?",
        ],
    }


async def _enhance_with_llm(question: str, grounded: Dict, provider: str, api_key: str) -> Optional[str]:
    persona = grounded.get("assistant") or AI_ASSISTANTS[0]
    prompt = (
        f"You are {persona['name']} ({persona['role']}) inside VyaparPulse, an Indian MSME advisor. "
        "Rewrite the answer below into crisp, empathetic, plain-English executive advice (3-5 sentences, INR Rs. / ₹ formatting). "
        "STRICT RULE: Use ONLY the exact numbers provided in the grounded context. Never invent figures.\n\n"
        f"User question: {question}\n"
        f"Grounded answer: {grounded['answer']}\n"
        f"Verified metrics: {grounded['metrics']}\n"
        f"Source: {grounded['source']}\n"
    )
    try:
        async with httpx.AsyncClient(timeout=18.0) as client:
            if provider == "gemini":
                url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={api_key}"
                r = await client.post(url, json={"contents": [{"parts": [{"text": prompt}]}]})
                if r.status_code == 200:
                    return r.json()["candidates"][0]["content"]["parts"][0]["text"].strip()
            elif provider == "openai":
                r = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}"},
                    json={
                        "model": "gpt-4o-mini",
                        "messages": [{"role": "user", "content": prompt}],
                        "temperature": 0.2,
                        "max_tokens": 260,
                    },
                )
                if r.status_code == 200:
                    return r.json()["choices"][0]["message"]["content"].strip()
    except Exception:
        return None
    return None


async def answer_question(
    question: str,
    dataset: Dict,
    days: int = 180,
    assistant_id: str = "advisor",
    llm_provider: Optional[str] = None,
    llm_api_key: Optional[str] = None,
) -> Dict:
    grounded = _route_deterministic(question, dataset, days, assistant_id=assistant_id)
    mode = "offline-deterministic"
    if llm_provider in ("gemini", "openai") and llm_api_key and len(llm_api_key.strip()) > 12:
        upgraded = await _enhance_with_llm(question, grounded, llm_provider, llm_api_key.strip())
        if upgraded:
            grounded["answer"] = upgraded
            mode = f"grounded-{llm_provider}"
    grounded["mode"] = mode
    return grounded
