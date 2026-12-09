import numpy as np
import shap
from sklearn.ensemble import IsolationForest, RandomForestClassifier, RandomForestRegressor
from sklearn.metrics import accuracy_score, mean_absolute_error
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler


def top_reasons(names, values, effects):
    order = np.argsort(np.abs(effects))[::-1][:3]
    return [{"feature": names[i], "value": round(float(values[i]), 3),
             "effect": round(float(effects[i]), 4)} for i in order]


def advanced(df):
    df = df.drop_duplicates().reset_index(drop=True)
    num = df.select_dtypes("number").replace([np.inf, -np.inf], np.nan)
    keep = [c for c in num if num[c].nunique() > 1
            and str(c).lower() != "id" and not str(c).lower().endswith("_id")]
    num = num[keep[:20]]
    data = num.fillna(num.median())
    data.columns = names = [str(c) for c in data.columns]

    # Anomalies: negative SHAP values shorten the isolation path (more unusual)
    scaled = StandardScaler().fit_transform(data)
    forest = IsolationForest(contamination=0.02, random_state=42).fit(scaled)
    scores = -forest.score_samples(scaled)
    rows = np.argsort(scores)[::-1][:max(int(len(scores) * 0.02), 1)][:20]
    effects = np.asarray(shap.TreeExplainer(forest).shap_values(scaled[rows]))
    anomalies = [{"row": int(r) + 1, "score": round(float(scores[r]), 2),
                  "reasons": top_reasons(names, data.iloc[r].to_numpy(), -effects[n])}
                 for n, r in enumerate(rows)]

    # Predictions on records the model did not train on
    known = num.iloc[:, -1].notna().to_numpy()
    X, y = data[names[:-1]][known], data[names[-1]][known]
    if len(X) > 3000:
        X = X.sample(3000, random_state=42)
        y = y.loc[X.index]
    classify = y.nunique() <= 10 and y.value_counts().min() >= 3
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)
    # Fill gaps using training rows only
    medians = num.loc[X_train.index].iloc[:, :-1].median()
    medians.index = names[:-1]
    for part in (X_train, X_test):
        raw = num.loc[part.index].iloc[:, :-1]
        raw.columns = names[:-1]
        part.loc[:, :] = raw.fillna(medians).fillna(0).to_numpy()

    Model = RandomForestClassifier if classify else RandomForestRegressor
    model = Model(n_estimators=80, max_depth=6, random_state=42)
    model.fit(X_train, y_train.astype(str) if classify else y_train)
    predicted = model.predict(X_test)

    if classify:
        quality = accuracy_score(y_test.astype(str), predicted)
        baseline = (y_test == y_train.mode()[0]).mean()
        metric = "Accuracy (higher is better)"
    else:
        quality = mean_absolute_error(y_test, predicted)
        baseline = mean_absolute_error(y_test, np.full(len(y_test), y_train.mean()))
        metric = "Mean absolute error (lower is better)"

    sample = X_test.iloc[:15]
    values = np.asarray(shap.TreeExplainer(model).shap_values(sample))
    predictions = []
    for n, index in enumerate(sample.index):
        effect = values[n]
        if effect.ndim == 2:
            effect = effect[:, list(model.classes_).index(predicted[n])]
        predictions.append({
            "row": int(index) + 1,
            "actual": str(y_test.loc[index]),
            "predicted": str(predicted[n]) if classify else str(round(float(predicted[n]), 3)),
            "reasons": top_reasons(names[:-1], sample.iloc[n].to_numpy(), effect),
        })

    return {"anomalies": anomalies, "predictions": predictions,
            "model": {"target": names[-1], "metric": metric,
                      "score": round(float(quality), 3), "baseline": round(float(baseline), 3)}}