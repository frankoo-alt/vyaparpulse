# VyaparPulse — MSME Decision Intelligence OS

**KLWIC Business Analytics Hackathon**  
Theme: Empowering MSMEs through Data-Driven Intelligence

## Basic Details

**Team Name:** TEAM ZERO

**Team Members:**
- Najaah Kappil (Team Leader) - Adi Shankara Institute of Engineering and Technology
- Sabith Ali C (Member) - Adi Shankara Institute of Engineering and Technology
- Vyshnav V (Member) - Adi Shankara Institute of Engineering and Technology
- Nagalekshmi T K (Member) - Adi Shankara Institute of Engineering and Technology

**Hosted Project Link (if available):** `[Add hosted link here]`

## Project Description
VyaparPulse is an AI-enabled Business Analytics & Decision Intelligence web app built for Indian MSMEs. It transforms raw sales, inventory, customer, and credit-invoice data into plain-English, INR-quantified action recommendations, festival-aware demand forecasts, EOQ reorder plans, RFM customer insights, and interactive "What-If" profit simulations—all working 100% offline with zero API keys required.

## Problem Statement
Over 99% of Indian MSMEs are micro-enterprises operating without dedicated data analysts or ERP systems. Owners rely on intuition rather than data, leading to three compounding bottlenecks:
1. **Unscientific Demand & Inventory Planning:** Swinging between stockouts (lost revenue and churn) and dead/overstock (working capital trapped on shelves).
2. **Delayed Receivables & Cash-Flow Blindness:** Nearly 40% of MSME credit invoices remain unpaid beyond 30 days, straining liquidity and blocking formal credit access.
3. **Opaque Profitability & Customer Churn:** High-revenue SKUs often hide thin margins after discounting, while repeat buyers drift away silently.

## Proposed Solution
VyaparPulse replaces complex "chart-wall" BI tools with an **action-first Decision OS**:
- **Clean Demo Client + Manual Companies:** Launches with a neutral **Demo Client (Sample MSME)** showcasing every capability in Indian Rupees (`₹` / `Rs.`). Users can manually **add, edit, and delete their own companies** (profile, SKUs, monthly OpEx, and manual sales entries—persisted locally) or upload any custom `.csv` file.
- **4 Specialized Offline AI Assistants:** Built-in **Vyapar Advisor** (Executive CFO), **StockBot** (Inventory & EOQ), **CashGuard** (Overdue Receivables & Credit), and **GrowthSpark** (Forecasts, Bundles & Churn)—available both in the dedicated tab and as a **floating AI drawer on every page**. Works 100% offline with zero hallucinations, plus an optional Gemini/OpenAI key slot to polish narrative phrasing.
- **Explainable AI ("Show How Computed"):** Every action card exposes the exact mathematical formula behind its recommendation so MSME owners can trust and act on insights.

## Key Features
- **Executive Overview & MSME Health Score:** Tracks Net Revenue, Gross Profit, Net Profit (est.), AOV, Overdue Receivables, a composite 0–100 Health Score, and an `IsolationForest`-powered Anomaly Radar.
- **Priority Action Feed:** Ranked recommendations quantified in `₹` with urgency tags, explainable math drawers, and one-click CSV export.
- **Festival-Aware Demand Forecasting:** Automatically backtests 4 models (*Holt-Winters ETS*, *Festival-Aware Ridge ML*, *Random Forest Regressor*, and *Seasonal Naive*) on a holdout window, selects the lowest-MAPE winner, and forecasts 30/60/90 days with 90% confidence bands.
- **Smart Inventory & Working Capital Hub:** Safety-stock reorder points, EOQ order quantities, stockout/overstock/dead-stock flags, **one-click Purchase Order CSV export**, overdue invoice aging buckets, DSO, and an Account-Aggregator-style Credit-Readiness Score.
- **Customer Behavior & Cross-Sell Engine:** RFM quintile segmentation paired with `KMeans` clustering, churn risk watchlist, New vs. Repeat revenue trends, and market-basket product bundles ranked by Lift.
- **Profitability Bridge & What-If Simulator:** P&L waterfall, SKU Revenue-vs-Margin quadrant (identifying *Margin Traps* vs. *Hidden Gems*), and interactive sliders for price, discount, marketing, restock budget, and invoice recovery.
- **4 Specialized AI Assistants + Floating Drawer:** `Vyapar Advisor`, `StockBot`, `CashGuard`, and `GrowthSpark` answer strictly from verified metrics with inline tables, source formulas, and follow-up chips.
- **Companies & Data Hub (Manual Entry + CSV Upload):** Create/edit/delete companies manually (with SKUs, costs, GST %, stock, lead times, and monthly OpEx), log individual INR sales entries, optionally generate starter history, or import/attach any POS/Tally/Excel `.csv` (accepts `₹`, `Rs.`, `INR`) with automatic cleaning and a Data Quality Report.

