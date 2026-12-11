
import io
import os
from datetime import datetime, timezone
from typing import Literal

import pandas as pd

from fastapi import Depends, FastAPI, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from .db import Base, Dataset, Profile, User, engine, get_db
from .auth import check_password, current_user, hash_password, make_token
from .analysis import analyse
from .profiling import profile
from .discovery import discover
from .advanced import advanced
from .report import build_pdf


# --------------------------------------------------
# DATABASE INITIALIZATION
# --------------------------------------------------

Base.metadata.create_all(engine)


# --------------------------------------------------
# FASTAPI APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="PatternMind AI",
    version="0.1.0"
)


# --------------------------------------------------
# CORS CONFIGURATION - NETLIFY + LOCAL DEVELOPMENT
# --------------------------------------------------

default_origins = [
    "https://patternmind-ai.netlify.app",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

# Read additional origins from Render environment variables
env_origins = os.getenv("CORS_ORIGINS", "")

extra_origins = [
    origin.strip().rstrip("/")
    for origin in env_origins.split(",")
    if origin.strip()
]

# Combine default and environment origins without duplicates
allowed_origins = list(
    dict.fromkeys(default_origins + extra_origins)
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# REQUEST MODELS
# --------------------------------------------------

class Login(BaseModel):
    email: str = Field(
        max_length=200,
        pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
    )

    password: str = Field(
        min_length=8,
        max_length=72
    )


class Register(Login):
    name: str = Field(
        min_length=1,
        max_length=100
    )

    organisation: str = Field(
        min_length=1,
        max_length=150
    )

    occupation: Literal[
        "Student",
        "Data analyst",
        "Researcher",
        "Business user"
    ]


class ProfileUpdate(BaseModel):
    name: str = Field(
        min_length=1,
        max_length=100
    )

    organisation: str = Field(
        min_length=1,
        max_length=150
    )

    occupation: Literal[
        "Student",
        "Data analyst",
        "Researcher",
        "Business user"
    ]


class PasswordChange(BaseModel):
    current: str = Field(
        min_length=8,
        max_length=72
    )

    new: str = Field(
        min_length=8,
        max_length=72
    )


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.get("/health")
def health():
    return {
        "status": "ok",
        "application": "PatternMind AI"
    }


# --------------------------------------------------
# USER REGISTRATION
# --------------------------------------------------

@app.post("/auth/register")
def register(body: Register, db=Depends(get_db)):

    user = User(
        name=body.name.strip(),
        email=body.email.lower().strip(),
        password_hash=hash_password(body.password)
    )

    db.add(user)

    try:
        db.flush()

        db.add(
            Profile(
                user_id=user.id,
                organisation=body.organisation.strip(),
                occupation=body.occupation,
                last_login=datetime.now(timezone.utc)
            )
        )

        db.commit()

        return {
            "token": make_token(user.id)
        }

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="That email is already registered."
        )

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# USER LOGIN
# --------------------------------------------------

@app.post("/auth/login")
def login(body: Login, db=Depends(get_db)):

    user = db.scalar(
        select(User).where(
            User.email == body.email.lower().strip()
        )
    )

    if not user or not check_password(
        body.password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Wrong email or password."
        )

    profile_info = db.get(Profile, user.id)

    if profile_info:
        profile_info.last_login = datetime.now(timezone.utc)
        db.commit()

    return {
        "token": make_token(user.id)
    }


# --------------------------------------------------
# PUBLIC DATASET INFORMATION
# --------------------------------------------------

def public(dataset):

    return {
        "id": dataset.id,
        "name": dataset.name,
        "uploaded": dataset.created.strftime("%d %b %Y")
    }


# --------------------------------------------------
# LIST USER DATASETS
# --------------------------------------------------

@app.get("/datasets")
def datasets(
    user_id=Depends(current_user),
    db=Depends(get_db)
):

    query = (
        select(Dataset)
        .where(Dataset.user_id == user_id)
        .order_by(Dataset.id.desc())
    )

    return [
        public(dataset)
        for dataset in db.scalars(query)
    ]


# --------------------------------------------------
# UPLOAD AND ANALYSE DATASET
# --------------------------------------------------

@app.post("/datasets")
def upload(
    file: UploadFile,
    user_id=Depends(current_user),
    db=Depends(get_db)
):

    raw = file.file.read(5_000_001)

    if len(raw) > 5_000_000:
        raise HTTPException(
            status_code=413,
            detail="File is larger than 5 MB."
        )

    name = (file.filename or "").lower()

    if not name.endswith((".csv", ".xlsx", ".xls")):
        raise HTTPException(
            status_code=400,
            detail="Upload a CSV or Excel file."
        )

    try:

        read = (
            pd.read_csv
            if name.endswith(".csv")
            else pd.read_excel
        )

        df = read(
            io.BytesIO(raw),
            nrows=20000
        )

        result = analyse(df)

        result["profile"] = profile(df)
        result["discovery"] = discover(df)
        result["advanced"] = advanced(df)

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception:

        raise HTTPException(
            status_code=400,
            detail="Could not analyse this file. Check its format."
        )

    dataset = Dataset(
        user_id=user_id,
        name=(file.filename or "dataset")[:255],
        analysis=result
    )

    db.add(dataset)
    db.commit()

    return public(dataset)


# --------------------------------------------------
# GET DATASET ANALYSIS
# --------------------------------------------------

@app.get("/datasets/{dataset_id}/analysis")
def analysis(
    dataset_id: int,
    user_id=Depends(current_user),
    db=Depends(get_db)
):

    dataset = db.get(Dataset, dataset_id)

    if not dataset or dataset.user_id != user_id:
        raise HTTPException(
            status_code=404,
            detail="Dataset not found."
        )

    return dataset.analysis


# --------------------------------------------------
# DOWNLOAD PDF REPORT
# --------------------------------------------------

@app.get("/datasets/{dataset_id}/report")
def report(
    dataset_id: int,
    user_id=Depends(current_user),
    db=Depends(get_db)
):

    dataset = db.get(Dataset, dataset_id)

    if not dataset or dataset.user_id != user_id:
        raise HTTPException(
            status_code=404,
            detail="Dataset not found."
        )

    return Response(
        build_pdf(dataset.name, dataset.analysis),
        media_type="application/pdf"
    )


# --------------------------------------------------
# FIND USER
# --------------------------------------------------

def find_user(db, user_id):

    user = db.get(User, user_id)

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Account not found."
        )

    return user


