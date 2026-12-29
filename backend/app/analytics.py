"""Deterministic Semantic KPI, Forecasting, Inventory, RFM, Cash-Flow & What-If Engine."""

from __future__ import annotations

from datetime import date, timedelta
from typing import Dict, List, Optional, Tuple

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.ensemble import IsolationForest, RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.preprocessing import StandardScaler
from statsmodels.tsa.holtwinters import ExponentialSmoothing

from .data_generator import festival_multiplier


def fmt_inr(val: float) -> str:
    """Format INR in concise Indian numbering (Cr / L / full)."""
    sign = "-" if val < 0 else ""
    av = abs(float(val))
    if av >= 1e7:
        return f"{sign}₹{av / 1e7:.2f} Cr"
    if av >= 1e5:
        return f"{sign}₹{av / 1e5:.2f} L"
    return f"{sign}₹{av:,.0f}"


def _filter_period(tx: pd.DataFrame, days: Optional[int]) -> Tuple[pd.DataFrame, pd.DataFrame, pd.Timestamp, pd.Timestamp]:
    df = tx.copy()
    if len(df) == 0:
        today = pd.Timestamp.today().normalize()
        return df, df, today, today
    df["dt"] = pd.to_datetime(df["date"])
    max_dt = df["dt"].max()
    min_dt = df["dt"].min()
    if days is None or days <= 0 or (max_dt - min_dt).days < days:
        cur = df
        mid = min_dt + (max_dt - min_dt) / 2
        prev = df[df["dt"] < mid]
        start_dt = min_dt
    else:
        start_dt = max_dt - pd.Timedelta(days=days - 1)
        prev_start = start_dt - pd.Timedelta(days=days)
        cur = df[df["dt"] >= start_dt]
        prev = df[(df["dt"] >= prev_start) & (df["dt"] < start_dt)]
    return cur, prev, start_dt, max_dt


def _pct_delta(cur: float, prev: float) -> float:
    if prev == 0:
        return 0.0
    return round((cur - prev) / abs(prev) * 100.0, 1)


def _safe_float(v: float, ndigits: int = 2) -> float:
    if np.isnan(v) or np.isinf(v):
        return 0.0
    return round(float(v), ndigits)


