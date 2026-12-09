import numpy as np
import pandas as pd


def number(value):
    return round(float(value), 3) if pd.notna(value) and np.isfinite(value) else None


def profile_column(name, series):
    present = series.dropna()
    is_number = pd.api.types.is_numeric_dtype(series) and not pd.api.types.is_bool_dtype(series)
    if is_number:
        present = present[np.isfinite(present)]

    info = {
        "name": str(name),
        "type": "number" if is_number else
                "boolean" if pd.api.types.is_bool_dtype(series) else
                "date" if pd.api.types.is_datetime64_any_dtype(series) else "text",
        "missing": int(series.isna().sum()),
        "missingPercent": round(float(series.isna().mean() * 100), 1) if len(series) else 0,
        "unique": int(present.astype(str).nunique()),
        "stats": {},
        "distribution": [],
    }
    if present.empty:
        return info

    if is_number:
        info["stats"] = {
            "Mean": number(present.mean()),
            "Median": number(present.median()),
            "Std dev": number(present.std()),
            "Min": number(present.min()),
            "25%": number(present.quantile(0.25)),
            "75%": number(present.quantile(0.75)),
            "Max": number(present.max()),
            "Skew": number(present.skew()),
        }
        counts, edges = np.histogram(present.astype(float), bins=10)
        info["distribution"] = [
            {"label": f"{edges[i]:.4g} to {edges[i + 1]:.4g}", "count": int(c)}
            for i, c in enumerate(counts)
        ]
    else:
        top = present.astype(str).value_counts().head(8)
        info["distribution"] = [{"label": k[:40], "count": int(v)} for k, v in top.items()]
    return info


def profile(df):
    return {
        "rows": len(df),
        "duplicates": int(df.duplicated().sum()),
        "missing": int(df.isna().sum().sum()),
        "columns": [profile_column(name, df[name]) for name in df.columns[:50]],
    }