## Technical Details
- **Languages:** Python 3.12, TypeScript, SQL-style tabular analytics via pandas
- **Frameworks and Libraries:**
  - *Backend:* FastAPI, Uvicorn, pandas, NumPy, scikit-learn, statsmodels, Pydantic, httpx
  - *Frontend:* React 18, Vite 6, TypeScript, Tailwind CSS, Recharts, Lucide Icons
- **Database and Tools:** Local JSON persistence (`backend/data/user_companies.json`, gitignored) for manually added companies & sales + deterministic **Demo Client** showcase dataset (INR `₹`) + CSV upload & export pipelines

### System Architecture

```mermaid
flowchart LR
    CSV["Custom CSV Upload / 3 Synthetic Indian MSME Datasets"] --> ING["Ingestion & Data Quality Engine"]
    ING --> SEM["Deterministic Semantic KPI Engine (pandas / numpy)"]
    SEM --> ML1["Forecasting Backtester (ETS / Ridge / RandomForest)"]
    SEM --> ML2["Inventory Optimizer (Safety Stock & EOQ)"]
    SEM --> ML3["RFM + KMeans + Market Basket + IsolationForest"]
    SEM --> ML4["Working Capital & What-If Simulator"]
    ML1 & ML2 & ML3 & ML4 --> API["FastAPI REST Layer (/api/*)"]
    API --> LLM["Ask Vyapar (Offline Deterministic Router + Optional LLM Narration)"]
    API & LLM --> UI["React + Vite + Tailwind + Recharts Decision OS"]
```

## Data Analytics and AI
- **Dataset:** Ships with a single neutral **Demo Client (Sample MSME)** synthetic 18-month Indian dataset (`INR ₹`) featuring Indian festival demand spikes (Diwali, Navratri/Dussehra, Holi, Onam/Ganesh Chaturthi, Pongal, Wedding Season), weekend seasonality, monsoon dips, UPI/Cash/Card/Credit payment mixes, GST, supplier lead times, monthly operating expenses, and realistic overdue credit invoices. Also supports **manual company creation** (SKUs, OpEx, sales entries) and custom `.csv` upload.
- **Data Analysis:** Automated deduplication, date/currency coercion (`₹`, `Rs.`, `INR`), missing-value imputation, IQR outlier flagging, period-over-period KPI deltas, margin-quadrant segmentation, and receivables aging (`0–15`, `16–30`, `31–60`, `60+` days).
- **AI and Forecasting:**
  - *Demand Forecasting:* Out-of-sample holdout backtesting comparing **Holt-Winters (ETS)**, **Festival-Aware Ridge Regression**, **Random Forest Regressor**, and **Seasonal Naive**; automatically picks the lowest-MAPE winner and produces 90% confidence intervals. Observed Demo Client backtest winner: **Holt-Winters (ETS)** at **18.7% MAPE**.
  - *Anomaly Detection:* `IsolationForest` on daily revenue & order volume to detect abnormal spikes and dips.
  - *Customer Analytics:* RFM quintile scoring + `KMeans` behavioral clustering + association-rule Lift analysis for cross-sell bundles.
  - *Grounded Q&A:* Deterministic intent router strictly grounded in computed KPIs, with optional Gemini/OpenAI narration upgrade that prohibits inventing numbers.