def compute_kpis_and_overview(dataset: Dict, days: Optional[int] = 180) -> Dict:
    tx = dataset["transactions"]
    inv = dataset["inventory"]
    exp = dataset["expenses"]
    if len(tx) == 0:
        today = date.today().isoformat()
        inv_res = compute_inventory_analysis(dataset)
        return {
            "profile": dataset["profile"],
            "data_quality": dataset["data_quality"],
            "period": {"days": days, "start": today, "end": today},
            "kpis": {
                "revenue": 0, "revenue_delta": 0, "gross_profit": 0, "gross_profit_delta": 0,
                "gross_margin_pct": 0, "margin_delta": 0, "net_profit_est": 0, "net_margin_pct": 0,
                "opex": float(exp["amount"].sum()) if len(exp) else 0,
                "orders": 0, "orders_delta": 0, "aov": 0, "aov_delta": 0, "repeat_rate_pct": 0,
                "overdue_receivables": 0, "total_receivables": 0,
                "stockout_risk_count": inv_res["summary"]["stockout_risk_count"],
                "cash_locked_inventory": inv_res["summary"]["dead_stock_value"] + inv_res["summary"]["overstock_value"],
                "health_score": 50,
                "health_breakdown": {"profitability": 12.5, "growth": 10.0, "inventory": 12.5, "cash_flow": 15.0},
            },
            "revenue_series": [], "categories": [], "payment_modes": [],
            "top_skus": [], "low_margin_skus": [], "anomalies": [],
            "actions": [
                {
                    "id": "rec-onboard",
                    "priority": "High",
                    "category": "Setup",
                    "title": "Add sales entries or upload a CSV to unlock analytics",
                    "detail": f"{dataset['profile']['name']} has {len(inv)} SKUs saved. Log sales entries manually or upload a CSV in Data Hub.",
                    "impact_label": "Activate Forecasting & AI",
                    "impact_value": 1,
                    "cta": "Open Data Hub",
                    "target_tab": "data",
                    "how_computed": "Triggered when a manually created company has 0 sales transactions.",
                }
            ],
        }
    cur, prev, start_dt, max_dt = _filter_period(tx, days)

    rev = float(cur["revenue"].sum())
    prev_rev = float(prev["revenue"].sum())
    cogs = float(cur["cogs"].sum())
    gp = rev - cogs
    prev_gp = float(prev["profit"].sum())
    margin_pct = (gp / rev * 100.0) if rev else 0.0
    prev_margin = (prev_gp / prev_rev * 100.0) if prev_rev else 0.0

    orders = int(cur["order_id"].nunique())
    prev_orders = int(prev["order_id"].nunique())
    aov = rev / orders if orders else 0.0
    prev_aov = prev_rev / prev_orders if prev_orders else 0.0

    # Expenses for matching months
    cur_months = set(cur["dt"].dt.to_period("M").astype(str).unique())
    prev_months = set(prev["dt"].dt.to_period("M").astype(str).unique())
    opex = float(exp[exp["month"].isin(cur_months)]["amount"].sum()) if len(exp) else 0.0
    prev_opex = float(exp[exp["month"].isin(prev_months)]["amount"].sum()) if len(exp) else 0.0
    net_profit = gp - opex
    net_margin_pct = (net_profit / rev * 100.0) if rev else 0.0

    # Repeat customer rate
    cust_orders = cur.groupby("customer_id")["order_id"].nunique()
    repeat_rate = float((cust_orders >= 2).mean() * 100.0) if len(cust_orders) else 0.0

    # Working capital / overdue receivables (from entire ledger of unpaid invoices)
    all_tx = tx.copy()
    all_tx["dt"] = pd.to_datetime(all_tx["date"])
    unpaid = all_tx[all_tx["payment_status"].isin(["Overdue", "Pending"])]
    overdue = all_tx[all_tx["payment_status"] == "Overdue"]
    total_receivables = float(unpaid["revenue"].sum())
    overdue_amt = float(overdue["revenue"].sum())

    # Inventory health metrics
    inv_df = compute_inventory_analysis(dataset)
    stockout_risk_count = inv_df["summary"]["stockout_risk_count"]
    dead_stock_value = inv_df["summary"]["dead_stock_value"]
    overstock_value = inv_df["summary"]["overstock_value"]

    # Composite Business Health Score (0-100)
    margin_score = min(30, max(5, margin_pct * 0.9))
    growth_delta = _pct_delta(rev, prev_rev)
    growth_score = min(20, max(2, 10 + growth_delta * 0.4))
    inv_penalty = min(20, stockout_risk_count * 2.5 + (dead_stock_value / max(rev, 1)) * 45)
    inv_score = max(4, 25 - inv_penalty)
    rec_ratio = overdue_amt / max(rev, 1)
    cash_score = max(3, 25 - rec_ratio * 80)
    health_score = int(round(min(98, max(28, margin_score + growth_score + inv_score + cash_score))))

    # Time series (weekly for clean chart readability on long windows, daily on <=90d)
    cur = cur.copy()
    if days is not None and days <= 90:
        cur["bucket"] = cur["dt"].dt.strftime("%Y-%m-%d")
        ts_df = (
            cur.groupby("bucket", as_index=False)
            .agg(revenue=("revenue", "sum"), profit=("profit", "sum"), orders=("order_id", "nunique"))
            .sort_values("bucket")
        )
    else:
        cur["bucket"] = cur["dt"].dt.to_period("W").apply(lambda p: p.start_time.strftime("%Y-%m-%d"))
        ts_df = (
            cur.groupby("bucket", as_index=False)
            .agg(revenue=("revenue", "sum"), profit=("profit", "sum"), orders=("order_id", "nunique"), active_days=("date", "nunique"))
            .sort_values("bucket")
        )
        # Drop partial leading/trailing weeks so chart doesn't show artificial edge cliffs
        if len(ts_df) > 4:
            ts_df = ts_df[ts_df["active_days"] >= 6].reset_index(drop=True)
    # Anomaly detection on daily revenue using IsolationForest
    daily = cur.groupby("date", as_index=False).agg(revenue=("revenue", "sum"), discount=("discount_pct", "mean"), orders=("order_id", "nunique"))
    anomalies = []
    if len(daily) >= 14:
        iso = IsolationForest(contamination=0.05, random_state=42)
        feats = daily[["revenue", "orders"]].fillna(0)
        preds = iso.fit_predict(feats)
        mean_r = float(daily["revenue"].mean())
        for _, row in daily[preds == -1].iterrows():
            kind = "Spike" if row["revenue"] > mean_r else "Drop"
            anomalies.append({
                "date": str(row["date"]),
                "revenue": round(float(row["revenue"]), 0),
                "expected": round(mean_r, 0),
                "pct_diff": round((float(row["revenue"]) - mean_r) / max(mean_r, 1) * 100.0, 1),
                "type": kind,
                "reason": (
                    f"Promo/festive surge (avg discount {row['discount']:.1f}%)"
                    if kind == "Spike"
                    else "Unusually low order volume — check stockouts or local disruption"
                ),
            })
        anomalies = sorted(anomalies, key=lambda x: abs(x["pct_diff"]), reverse=True)[:6]

    # Category breakdown
    cat_df = (
        cur.groupby("category", as_index=False)
        .agg(revenue=("revenue", "sum"), profit=("profit", "sum"), units=("quantity", "sum"))
        .sort_values("revenue", ascending=False)
    )
    cat_df["margin_pct"] = (cat_df["profit"] / cat_df["revenue"].replace(0, np.nan) * 100.0).fillna(0).round(1)

    # Payment mode mix
    pay_df = (
        cur.groupby("payment_mode", as_index=False)
        .agg(revenue=("revenue", "sum"), orders=("order_id", "nunique"))
        .sort_values("revenue", ascending=False)
    )

    # Top & Bottom SKUs
    sku_df = (
        cur.groupby(["sku", "product_name", "category"], as_index=False)
        .agg(revenue=("revenue", "sum"), profit=("profit", "sum"), units=("quantity", "sum"), avg_discount=("discount_pct", "mean"))
    )
    sku_df["margin_pct"] = (sku_df["profit"] / sku_df["revenue"].replace(0, np.nan) * 100.0).fillna(0).round(1)
    top_skus = sku_df.sort_values("revenue", ascending=False).head(8).round(1).to_dict(orient="records")
    bottom_margin_skus = sku_df.sort_values("margin_pct", ascending=True).head(6).round(1).to_dict(orient="records")

    # Priority Action Cards
    actions = generate_recommendations(dataset, days)

    return {
        "profile": dataset["profile"],
        "data_quality": dataset["data_quality"],
        "period": {
            "days": days,
            "start": start_dt.strftime("%Y-%m-%d"),
            "end": max_dt.strftime("%Y-%m-%d"),
        },
        "kpis": {
            "revenue": _safe_float(rev, 0),
            "revenue_delta": _pct_delta(rev, prev_rev),
            "gross_profit": _safe_float(gp, 0),
            "gross_profit_delta": _pct_delta(gp, prev_gp),
            "gross_margin_pct": _safe_float(margin_pct, 1),
            "margin_delta": round(margin_pct - prev_margin, 1),
            "net_profit_est": _safe_float(net_profit, 0),
            "net_margin_pct": _safe_float(net_margin_pct, 1),
            "opex": _safe_float(opex, 0),
            "orders": orders,
            "orders_delta": _pct_delta(orders, prev_orders),
            "aov": _safe_float(aov, 0),
            "aov_delta": _pct_delta(aov, prev_aov),
            "repeat_rate_pct": _safe_float(repeat_rate, 1),
            "overdue_receivables": _safe_float(overdue_amt, 0),
            "total_receivables": _safe_float(total_receivables, 0),
            "stockout_risk_count": stockout_risk_count,
            "cash_locked_inventory": _safe_float(dead_stock_value + overstock_value, 0),
            "health_score": health_score,
            "health_breakdown": {
                "profitability": round(margin_score, 1),
                "growth": round(growth_score, 1),
                "inventory": round(inv_score, 1),
                "cash_flow": round(cash_score, 1),
            },
        },
        "revenue_series": [
            {
                "date": r["bucket"],
                "revenue": round(float(r["revenue"]), 0),
                "profit": round(float(r["profit"]), 0),
                "orders": int(r["orders"]),
            }
            for _, r in ts_df.iterrows()
        ],
        "categories": cat_df.round(1).to_dict(orient="records"),
        "payment_modes": pay_df.round(1).to_dict(orient="records"),
        "top_skus": top_skus,
        "low_margin_skus": bottom_margin_skus,
        "anomalies": anomalies,
        "actions": actions[:6],
    }


def _build_date_features(dates: pd.DatetimeIndex, start_ref: pd.Timestamp, sens: float) -> np.ndarray:
    t = (dates - start_ref).days.to_numpy(dtype=float)
    dow = dates.dayofweek.to_numpy(dtype=float)
    month = dates.month.to_numpy(dtype=float)
    fest = np.array([festival_multiplier(d.date(), sens)[0] - 1.0 for d in dates], dtype=float)
    return np.column_stack([
        t,
        np.sin(2 * np.pi * dow / 7.0),
        np.cos(2 * np.pi * dow / 7.0),
        (dow >= 5).astype(float),
        np.sin(2 * np.pi * month / 12.0),
        np.cos(2 * np.pi * month / 12.0),
        fest,
    ])


