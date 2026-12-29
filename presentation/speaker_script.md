# VyaparPulse — 5-Minute Presentation Script (TEAM ZERO)

**Team:** TEAM ZERO — Adi Shankara Institute of Engineering and Technology  
**Members:** Najaah Kappil (Team Leader), Sabith Ali C, Vyshnav V, Nagalekshmi T K  
**Deck:** Open [vyaparpulse_deck.html](vyaparpulse_deck.html) in Chrome/Edge → press **`F`** for fullscreen, **`→`** to advance, **`N`** to toggle speaker notes.  
**Total Duration:** `5:00` (300 seconds)

---

### Slide 1 — Title Slide (`0:00 – 0:20`, 20s) · *Najaah Kappil (Team Leader)*
> "Good morning/afternoon judges! We are **TEAM ZERO** from Adi Shankara Institute of Engineering and Technology. Today we're presenting **VyaparPulse**—an AI-enabled Decision Intelligence OS that helps Indian MSMEs shift from gut-feel operations to verified, INR-quantified data-driven decisions."

---

### Slide 2 — The Problem (`0:20 – 0:55`, 35s) · *Najaah Kappil (Team Leader)*
> "India has over **10.4 crore MSMEs** on Udyam contributing roughly **31% of GDP** and **48%+ of exports**—yet **over 99% are micro-enterprises** without analysts or ERPs.
> Three problems hurt them every single day:
> First, **nearly 40% of MSME invoices go unpaid beyond 30 days**, tightening cash flow inside a **₹30 lakh crore credit gap**.
> Second, guesswork inventory causes either stockouts that lose customers or dead stock that traps capital.
> Third, traditional BI tools show a wall of charts—leaving busy owners still guessing what to do today."

---

### Slide 3 — Our Solution (`0:55 – 1:25`, 30s) · *Sabith Ali C*
> "VyaparPulse is built to be **action-first, not chart-first**.
> Every recommendation is quantified in **Indian Rupees (₹)**, ranked by impact, and includes a **'Show how computed'** drawer displaying the exact formula—zero black-box guesses.
> It ships with a neutral **Demo Client**, lets any business **manually add companies, products, expenses, and daily sales**, or simply drag-and-drop a **custom CSV**—working **100% offline** with no API keys required."

---

### Slide 4 — System Architecture (`1:25 – 1:55`, 30s) · *Sabith Ali C*
> "Under the hood, everything flows through a **5-stage pipeline**:
> Data enters from our Demo Client, manual entries, or CSV uploads. Our cleaning engine automatically maps columns, parses `₹`, `Rs.`, and `INR` formats, removes duplicates, and flags outliers.
> Next, a **deterministic Python semantic engine** computes all KPIs, forecasts, EOQ inventory, RFM segments, and anomalies—exposed through **FastAPI** to our **4 offline AI Assistants** and **React + Vite + Recharts** dark-glass UI. Because AI never guesses raw math, there are **zero hallucinations**."

---

### Slide 5 — Predictive Analytics & Verified ML Results (`1:55 – 2:35`, 40s) · *Vyshnav V*
> "On our Demo Client, VyaparPulse tracks **₹1.52 Cr** in 6-month revenue, a **62/100 Health Score**, **180 customers**, and **7 cross-sell bundles**.
> For demand forecasting, we never rely on a single hardcoded model. We **automatically backtest 4 models**—**Holt-Winters ETS**, **Festival-Aware Ridge ML**, **Random Forest**, and **Seasonal Naive**—on an out-of-sample holdout window, pick the lowest-MAPE winner (**Holt-Winters ETS at 18.7% MAPE** on the Demo Client), and project **30, 60, or 90 days with 90% confidence bands**.
> We also run `IsolationForest` for daily anomaly detection, **RFM + KMeans** for customer clustering, and **market-basket Lift** for combo bundles."

---

### Slide 6 — Inventory, Cash Flow & What-If (`2:35 – 3:05`, 30s) · *Vyshnav V*
> "To solve real MSME working-capital pain, our Inventory Optimizer classifies every SKU using safety stock and EOQ—on our Demo Client it spots **10 Critical**, **1 Reorder Soon**, **2 Dead Stock**, and **1 Overstock** item—and exports a vendor-ready **Purchase Order CSV** in one click.
> Our Receivables panel tracks **₹21.90 L overdue** (**₹20.54 L aged 30+ days**) with an AA-style **Credit-Readiness Score of 43/100**.
> And our **5-slider What-If Simulator** lets owners preview price, discount, marketing, restock, and collection changes before spending a single rupee."

---

### Slide 7 — 4 Specialized AI Assistants (`3:05 – 3:35`, 30s) · *Nagalekshmi T K*
> "Non-technical owners shouldn't have to dig through filters. We built **4 specialized AI Assistants**—available in a dedicated tab AND as a **floating button on every page**:
> **Vyapar Advisor** for overall health, **StockBot** for reorders and dead stock, **CashGuard** for overdue invoices, and **GrowthSpark** for forecasts, bundles, and churn.
> By default they run **100% offline deterministically**, returning metric pills, inline tables, and source formulas—with an optional Gemini or OpenAI key slot purely to polish phrasing."

---

### Slide 8 — Live Demo Showcase (`3:35 – 4:15`, 40s) · *Nagalekshmi T K*
> *(Switch to live app at `http://127.0.0.1:5173` OR play `demo/vyaparpulse_demo.mp4`)*
> "Here is VyaparPulse live in our Relay-inspired **Midnight Obsidian & Electric Cyan** UI.
> Starting from the **Showcase Landing**, click **Explore Demo Client** → expand **'Show how computed'** on Overview → open **Forecast** for the 90% confidence band → check **Inventory & Cash** and **Export PO CSV** → drag a slider in **What-If** → open the **Floating AI Assistant** and ask **StockBot** → and finish on **+ Add Company** to show how any MSME can onboard in seconds."

---

### Slide 9 — Business Impact & Scalability (`4:15 – 4:40`, 25s) · *Najaah Kappil (Team Leader)*
> "VyaparPulse cuts hours of spreadsheet work into a **2-minute daily briefing**, frees cash trapped in dead stock and late invoices, and runs on any modest laptop with **zero ERP or API costs**.
> Next, it easily scales with live **Tally/GST/Account Aggregator APIs**, **WhatsApp stockout & UPI payment alerts**, and **cloud multi-branch storage with regional languages**."

---

### Slide 10 — Thank You & Q&A (`4:40 – 5:00`, 20s) · *All / Najaah Kappil*
> "Our complete source code, KLWIC-compliant README, screenshots, and HD demo video are live on GitHub at **github.com/frankoo-alt/vyaparpulse**.
> Thank you—we'd love to take your questions and test any question live in the app!"

---

### Quick Presentation Tips
* **Print to PDF:** Open `vyaparpulse_deck.html` in Chrome → `Ctrl+P` → **Save as PDF** (Landscape, Background graphics ON) if organizers ask for a PDF deck.
* **Backup:** If live Wi-Fi fails, **everything in VyaparPulse runs 100% offline**—just launch `start.bat` beforehand, or play `demo/vyaparpulse_demo.mp4`.
* **Judge Q&A cheat-sheet:**
  * *"Where did the data come from?"* → Deterministic synthetic 18-month Indian MSME Demo Client + supports real custom CSVs and manual entry.
  * *"How do you avoid AI hallucinations?"* → Deterministic Python semantic layer computes every number before the assistant replies; optional LLM only polishes wording.
  * *"How did you test accuracy?"* → 30-day out-of-sample holdout backtest across 4 models, picking lowest MAPE automatically.
