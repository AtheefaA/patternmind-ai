import os, numpy as np, pandas as pd
os.environ["DATABASE_URL"] = "sqlite:////tmp/smoke.db"
os.environ["SECRET_KEY"] = "x" * 40
from fastapi.testclient import TestClient
from app.main import app
c = TestClient(app)
t = c.post("/auth/register", json={"name": "a", "email": "a@b.com", "password": "password1"}).json()["token"]
h = {"Authorization": f"Bearer {t}"}
x = np.random.default_rng(1).normal(size=200)
for target in (x * 3, (x > 0).astype(int)):
    csv = pd.DataFrame({"a": x, "b": x * 2 + np.random.default_rng(2).normal(size=200), "y": target}).to_csv(index=False)
    r = c.post("/datasets", headers=h, files={"file": ("t.csv", csv)})
    print(r.status_code, r.text)
    a = c.get(f"/datasets/{r.json()['id']}/analysis", headers=h).json()
    print(a["summary"], len(a["insights"]), a["shap"])