def compute_forecast(
    dataset: Dict,
    horizon: int = 30,
    category: Optional[str] = None,
    sku: Optional[str] = None,
) -> Dict:
    tx = dataset["transactions"].copy()
    tx["dt"] = pd.to_datetime(tx["date"])
    if sku and sku != "ALL":
        tx = tx[tx["sku"] == sku]
    elif category and category != "ALL":
        tx = tx[tx["category"] == category]

    if len(tx) < 10:
        return {"error": "Not enough data points for the selected filter."}

    daily = tx.groupby("dt", as_index=False).agg(revenue=("revenue", "sum"), units=("quantity", "sum"))
    full_idx = pd.date_range(daily["dt"].min(), daily["dt"].max(), freq="D")
    series_df = daily.set_index("dt").reindex(full_idx, fill_value=0.0)
    y = series_df["revenue"].to_numpy(dtype=float)
    n = len(y)

    # Holdout backtest size
    test_size = min(30, max(7, n // 6))
    train_y = y[:-test_size]
    test_y = y[-test_size:]
    train_idx = full_idx[:-test_size]
    test_idx = full_idx[-test_size:]
    start_ref = full_idx[0]
    sens_map = {"demo": 0.95, "demo-cafe": 0.65, "demo-pharmacy": 0.22}
    sens = sens_map.get(dataset["profile"]["id"], 0.75)

    def metrics(actual: np.ndarray, pred: np.ndarray) -> Dict[str, float]:
        pred = np.maximum(pred, 0.0)
        mae = float(np.mean(np.abs(actual - pred)))
        rmse = float(np.sqrt(np.mean((actual - pred) ** 2)))
        mask = actual > 10.0
        mape = float(np.mean(np.abs((actual[mask] - pred[mask]) / actual[mask])) * 100.0) if mask.any() else 0.0
        return {"mape": round(mape, 1), "rmse": round(rmse, 0), "mae": round(mae, 0)}

    # 1. Seasonal Naive (same day last week)
    def run_snaive(hist: np.ndarray, steps: int) -> np.ndarray:
        if len(hist) >= 7:
            pat = hist[-7:]
            return np.array([pat[i % 7] for i in range(steps)], dtype=float)
        return np.full(steps, float(np.mean(hist)))

    # 2. Holt-Winters Exponential Smoothing
    def run_hw(hist: np.ndarray, steps: int) -> np.ndarray:
        try:
            if len(hist) >= 28:
                model = ExponentialSmoothing(
                    hist,
                    trend="add",
                    seasonal="add",
                    seasonal_periods=7,
                    initialization_method="estimated",
                ).fit(optimized=True)
                return np.maximum(model.forecast(steps), 0.0)
            model = ExponentialSmoothing(hist, trend="add", initialization_method="estimated").fit()
            return np.maximum(model.forecast(steps), 0.0)
        except Exception:
            return run_snaive(hist, steps)

    # 3. ML Feature Model (Ridge + Seasonality + Festival Calendar)
    X_train = _build_date_features(train_idx, start_ref, sens)
    X_test = _build_date_features(test_idx, start_ref, sens)
    scaler = StandardScaler()
    X_tr_s = scaler.fit_transform(X_train)
    X_te_s = scaler.transform(X_test)
    ridge = Ridge(alpha=3.0)
    ridge.fit(X_tr_s, train_y)
    pred_ridge = np.maximum(ridge.predict(X_te_s), 0.0)

    # 4. Random Forest Regressor (non-linear interactions)
    rf = RandomForestRegressor(n_estimators=100, max_depth=8, random_state=42)
    rf.fit(X_train, train_y)
    pred_rf = np.maximum(rf.predict(X_test), 0.0)

    pred_snaive = run_snaive(train_y, test_size)
    pred_hw = run_hw(train_y, test_size)

    model_scores = [
        {"name": "Holt-Winters (ETS)", "id": "hw", **metrics(test_y, pred_hw), "desc": "Additive trend + weekly seasonality"},
        {"name": "Festival-Aware Ridge ML", "id": "ridge", **metrics(test_y, pred_ridge), "desc": "Trend + cyclic calendar + Indian festival features"},
        {"name": "Random Forest Regressor", "id": "rf", **metrics(test_y, pred_rf), "desc": "Non-linear tree ensemble on calendar & festival signals"},
        {"name": "Seasonal Naive Baseline", "id": "snaive", **metrics(test_y, pred_snaive), "desc": "Repeats prior 7-day demand benchmark"},
    ]
    model_scores_sorted = sorted(model_scores, key=lambda m: (m["mape"], m["rmse"]))
    winner = model_scores_sorted[0]

    # Refit winner on full history for future forecast
    future_idx = pd.date_range(full_idx[-1] + pd.Timedelta(days=1), periods=horizon, freq="D")
    X_full = _build_date_features(full_idx, start_ref, sens)
    X_fut = _build_date_features(future_idx, start_ref, sens)

    if winner["id"] == "hw":
        fut_pred = run_hw(y, horizon)
        resid_std = float(np.std(test_y - pred_hw))
    elif winner["id"] == "ridge":
        sc_f = StandardScaler()
        rm_f = Ridge(alpha=3.0).fit(sc_f.fit_transform(X_full), y)
        fut_pred = np.maximum(rm_f.predict(sc_f.transform(X_fut)), 0.0)
        resid_std = float(np.std(test_y - pred_ridge))
    elif winner["id"] == "rf":
        rf_f = RandomForestRegressor(n_estimators=120, max_depth=8, random_state=42).fit(X_full, y)
        fut_pred = np.maximum(rf_f.predict(X_fut), 0.0)
        resid_std = float(np.std(test_y - pred_rf))
    else:
        fut_pred = run_snaive(y, horizon)
        resid_std = float(np.std(test_y - pred_snaive))

    # Expanding 90% confidence interval
    spread = np.array([1.645 * resid_std * (1.0 + 0.008 * i) for i in range(horizon)])
    lower = np.maximum(0.0, fut_pred - spread)
    upper = fut_pred + spread

    # Historical window shown in chart (last 90 days)
    hist_show = min(90, n)
    hist_series = [
        {
            "date": full_idx[-hist_show + i].strftime("%Y-%m-%d"),
            "actual": round(float(y[-hist_show + i]), 0),
            "forecast": None,
            "lower": None,
            "upper": None,
            "festival": festival_multiplier(full_idx[-hist_show + i].date(), sens)[1],
        }
        for i in range(hist_show)
    ]
    fut_series = [
        {
            "date": future_idx[i].strftime("%Y-%m-%d"),
            "actual": None,
            "forecast": round(float(fut_pred[i]), 0),
            "lower": round(float(lower[i]), 0),
            "upper": round(float(upper[i]), 0),
            "festival": festival_multiplier(future_idx[i].date(), sens)[1],
        }
        for i in range(horizon)
    ]

    proj_total = float(np.sum(fut_pred))
    last_same_span = float(np.sum(y[-min(horizon, n):]))
    growth_vs_recent = _pct_delta(proj_total, last_same_span)

    # Festival lift stats from historical data
    fest_rows = dataset["transactions"]
    fest_active = fest_rows[fest_rows["festival"] != ""]
    non_fest = fest_rows[fest_rows["festival"] == ""]
    fest_daily = float(fest_active.groupby("date")["revenue"].sum().mean()) if len(fest_active) else 0.0
    reg_daily = float(non_fest.groupby("date")["revenue"].sum().mean()) if len(non_fest) else 1.0
    fest_lift_pct = round((fest_daily - reg_daily) / max(reg_daily, 1.0) * 100.0, 1) if fest_daily else 0.0

    # Available filters
    all_cats = sorted(dataset["transactions"]["category"].unique().tolist())
    all_skus = (
        dataset["transactions"][["sku", "product_name", "category"]]
        .drop_duplicates()
        .sort_values("product_name")
        .to_dict(orient="records")
    )

    return {
        "horizon": horizon,
        "filter": {"category": category or "ALL", "sku": sku or "ALL"},
        "winner_model": winner,
        "model_comparison": model_scores_sorted,
        "summary": {
            "projected_revenue": round(proj_total, 0),
            "projected_daily_avg": round(proj_total / horizon, 0),
            "recent_period_revenue": round(last_same_span, 0),
            "growth_vs_recent_pct": growth_vs_recent,
            "best_mape": winner["mape"],
            "festival_lift_pct": fest_lift_pct,
        },
        "series": hist_series + fut_series,
        "explainability": (
            f"Evaluated 4 models on a {test_size}-day out-of-sample holdout window. "
            f"{winner['name']} achieved the lowest error (MAPE {winner['mape']}%, RMSE {fmt_inr(winner['rmse'])}) "
            f"and was refit on all {n} days of history to forecast the next {horizon} days with 90% confidence bands."
        ),
        "available_categories": all_cats,
        "available_skus": all_skus,
    }


def compute_inventory_analysis(dataset: Dict) -> Dict:
    tx = dataset["transactions"].copy()
    inv = dataset["inventory"].copy()
    if len(tx) == 0:
        items = []
        tot_val = 0.0
        for _, r in inv.iterrows():
            st = int(r.get("current_stock", 0))
            uc = float(r.get("unit_cost", 0))
            val = st * uc
            tot_val += val
            items.append({
                "sku": r["sku"], "product_name": r["product_name"], "category": r["category"],
                "supplier": str(r.get("supplier", "Primary Vendor")), "current_stock": st,
                "daily_velocity": 0.0, "lead_time_days": int(r.get("lead_time_days", 7)),
                "days_of_cover": 999.0, "safety_stock": 0, "reorder_point": 0, "eoq": 0,
                "recommended_order_qty": 0, "unit_cost": round(uc, 0),
                "unit_price": round(float(r.get("unit_price", 0)), 0),
                "inventory_value": round(val, 0), "est_po_cost": 0, "status": "Healthy",
            })
        return {
            "summary": {
                "total_skus": len(items), "total_inventory_value": round(tot_val, 0),
                "stockout_risk_count": 0, "potential_lost_sales": 0,
                "overstock_value": 0, "dead_stock_value": 0, "suggested_po_total": 0,
            },
            "items": items,
            "receivables": {
                "total_receivables": 0, "overdue_30_plus": 0, "overdue_share_pct": 0,
                "dso_days": 0, "credit_readiness_score": 85, "receivable_to_revenue_pct": 0,
                "aging_buckets": [
                    {"bucket": b, "count": 0, "amount": 0}
                    for b in ("0–15 days", "16–30 days", "31–60 days", "60+ days")
                ],
                "top_overdue_invoices": [],
            },
        }
    tx["dt"] = pd.to_datetime(tx["date"])
    max_dt = tx["dt"].max()
    recent_90 = tx[tx["dt"] >= max_dt - pd.Timedelta(days=89)]
    span_days = max(1, min(90, (max_dt - recent_90["dt"].min()).days + 1))

    vel = recent_90.groupby("sku", as_index=False).agg(
        qty_90d=("quantity", "sum"),
        rev_90d=("revenue", "sum"),
        profit_90d=("profit", "sum"),
    )
    daily_std = (
        recent_90.groupby(["sku", "date"])["quantity"]
        .sum()
        .reset_index()
        .groupby("sku")["quantity"]
        .std()
        .fillna(0.5)
        .reset_index()
        .rename(columns={"quantity": "demand_std"})
    )

    merged = inv.merge(vel, on="sku", how="left").merge(daily_std, on="sku", how="left")
    merged[["qty_90d", "rev_90d", "profit_90d"]] = merged[["qty_90d", "rev_90d", "profit_90d"]].fillna(0.0)
    merged["demand_std"] = merged["demand_std"].fillna(0.5)

    rows = []
    stockout_count = 0
    overstock_val = 0.0
    dead_val = 0.0
    total_inv_val = 0.0
    total_reorder_cost = 0.0
    potential_lost_sales = 0.0

    for _, r in merged.iterrows():
        daily_v = float(r["qty_90d"]) / span_days
        stock = int(r["current_stock"])
        lead = int(r["lead_time_days"])
        u_cost = float(r["unit_cost"])
        u_price = float(r["unit_price"])
        inv_value = stock * u_cost
        total_inv_val += inv_value

        # Safety stock (95% service level, z=1.65)
        safety_stock = max(2.0, 1.65 * float(r["demand_std"]) * np.sqrt(lead))
        rop = int(np.ceil(daily_v * lead + safety_stock))
        days_cover = round(stock / daily_v, 1) if daily_v > 0.02 else 999.0

        # EOQ (annualized demand, fixed ordering cost ₹650, holding cost 22% of unit cost)
        annual_d = max(1.0, daily_v * 365.0)
        holding = max(10.0, u_cost * 0.22)
        eoq = int(max(10, np.ceil(np.sqrt(2.0 * annual_d * 650.0 / holding))))

        # Status classification
        if days_cover <= lead * 1.15:
            status = "Critical"
            stockout_count += 1
            shortfall_days = max(1.0, lead * 1.6 - days_cover)
            potential_lost_sales += shortfall_days * daily_v * u_price
            reorder_qty = max(eoq, int(np.ceil(rop + daily_v * 21 - stock)))
        elif stock < rop:
            status = "Reorder Soon"
            stockout_count += 1
            reorder_qty = max(eoq, int(np.ceil(rop + daily_v * 14 - stock)))
        elif days_cover > 130 or daily_v < 0.12:
            status = "Dead Stock"
            dead_val += inv_value
            reorder_qty = 0
        elif days_cover > 75:
            status = "Overstock"
            excess_units = max(0.0, stock - daily_v * 45.0)
            overstock_val += excess_units * u_cost
            reorder_qty = 0
        else:
            status = "Healthy"
            reorder_qty = 0

        est_po_cost = round(reorder_qty * u_cost, 0)
        if reorder_qty > 0:
            total_reorder_cost += est_po_cost

        rows.append({
            "sku": r["sku"],
            "product_name": r["product_name"],
            "category": r["category"],
            "supplier": str(r.get("supplier", "Primary Vendor")),
            "current_stock": stock,
            "daily_velocity": round(daily_v, 2),
            "lead_time_days": lead,
            "days_of_cover": days_cover,
            "safety_stock": int(np.ceil(safety_stock)),
            "reorder_point": rop,
            "eoq": eoq,
            "recommended_order_qty": reorder_qty,
            "unit_cost": round(u_cost, 0),
            "unit_price": round(u_price, 0),
            "inventory_value": round(inv_value, 0),
            "est_po_cost": est_po_cost,
            "status": status,
        })

    priority_order = {"Critical": 0, "Reorder Soon": 1, "Dead Stock": 2, "Overstock": 3, "Healthy": 4}
    rows.sort(key=lambda x: (priority_order.get(x["status"], 5), x["days_of_cover"]))

    return {
        "summary": {
            "total_skus": len(rows),
            "total_inventory_value": round(total_inv_val, 0),
            "stockout_risk_count": stockout_count,
            "potential_lost_sales": round(potential_lost_sales, 0),
            "overstock_value": round(overstock_val, 0),
            "dead_stock_value": round(dead_val, 0),
            "suggested_po_total": round(total_reorder_cost, 0),
        },
        "items": rows,
        "receivables": compute_receivables_analysis(dataset),
    }


def compute_receivables_analysis(dataset: Dict) -> Dict:
    tx = dataset["transactions"].copy()
    tx["dt"] = pd.to_datetime(tx["date"])
    max_dt = tx["dt"].max()
    tx["due_dt"] = pd.to_datetime(tx["due_date"], errors="coerce").fillna(tx["dt"])
    tx["age_days"] = (max_dt - tx["dt"]).dt.days.clip(lower=0)

    unpaid = tx[tx["payment_status"].isin(["Overdue", "Pending"])].copy()
    paid_credit = tx[(tx["payment_mode"] == "Credit") & (tx["payment_status"] == "Paid")]
    dso = float(paid_credit["days_to_pay"].mean()) if len(paid_credit) else 0.0

    # Group unpaid by order/invoice
    inv_grp = (
        unpaid.groupby(["order_id", "customer_id", "customer_name", "date", "due_date", "payment_status"], as_index=False)
        .agg(amount=("revenue", "sum"), age_days=("age_days", "max"))
        .sort_values("age_days", ascending=False)
    )

    buckets = [
        ("0–15 days", int((inv_grp["age_days"] <= 15).sum()), float(inv_grp[inv_grp["age_days"] <= 15]["amount"].sum())),
        ("16–30 days", int(((inv_grp["age_days"] > 15) & (inv_grp["age_days"] <= 30)).sum()), float(inv_grp[(inv_grp["age_days"] > 15) & (inv_grp["age_days"] <= 30)]["amount"].sum())),
        ("31–60 days", int(((inv_grp["age_days"] > 30) & (inv_grp["age_days"] <= 60)).sum()), float(inv_grp[(inv_grp["age_days"] > 30) & (inv_grp["age_days"] <= 60)]["amount"].sum())),
        ("60+ days", int((inv_grp["age_days"] > 60).sum()), float(inv_grp[inv_grp["age_days"] > 60]["amount"].sum())),
    ]

    total_unpaid = float(inv_grp["amount"].sum())
    overdue_30_plus = float(inv_grp[inv_grp["age_days"] > 30]["amount"].sum())
    all_rev = float(tx["revenue"].sum())
    overdue_pct = round(overdue_30_plus / max(total_unpaid, 1.0) * 100.0, 1) if total_unpaid else 0.0

    # Account-Aggregator style Credit Readiness Score (0-100)
    credit_score = int(round(max(35, min(95, 92 - overdue_pct * 0.45 - max(0, dso - 20) * 0.65))))

    return {
        "total_receivables": round(total_unpaid, 0),
        "overdue_30_plus": round(overdue_30_plus, 0),
        "overdue_share_pct": overdue_pct,
        "dso_days": round(dso, 1),
        "credit_readiness_score": credit_score,
        "receivable_to_revenue_pct": round(total_unpaid / max(all_rev, 1.0) * 100.0, 1),
        "aging_buckets": [{"bucket": b, "count": c, "amount": round(a, 0)} for b, c, a in buckets],
        "top_overdue_invoices": inv_grp.head(12).round(0).to_dict(orient="records"),
    }


def compute_customer_insights(dataset: Dict) -> Dict:
    tx = dataset["transactions"].copy()
    if len(tx) == 0:
        return {
            "summary": {
                "total_customers": 0, "champions_count": 0, "at_risk_count": 0,
                "at_risk_revenue": 0, "repeat_customer_pct": 0, "avg_ltv": 0,
            },
            "segments": [], "scatter_points": [], "churn_watchlist": [],
            "bundles": [], "new_vs_repeat": [],
        }
    tx["dt"] = pd.to_datetime(tx["date"])
    max_dt = tx["dt"].max()

    rfm = tx.groupby(["customer_id", "customer_name"], as_index=False).agg(
        last_purchase=("dt", "max"),
        frequency=("order_id", "nunique"),
        monetary=("revenue", "sum"),
        profit=("profit", "sum"),
    )
    rfm["recency"] = (max_dt - rfm["last_purchase"]).dt.days.astype(int)

    if len(rfm) >= 5:
        rfm["r_score"] = pd.qcut(rfm["recency"].rank(method="first"), 5, labels=[5, 4, 3, 2, 1]).astype(int)
        rfm["f_score"] = pd.qcut(rfm["frequency"].rank(method="first"), 5, labels=[1, 2, 3, 4, 5]).astype(int)
        rfm["m_score"] = pd.qcut(rfm["monetary"].rank(method="first"), 5, labels=[1, 2, 3, 4, 5]).astype(int)
    else:
        rfm["r_score"] = rfm["f_score"] = rfm["m_score"] = 3

    def label_seg(row) -> str:
        r, f, m = row["r_score"], row["f_score"], row["m_score"]
        if r >= 4 and f >= 4 and m >= 4:
            return "Champions"
        if r >= 3 and f >= 3:
            return "Loyal"
        if r >= 4 and f <= 2:
            return "Potential Loyalists"
        if r <= 2 and f >= 3:
            return "At Risk"
        return "Hibernating"

    rfm["segment"] = rfm.apply(label_seg, axis=1)

    # KMeans behavioral cluster id (gives real ML clustering alongside interpretable RFM)
    if len(rfm) >= 8:
        sc = StandardScaler()
        feats = sc.fit_transform(rfm[["recency", "frequency", "monetary"]])
        km = KMeans(n_clusters=min(4, len(rfm)), n_init=10, random_state=42)
        rfm["cluster"] = km.fit_predict(feats)
    else:
        rfm["cluster"] = 0

    # Churn probability heuristic normalized 0-100
    max_r = max(1.0, float(rfm["recency"].quantile(0.95)))
    rfm["churn_risk"] = np.clip((rfm["recency"] / max_r) * 75.0 + (1.0 / np.maximum(rfm["frequency"], 1)) * 25.0, 5, 97).round(1)

    seg_summary = (
        rfm.groupby("segment", as_index=False)
        .agg(customers=("customer_id", "count"), revenue=("monetary", "sum"), avg_recency=("recency", "mean"), avg_freq=("frequency", "mean"))
        .sort_values("revenue", ascending=False)
    )
    seg_summary["rev_share_pct"] = (seg_summary["revenue"] / max(rfm["monetary"].sum(), 1.0) * 100.0).round(1)

    # Churn watchlist (high value customers who haven't bought recently)
    churn_watch = (
        rfm[rfm["segment"].isin(["At Risk", "Hibernating"])]
        .sort_values(["monetary", "churn_risk"], ascending=[False, False])
        .head(12)
    )

    # Market Basket Analysis (product affinity pairs)
    order_items = tx.groupby("order_id")["product_name"].apply(lambda s: sorted(set(s))).tolist()
    total_orders = max(1, len(order_items))
    item_counts: Dict[str, int] = {}
    pair_counts: Dict[Tuple[str, str], int] = {}
    for items in order_items:
        for a in items:
            item_counts[a] = item_counts.get(a, 0) + 1
        for i in range(len(items)):
            for j in range(i + 1, len(items)):
                key = (items[i], items[j])
                pair_counts[key] = pair_counts.get(key, 0) + 1

    bundles = []
    for (a, b), cnt in sorted(pair_counts.items(), key=lambda x: x[1], reverse=True)[:25]:
        if cnt < 5:
            continue
        sup = cnt / total_orders
        conf = cnt / max(1, item_counts[a])
        lift = sup / max(1e-9, (item_counts[a] / total_orders) * (item_counts[b] / total_orders))
        if lift >= 1.08:
            bundles.append({
                "product_a": a,
                "product_b": b,
                "co_orders": cnt,
                "support_pct": round(sup * 100.0, 1),
                "confidence_pct": round(conf * 100.0, 1),
                "lift": round(lift, 2),
                "suggested_offer": f"Bundle with 5% combo discount to lift basket size",
            })
    bundles = sorted(bundles, key=lambda x: x["lift"], reverse=True)[:8]

    # New vs Repeat monthly trend
    tx_sorted = tx.sort_values("dt")
    first_dt = tx_sorted.groupby("customer_id")["dt"].min().rename("first_dt")
    tx_m = tx_sorted.merge(first_dt, on="customer_id")
    tx_m["month"] = tx_m["dt"].dt.to_period("M").astype(str)
    tx_m["type"] = np.where(tx_m["dt"].dt.to_period("M") == tx_m["first_dt"].dt.to_period("M"), "New", "Repeat")
    nr = tx_m.groupby(["month", "type"])["revenue"].sum().unstack(fill_value=0).reset_index()
    for col in ("New", "Repeat"):
        if col not in nr.columns:
            nr[col] = 0.0
    nr = nr.sort_values("month").tail(12)

    return {
        "summary": {
            "total_customers": int(len(rfm)),
            "champions_count": int((rfm["segment"] == "Champions").sum()),
            "at_risk_count": int((rfm["segment"] == "At Risk").sum()),
            "at_risk_revenue": round(float(rfm[rfm["segment"] == "At Risk"]["monetary"].sum()), 0),
            "repeat_customer_pct": round(float((rfm["frequency"] >= 2).mean() * 100.0), 1),
            "avg_ltv": round(float(rfm["monetary"].mean()), 0),
        },
        "segments": seg_summary.round(1).to_dict(orient="records"),
        "scatter_points": [
            {
                "customer": r["customer_name"],
                "recency": int(r["recency"]),
                "frequency": int(r["frequency"]),
                "monetary": round(float(r["monetary"]), 0),
                "segment": r["segment"],
            }
            for _, r in rfm.sort_values("monetary", ascending=False).head(120).iterrows()
        ],
        "churn_watchlist": [
            {
                "customer_id": r["customer_id"],
                "customer_name": r["customer_name"],
                "segment": r["segment"],
                "recency_days": int(r["recency"]),
                "orders": int(r["frequency"]),
                "lifetime_value": round(float(r["monetary"]), 0),
                "churn_risk_pct": float(r["churn_risk"]),
            }
            for _, r in churn_watch.iterrows()
        ],
        "bundles": bundles,
        "new_vs_repeat": [
            {"month": r["month"], "new_rev": round(float(r["New"]), 0), "repeat_rev": round(float(r["Repeat"]), 0)}
            for _, r in nr.iterrows()
        ],
    }


def compute_profitability(dataset: Dict, days: Optional[int] = 180) -> Dict:
    tx = dataset["transactions"]
    exp = dataset["expenses"]
    if len(tx) == 0:
        exp_by_head = exp.groupby("expense_head", as_index=False)["amount"].sum() if len(exp) else pd.DataFrame(columns=["expense_head", "amount"])
        tot_exp = float(exp_by_head["amount"].sum()) if len(exp_by_head) else 0.0
        return {
            "waterfall": [
                {"label": "Gross Sales", "amount": 0, "type": "positive"},
                {"label": "Net Revenue", "amount": 0, "type": "subtotal"},
                {"label": "OpEx", "amount": round(-tot_exp, 0), "type": "negative"},
                {"label": "Net Profit (Est.)", "amount": round(-tot_exp, 0), "type": "final"},
            ],
            "expense_breakdown": exp_by_head.round(0).to_dict(orient="records"),
            "sku_quadrant": [],
            "medians": {"revenue": 0, "margin_pct": 0},
            "summary": {
                "net_revenue": 0, "gross_margin_pct": 0, "net_profit": round(-tot_exp, 0),
                "net_margin_pct": 0, "total_discounts": 0, "discount_leak_pct": 0,
                "total_opex": round(tot_exp, 0),
            },
        }
    cur, _, _, _ = _filter_period(tx, days)

    rev = float(cur["revenue"].sum())
    cogs = float(cur["cogs"].sum())
    discounts = float(cur["discount_amount"].sum())
    gp = rev - cogs
    months = set(cur["dt"].dt.to_period("M").astype(str).unique())
    exp_sub = exp[exp["month"].isin(months)]
    exp_by_head = (
        exp_sub.groupby("expense_head", as_index=False)["amount"]
        .sum()
        .sort_values("amount", ascending=False)
    )
    total_opex = float(exp_by_head["amount"].sum()) if len(exp_by_head) else 0.0
    net_profit = gp - total_opex

    sku_perf = (
        cur.groupby(["sku", "product_name", "category"], as_index=False)
        .agg(revenue=("revenue", "sum"), profit=("profit", "sum"), units=("quantity", "sum"), avg_discount=("discount_pct", "mean"))
    )
    sku_perf["margin_pct"] = (sku_perf["profit"] / sku_perf["revenue"].replace(0, np.nan) * 100.0).fillna(0).round(1)
    med_rev = float(sku_perf["revenue"].median()) if len(sku_perf) else 0.0
    med_margin = float(sku_perf["margin_pct"].median()) if len(sku_perf) else 0.0

    def quad(r) -> str:
        if r["revenue"] >= med_rev and r["margin_pct"] >= med_margin:
            return "Stars"
        if r["revenue"] >= med_rev and r["margin_pct"] < med_margin:
            return "Margin Traps"
        if r["revenue"] < med_rev and r["margin_pct"] >= med_margin:
            return "Hidden Gems"
        return "Slow Earners"

    sku_perf["quadrant"] = sku_perf.apply(quad, axis=1)

    return {
        "waterfall": [
            {"label": "Gross Sales", "amount": round(rev + discounts, 0), "type": "positive"},
            {"label": "Discounts", "amount": round(-discounts, 0), "type": "negative"},
            {"label": "Net Revenue", "amount": round(rev, 0), "type": "subtotal"},
            {"label": "COGS", "amount": round(-cogs, 0), "type": "negative"},
            {"label": "Gross Profit", "amount": round(gp, 0), "type": "subtotal"},
            {"label": "OpEx", "amount": round(-total_opex, 0), "type": "negative"},
            {"label": "Net Profit (Est.)", "amount": round(net_profit, 0), "type": "final"},
        ],
        "expense_breakdown": exp_by_head.round(0).to_dict(orient="records"),
        "sku_quadrant": sku_perf.round(1).to_dict(orient="records"),
        "medians": {"revenue": round(med_rev, 0), "margin_pct": round(med_margin, 1)},
        "summary": {
            "net_revenue": round(rev, 0),
            "gross_margin_pct": round(gp / max(rev, 1.0) * 100.0, 1),
            "net_profit": round(net_profit, 0),
            "net_margin_pct": round(net_profit / max(rev, 1.0) * 100.0, 1),
            "total_discounts": round(discounts, 0),
            "discount_leak_pct": round(discounts / max(rev + discounts, 1.0) * 100.0, 1),
            "total_opex": round(total_opex, 0),
        },
    }


def simulate_what_if(
    dataset: Dict,
    price_change_pct: float = 0.0,
    discount_change_pct: float = 0.0,
    marketing_boost_pct: float = 0.0,
    restock_budget_pct: float = 0.0,
    collection_recovery_pct: float = 0.0,
    days: int = 180,
) -> Dict:
    """Deterministic business scenario simulator with explicit elasticity assumptions."""
    prof = compute_profitability(dataset, days)
    inv = compute_inventory_analysis(dataset)
    rec = inv["receivables"]

    base_rev = prof["summary"]["net_revenue"]
    base_gp = base_rev * (prof["summary"]["gross_margin_pct"] / 100.0)
    base_cogs = base_rev - base_gp
    base_opex = prof["summary"]["total_opex"]
    base_net = prof["summary"]["net_profit"]

    # Realistic MSME price elasticity (-1.2), discount volume lift (+0.9), marketing lift
    vol_mult = 1.0 + (-1.15 * price_change_pct / 100.0) + (0.85 * max(discount_change_pct, -5) / 100.0)
    vol_mult += (marketing_boost_pct / 100.0) * 0.28
    # Restock recovers portion of lost stockout sales
    recovered_stockout_rev = inv["summary"]["potential_lost_sales"] * (max(0, restock_budget_pct) / 100.0) * 0.85
    vol_mult = max(0.55, vol_mult)

    effective_price_mult = (1.0 + price_change_pct / 100.0) * (1.0 - discount_change_pct / 100.0)
    new_rev = base_rev * vol_mult * effective_price_mult + recovered_stockout_rev
    new_cogs = base_cogs * vol_mult + recovered_stockout_rev * (base_cogs / max(base_rev, 1.0))
    new_gp = new_rev - new_cogs

    # Extra marketing spend assumed proportional to marketing_boost_pct of ~20% opex slice
    extra_mkt_cost = base_opex * 0.22 * (marketing_boost_pct / 100.0)
    new_opex = base_opex + extra_mkt_cost
    new_net = new_gp - new_opex

    cash_freed = rec["overdue_30_plus"] * (max(0.0, collection_recovery_pct) / 100.0)

    return {
        "inputs": {
            "price_change_pct": price_change_pct,
            "discount_change_pct": discount_change_pct,
            "marketing_boost_pct": marketing_boost_pct,
            "restock_budget_pct": restock_budget_pct,
            "collection_recovery_pct": collection_recovery_pct,
        },
        "baseline": {
            "revenue": round(base_rev, 0),
            "gross_profit": round(base_gp, 0),
            "net_profit": round(base_net, 0),
            "gross_margin_pct": round(base_gp / max(base_rev, 1.0) * 100.0, 1),
            "net_margin_pct": round(base_net / max(base_rev, 1.0) * 100.0, 1),
        },
        "projected": {
            "revenue": round(new_rev, 0),
            "gross_profit": round(new_gp, 0),
            "net_profit": round(new_net, 0),
            "gross_margin_pct": round(new_gp / max(new_rev, 1.0) * 100.0, 1),
            "net_margin_pct": round(new_net / max(new_rev, 1.0) * 100.0, 1),
            "cash_freed_from_overdue": round(cash_freed, 0),
            "stockout_sales_recovered": round(recovered_stockout_rev, 0),
        },
        "deltas": {
            "revenue_diff": round(new_rev - base_rev, 0),
            "revenue_pct": _pct_delta(new_rev, base_rev),
            "net_profit_diff": round(new_net - base_net, 0),
            "net_profit_pct": _pct_delta(new_net, base_net),
        },
        "assumptions": "Price elasticity = -1.15, discount volume elasticity = +0.85, stockout recovery scales with restock budget up to 85% of projected lost sales.",
    }


def generate_recommendations(dataset: Dict, days: Optional[int] = 180) -> List[Dict]:
    inv = compute_inventory_analysis(dataset)
    cust = compute_customer_insights(dataset)
    prof = compute_profitability(dataset, days)
    rec = inv["receivables"]

    actions: List[Dict] = []

    # 1. Stockout risk recommendation
    critical = [i for i in inv["items"] if i["status"] == "Critical"]
    if critical:
        top3 = ", ".join(f"{c['product_name']} ({c['days_of_cover']}d left)" for c in critical[:3])
        lost = inv["summary"]["potential_lost_sales"]
        actions.append({
            "id": "rec-stockout",
            "priority": "High",
            "category": "Inventory",
            "title": f"Reorder {len(critical)} critical SKUs before stockout",
            "detail": f"Fast-moving items running below supplier lead time: {top3}.",
            "impact_label": f"Protect ~{fmt_inr(lost)} in sales",
            "impact_value": round(lost, 0),
            "cta": "Open Reorder Plan",
            "target_tab": "inventory",
            "how_computed": f"Safety stock = 1.65 × σ_demand × √(lead_time). {len(critical)} SKUs have days-of-cover ≤ 1.15× supplier lead time.",
        })

    # 2. Overdue receivables recommendation
    if rec["overdue_30_plus"] > 25000:
        actions.append({
            "id": "rec-receivables",
            "priority": "High",
            "category": "Cash Flow",
            "title": f"Recover {fmt_inr(rec['overdue_30_plus'])} in 30+ day overdue invoices",
            "detail": f"Average collection cycle (DSO) is {rec['dso_days']} days. Prioritise top 5 aging accounts with UPI payment links.",
            "impact_label": f"Unlock {fmt_inr(rec['overdue_30_plus'] * 0.6)} cash",
            "impact_value": round(rec["overdue_30_plus"] * 0.6, 0),
            "cta": "View Aging Invoices",
            "target_tab": "inventory",
            "how_computed": f"Sum of Credit invoices with payment_status ≠ Paid aged >30 days relative to dataset end date.",
        })

    # 3. Dead / overstock clearance
    locked = inv["summary"]["dead_stock_value"] + inv["summary"]["overstock_value"]
    if locked > 20000:
        slow = [i for i in inv["items"] if i["status"] in ("Dead Stock", "Overstock")][:2]
        names = ", ".join(s["product_name"] for s in slow)
        actions.append({
            "id": "rec-deadstock",
            "priority": "Medium",
            "category": "Working Capital",
            "title": f"Clear slow-moving stock tying up {fmt_inr(locked)}",
            "detail": f"Top capital drains: {names}. Run a 12–15% clearance combo instead of holding past 120 days.",
            "impact_label": f"Free ~{fmt_inr(locked * 0.45)} capital",
            "impact_value": round(locked * 0.45, 0),
            "cta": "Simulate Clearance",
            "target_tab": "profit",
            "how_computed": "Dead Stock = >130 days cover or velocity <0.12 units/day. Overstock = inventory value beyond 45 days cover.",
        })

    # 4. At-risk customer retention
    at_risk_rev = cust["summary"]["at_risk_revenue"]
    if cust["summary"]["at_risk_count"] > 0:
        actions.append({
            "id": "rec-churn",
            "priority": "Medium",
            "category": "Customers",
            "title": f"Win back {cust['summary']['at_risk_count']} at-risk repeat customers",
            "detail": f"High-frequency buyers who haven't ordered recently represent {fmt_inr(at_risk_rev)} in historical revenue.",
            "impact_label": f"Retain ~{fmt_inr(at_risk_rev * 0.28)}/yr",
            "impact_value": round(at_risk_rev * 0.28, 0),
            "cta": "View Churn Watchlist",
            "target_tab": "customers",
            "how_computed": "RFM quintile scoring: At Risk = Recency score ≤2 and Frequency score ≥3.",
        })

    # 5. Margin trap SKU repricing
    traps = [s for s in prof["sku_quadrant"] if s["quadrant"] == "Margin Traps"]
    if traps:
        top_trap = sorted(traps, key=lambda x: x["revenue"], reverse=True)[0]
        gain = top_trap["revenue"] * 0.03
        actions.append({
            "id": "rec-margin",
            "priority": "Medium",
            "category": "Profitability",
            "title": f"Fix thin margin on '{top_trap['product_name']}' ({top_trap['margin_pct']}%)",
            "detail": f"High-volume SKU dragging gross margin below median ({prof['medians']['margin_pct']}%). Test +3% price or lower discount cap.",
            "impact_label": f"+{fmt_inr(gain)} gross profit",
            "impact_value": round(gain, 0),
            "cta": "Test Price What-If",
            "target_tab": "profit",
            "how_computed": f"Quadrant 'Margin Trap' = Revenue ≥ median ({fmt_inr(prof['medians']['revenue'])}) and Margin < median ({prof['medians']['margin_pct']}%).",
        })

    # 6. Cross-sell bundle recommendation
    if cust["bundles"]:
        b = cust["bundles"][0]
        actions.append({
            "id": "rec-bundle",
            "priority": "Low",
            "category": "Growth",
            "title": f"Launch combo: {b['product_a']} + {b['product_b']}",
            "detail": f"Bought together {b['co_orders']} times (Lift {b['lift']}×). Feature as a checkout combo pack.",
            "impact_label": f"Lift AOV ({b['confidence_pct']}% attach)",
            "impact_value": round(b["co_orders"] * 450, 0),
            "cta": "Explore Bundles",
            "target_tab": "customers",
            "how_computed": f"Association rule lift = P(A∩B) / (P(A)×P(B)) = {b['lift']} across all orders.",
        })

    actions.sort(key=lambda x: x["impact_value"], reverse=True)
    return actions