- **Insights and Recommendations:** Quantified action cards (e.g., *reorder critical SKUs before stockout*, *recover 30+ day overdue invoices*, *clear dead/overstock capital*, *reprice Margin Trap SKUs*, *win back At-Risk loyal buyers*, *launch high-Lift cross-sell bundles*).

## Business Impact
- **Faster, Smarter Decisions:** Cuts weekly spreadsheet crunching down to a 2-minute daily briefing with exact `₹` impact estimates and transparent formulas.
- **Lower Working Capital Lock-up:** Balances safety stock and EOQ to reduce both lost sales from stockouts and cash trapped in slow-moving inventory, while flagging overdue credit invoices early.
- **Higher Profitability:** Surfaces Margin Trap SKUs and lets owners test pricing/discount changes before rolling them out.
- **Feasibility & Scalability:** Runs locally on modest hardware with zero paid API or ERP dependency. The modular FastAPI + semantic engine easily scales to multi-branch MSMEs, Tally/GST/Account Aggregator API connectors, and cloud Postgres/DuckDB storage.

## Installation and Setup

### Prerequisites
- Python 3.12+
- Node.js 20+ (LTS) & npm

### Installation
```bash
# 1. Backend setup
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# (macOS/Linux: source .venv/bin/activate)
pip install -r requirements.txt

# 2. Frontend setup
cd ../frontend
npm install
```

### Run
Start both servers (in separate terminals):
```bash
# Terminal 1 — FastAPI backend (http://127.0.0.1:8000)
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000

# Terminal 2 — React Vite frontend (http://127.0.0.1:5173)
cd frontend
npm run dev
```

*(On Windows, you can also double-click `start.bat` at the project root.)*

**Configuration & Sample Data Notes:**
- No API keys or `.env` secrets are required—VyaparPulse runs 100% offline using its pre-loaded synthetic datasets and deterministic grounded Q&A engine.
- To test custom data ingestion, open the **Data Hub** tab, download the sample CSV template (or use your own POS/Excel CSV), verify auto-mapped columns, and import.
- Optional: To enable richer LLM narrative phrasing inside **Ask Vyapar**, click **AI Key Settings** in the sidebar and paste your own Gemini or OpenAI key at runtime (kept strictly in browser memory; never saved to disk or committed). See `.env.example`.

## Screenshots

![Dashboard](screenshots/dashboard.png)
*VyaparPulse Overview dashboard showing INR KPIs, Revenue & Gross Profit trend, MSME Health Score, and explainable Priority Action Recommendations.*

![Key Feature](screenshots/feature.png)
*Key predictive and decision-intelligence modules including Festival-Aware Demand Forecasting, Inventory & Receivables Aging, What-If Simulation, and grounded Ask Vyapar AI.*

## Project Demo
[Watch the VyaparPulse Demo Video (MP4 — 1280×720 HD)](demo/vyaparpulse_demo.mp4)

*Walkthrough showcasing the Demo Client overview, Explainable Priority Actions, Festival-Aware Demand Forecasting, Inventory EOQ & Receivables Aging, Customer RFM & Cross-Sell Bundles, Interactive What-If Simulator, 4 Specialized Offline AI Assistants, and Manual Company Creation / CSV Data Hub.*

**External Link (YouTube / Drive, optional):** `[Add external video link here if uploaded]`

## Team Contributions
- **Najaah Kappil (Team Leader):** Project leadership, architecture & coordination
- **Sabith Ali C (Member):** Development & implementation
- **Vyshnav V (Member):** Development & analytics
- **Nagalekshmi T K (Member):** Research, testing & documentation

---
Built at the KLWIC Business Analytics Hackathon.
