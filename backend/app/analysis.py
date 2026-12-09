from itertools import combinations
import networkx as nx
import numpy as np
import pandas as pd
import shap
from scipy.stats import spearmanr
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.ensemble import IsolationForest, RandomForestClassifier, RandomForestRegressor
from sklearn.model_selection import cross_val_score
from sklearn.preprocessing import StandardScaler


def analyse(df):
    summary = {"Rows": len(df), "Columns": df.shape[1],
               "Missing values": int(df.isna().sum().sum()),
               "Duplicates": int(df.duplicated().sum())}
    df = df.drop_duplicates().reset_index(drop=True)
    num = df.select_dtypes("number").replace([np.inf, -np.inf], np.nan)
    # Drop empty, constant and ID-like columns
    keep = [c for c in num if num[c].nunique() > 1 and not (
        str(c).lower() == "id" or str(c).lower().endswith("_id"))]
    num = num[keep[:20]]
    if num.shape[1] < 2 or len(num) < 20:
        raise ValueError("Need at least 20 unique rows and 2 varying numeric columns.")
    filled = num.fillna(num.median())
    cols = [str(c) for c in filled.columns]
    filled.columns = cols
    corr = filled.corr(method="spearman").fillna(0)
    scaled = StandardScaler().fit_transform(filled)

    # Insights: Bonferroni-corrected correlation, checked by bootstrap resampling
    rng = np.random.default_rng(42)
    pairs = list(combinations(cols, 2))
    insights = []
    for a, b in pairs:
        r, p = spearmanr(filled[a], filled[b])
        p_adj = min(p * len(pairs), 1)
        if not (abs(r) >= 0.3 and p_adj < 0.05):
            continue
        values = filled[[a, b]].to_numpy()
        boot = []
        for _ in range(50):
            sample = values[rng.integers(0, len(values), len(values))]
            boot.append(np.nan_to_num(spearmanr(sample[:, 0], sample[:, 1])[0]) * np.sign(r))
        insights.append({
            "title": f"{a} {'rises' if r > 0 else 'falls'} as {b} rises",
            "why": f"Spearman r = {r:.2f}, adjusted p = {p_adj:.2g}.",
            "significance": float(1 - p_adj),
            "consistency": float(np.mean(np.array(boot) >= 0.3)),
            "confidence": float(np.clip(np.percentile(boot, 2.5), 0, 1)),
            "impact": float(min(abs(r), 1)),
        })
    insights = sorted(insights, key=lambda i: i["impact"], reverse=True)[:10]

    # Clusters, shown on two principal components
    labels = KMeans(3, n_init=10, random_state=42).fit_predict(scaled)
    xy = PCA(2).fit_transform(scaled)
    step = max(len(xy) // 500, 1)
    points = [{"x": round(float(x), 2), "y": round(float(y), 2), "cluster": int(k)}
              for (x, y), k in zip(xy[::step], labels[::step])]

    # Anomalies
    forest = IsolationForest(contamination=0.02, random_state=42).fit(scaled)
    scores = -forest.score_samples(scaled)
    anomalies = []
    for i in np.argsort(scores)[::-1][:max(int(len(scores) * 0.02), 1)][:20]:
        j = int(np.argmax(np.abs(scaled[i])))
        anomalies.append({"row": int(i) + 1, "column": cols[j],
                          "value": round(float(filled.iat[i, j]), 3),
                          "score": round(float(scores[i]), 2)})

    # Prediction: the last numeric column is treated as the target
    target = cols[-1]
    known = num.iloc[:, -1].notna().to_numpy()
    X, y = filled[cols[:-1]][known], filled[target][known]
    if len(X) > 3000:
        X = X.sample(3000, random_state=42)
        y = y.loc[X.index]
    classify = y.nunique() <= 10 and y.value_counts().min() >= 3
    Model = RandomForestClassifier if classify else RandomForestRegressor
    model = Model(n_estimators=50, max_depth=6, random_state=42)
    if classify:
        y = y.astype(str)
    quality = cross_val_score(model, X, y, cv=3).mean()
    model.fit(X, y)
    values = np.abs(np.asarray(shap.TreeExplainer(model).shap_values(X.iloc[:200])))
    if values.ndim == 3:
        values = values.mean(axis=2)
    drivers = sorted(({"feature": c, "value": round(float(v), 4)}
                      for c, v in zip(X.columns, values.mean(axis=0))),
                     key=lambda d: d["value"], reverse=True)

    graph = nx.Graph((a, b) for a, b in pairs if abs(corr.loc[a, b]) >= 0.3)
    summary["Target"] = target
    summary["CV accuracy" if classify else "CV R²"] = round(float(quality), 2)
    summary["Most connected"] = max(graph.degree, key=lambda d: d[1])[0] if graph.edges else "None"

    return {"summary": summary, "insights": insights, "columns": cols,
            "correlation": corr.round(3).values.tolist(), "points": points,
            "anomalies": anomalies, "shap": drivers}
