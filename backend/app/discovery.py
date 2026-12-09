from itertools import combinations
import networkx as nx
import numpy as np
from sklearn.cluster import KMeans
from sklearn.feature_selection import mutual_info_regression
from sklearn.metrics import adjusted_rand_score, silhouette_score
from sklearn.preprocessing import StandardScaler


def relationships(data):
    results = []
    pearson = data.corr().fillna(0)
    spearman = data.corr(method="spearman").fillna(0)
    for a, b in combinations(data.columns, 2):
        p, s = float(pearson.loc[a, b]), float(spearman.loc[a, b])
        mi = mutual_info_regression(data[[a]], data[b], random_state=42)[0]
        dependence = float(np.sqrt(max(1 - np.exp(-2 * mi), 0)))
        strength = max(abs(p), abs(s), dependence)
        if strength < 0.3:
            continue
        if max(abs(p), abs(s)) < 0.3:
            kind = "Possible non-linear"
        elif abs(s) - abs(p) > 0.15:
            kind = "Possible curve or outlier effect"
        else:
            kind = "Positive" if s > 0 else "Negative"
        results.append({"a": a, "b": b, "kind": kind, "pearson": round(p, 2),
                        "spearman": round(s, 2), "dependence": round(dependence, 2),
                        "strength": round(strength, 2)})
    return sorted(results, key=lambda r: r["strength"], reverse=True)


def communities(links):
    graph = nx.Graph()
    for r in links:
        graph.add_edge(r["a"], r["b"], weight=r["strength"])
    if not graph.edges:
        return []
    return [sorted(g) for g in nx.community.greedy_modularity_communities(graph, weight="weight")]


def clusters(data):
    scaled = StandardScaler().fit_transform(data)
    max_k = min(6, len(np.unique(scaled, axis=0)) - 1)
    best = None
    for k in range(2, max_k + 1):
        model = KMeans(k, n_init=10, random_state=42).fit(scaled)
        quality = silhouette_score(scaled, model.labels_)
        if best is None or quality > best[0]:
            best = (quality, k, model.labels_)
    if best is None:
        return None

    quality, k, labels = best
    rng = np.random.default_rng(42)
    stability = []
    for seed in range(5):
        rows = rng.choice(len(scaled), int(len(scaled) * 0.8), replace=False)
        again = KMeans(k, n_init=5, random_state=seed).fit(scaled[rows])
        stability.append(adjusted_rand_score(labels, again.predict(scaled)))

    groups = []
    for label in range(k):
        mask = labels == label
        centre = scaled[mask].mean(axis=0)
        traits = [f"{'Higher' if centre[i] > 0 else 'Lower'} {data.columns[i]}"
                  for i in np.argsort(np.abs(centre))[::-1][:3]]
        groups.append({"size": int(mask.sum()), "traits": traits})

    return {"k": k, "silhouette": round(float(quality), 2),
            "stability": round(float(np.mean(stability)), 2), "groups": groups}


def discover(df):
    data = df.drop_duplicates().select_dtypes("number").replace([np.inf, -np.inf], np.nan)
    keep = [c for c in data if data[c].nunique() > 1
            and str(c).lower() != "id" and not str(c).lower().endswith("_id")]
    data = data[keep[:20]]
    data = data.fillna(data.median())
    data.columns = [str(c) for c in data.columns]
    if len(data) > 2000:
        data = data.sample(2000, random_state=42)
    links = relationships(data)
    return {"links": links[:15], "communities": communities(links), "clusters": clusters(data)}