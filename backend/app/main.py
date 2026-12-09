import io
import os
from datetime import datetime, timezone
from typing import Literal
import pandas as pd
from fastapi import Depends, FastAPI, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from .db import Base, Dataset, Profile, User, engine, get_db
from .auth import check_password, current_user, hash_password, make_token
from .analysis import analyse
from .profiling import profile
from .discovery import discover
from fastapi.responses import Response
from .advanced import advanced
from .report import build_pdf

Base.metadata.create_all(engine)
app = FastAPI(title="PatternMind AI")
app.add_middleware(CORSMiddleware, allow_methods=["*"], allow_headers=["*"],
                   allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","))


class Login(BaseModel):
    email: str = Field(max_length=200, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(min_length=8, max_length=72)


class Register(Login):
    name: str = Field(min_length=1, max_length=100)
    organisation: str = Field(min_length=1, max_length=150)
    occupation: Literal["Student", "Data analyst", "Researcher", "Business user"]


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/auth/register")
def register(body: Register, db=Depends(get_db)):
    user = User(name=body.name, email=body.email.lower(), password_hash=hash_password(body.password))
    db.add(user)
    try:
        db.flush()
        db.add(Profile(user_id=user.id, organisation=body.organisation,
                       occupation=body.occupation, last_login=datetime.now(timezone.utc)))
        db.commit()
    except IntegrityError:
        raise HTTPException(409, "That email is already registered.")
    return {"token": make_token(user.id)}


@app.post("/auth/login")
def login(body: Login, db=Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if not user or not check_password(body.password, user.password_hash):
        raise HTTPException(401, "Wrong email or password.")
    profile = db.get(Profile, user.id)
    if profile:
        profile.last_login = datetime.now(timezone.utc)
        db.commit()
    return {"token": make_token(user.id)}


def public(d):
    return {"id": d.id, "name": d.name, "uploaded": d.created.strftime("%d %b %Y")}


@app.get("/datasets")
def datasets(user_id=Depends(current_user), db=Depends(get_db)):
    query = select(Dataset).where(Dataset.user_id == user_id).order_by(Dataset.id.desc())
    return [public(d) for d in db.scalars(query)]


@app.post("/datasets")
def upload(file: UploadFile, user_id=Depends(current_user), db=Depends(get_db)):
    raw = file.file.read(5_000_001)
    if len(raw) > 5_000_000:
        raise HTTPException(413, "File is larger than 5 MB.")
    name = (file.filename or "").lower()
    if not name.endswith((".csv", ".xlsx", ".xls")):
        raise HTTPException(400, "Upload a CSV or Excel file.")
    try:
        read = pd.read_csv if name.endswith(".csv") else pd.read_excel
        df = read(io.BytesIO(raw), nrows=20000)
        result = analyse(df)
        result["profile"] = profile(df)
        result["discovery"] = discover(df)
        result["advanced"] = advanced(df)
    except ValueError as error:
        raise HTTPException(400, str(error))
    except Exception:
        raise HTTPException(400, "Could not analyse this file. Check its format.")
    dataset = Dataset(user_id=user_id, name=file.filename[:255], analysis=result)
    db.add(dataset)
    db.commit()
    return public(dataset)


@app.get("/datasets/{dataset_id}/analysis")
def analysis(dataset_id: int, user_id=Depends(current_user), db=Depends(get_db)):
    dataset = db.get(Dataset, dataset_id)
    if not dataset or dataset.user_id != user_id:
        raise HTTPException(404, "Dataset not found.")
    return dataset.analysis
@app.get("/datasets/{dataset_id}/report")
def report(dataset_id: int, user_id=Depends(current_user), db=Depends(get_db)):
    dataset = db.get(Dataset, dataset_id)
    if not dataset or dataset.user_id != user_id:
        raise HTTPException(404, "Dataset not found.")
    return Response(build_pdf(dataset.name, dataset.analysis), media_type="application/pdf")
class ProfileUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    organisation: str = Field(min_length=1, max_length=150)
    occupation: Literal["Student", "Data analyst", "Researcher", "Business user"]


class PasswordChange(BaseModel):
    current: str = Field(min_length=8, max_length=72)
    new: str = Field(min_length=8, max_length=72)


def find_user(db, user_id):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(401, "Account not found.")
    return user


@app.get("/auth/me")
def me(user_id=Depends(current_user), db=Depends(get_db)):
    user = find_user(db, user_id)
    info = db.get(Profile, user_id)
    query = select(Dataset.id, Dataset.name).where(Dataset.user_id == user_id).order_by(Dataset.id.desc())
    items = db.execute(query).all()

    def date(value):
        return value.strftime("%d %b %Y") if value else ""

    return {
        "id": user.id, "name": user.name, "email": user.email,
        "organisation": info.organisation if info else "",
        "occupation": info.occupation if info else "",
        "joined": date(info.created) if info else "",
        "lastLogin": date(info.last_login) if info else "",
        "datasetCount": len(items),
        "recent": [{"id": i.id, "name": i.name} for i in items[:4]],
    }


@app.put("/auth/me")
def update_me(body: ProfileUpdate, user_id=Depends(current_user), db=Depends(get_db)):
    user = find_user(db, user_id)
    info = db.get(Profile, user_id)
    if not info:
        info = Profile(user_id=user_id)
        db.add(info)
    user.name = body.name.strip()
    info.organisation = body.organisation.strip()
    info.occupation = body.occupation
    db.commit()
    return {"message": "Profile saved."}


@app.put("/auth/password")
def change_password(body: PasswordChange, user_id=Depends(current_user), db=Depends(get_db)):
    user = find_user(db, user_id)
    if not check_password(body.current, user.password_hash):
        raise HTTPException(400, "Current password is wrong.")
    user.password_hash = hash_password(body.new)
    db.commit()
    return {"message": "Password changed."}