# --------------------------------------------------
# GET USER PROFILE
# --------------------------------------------------

@app.get("/auth/me")
def me(
    user_id=Depends(current_user),
    db=Depends(get_db)
):

    user = find_user(db, user_id)

    info = db.get(Profile, user_id)

    query = (
        select(Dataset.id, Dataset.name)
        .where(Dataset.user_id == user_id)
        .order_by(Dataset.id.desc())
    )

    items = db.execute(query).all()

    def date(value):
        return value.strftime("%d %b %Y") if value else ""

    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "organisation": info.organisation if info else "",
        "occupation": info.occupation if info else "",
        "joined": date(info.created) if info else "",
        "lastLogin": date(info.last_login) if info else "",
        "datasetCount": len(items),
        "recent": [
            {
                "id": item.id,
                "name": item.name
            }
            for item in items[:4]
        ]
    }


# --------------------------------------------------
# UPDATE USER PROFILE
# --------------------------------------------------

@app.put("/auth/me")
def update_me(
    body: ProfileUpdate,
    user_id=Depends(current_user),
    db=Depends(get_db)
):

    user = find_user(db, user_id)

    info = db.get(Profile, user_id)

    if not info:
        info = Profile(user_id=user_id)
        db.add(info)

    user.name = body.name.strip()

    info.organisation = body.organisation.strip()
    info.occupation = body.occupation

    db.commit()

    return {
        "message": "Profile saved."
    }


# --------------------------------------------------
# CHANGE PASSWORD
# --------------------------------------------------

@app.put("/auth/password")
def change_password(
    body: PasswordChange,
    user_id=Depends(current_user),
    db=Depends(get_db)
):

    user = find_user(db, user_id)

    if not check_password(
        body.current,
        user.password_hash
    ):
        raise HTTPException(
            status_code=400,
            detail="Current password is wrong."
        )

    user.password_hash = hash_password(body.new)

    db.commit()

    return {
        "message": "Password changed."
    }
