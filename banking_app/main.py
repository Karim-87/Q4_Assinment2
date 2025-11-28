from fastapi import FastAPI, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import List
import uvicorn
from jose import JWTError, jwt
import os

class LoginRequest(BaseModel):
    username: str
    password: str

class User(BaseModel):
    username: str
    hashed_password: str

class Account(BaseModel):
    owner: str
    balance: float

class Transaction(BaseModel):
    to_account: str
    amount: float

app = FastAPI()

# Get the absolute path to the directory where main.py is located
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

# In-memory database
fake_users_db = {
    "ali": {
        "username": "ali",
        "hashed_password": "12345",
    },
    "karim": {
        "username": "karim",
        "hashed_password": "12345",
    },
}

fake_accounts_db = {
    "ali": {"owner": "ali", "balance": 1000.0},
    "karim": {"owner": "karim", "balance": 500.0},
}

# Security
security = HTTPBearer()
SECRET_KEY = "your-secret-key"
ALGORITHM = "HS256"

def create_access_token(data: dict):
    to_encode = data.copy()
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        user = fake_users_db.get(username)
        if user is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        return user
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")

@app.get("/users", response_model=List[str])
async def get_users():
    return list(fake_users_db.keys())

@app.post("/users")
async def create_user(user: LoginRequest):
    if user.username in fake_users_db:
        raise HTTPException(status_code=400, detail="Username already registered")
    fake_users_db[user.username] = {"username": user.username, "hashed_password": user.password}
    fake_accounts_db[user.username] = {"owner": user.username, "balance": 0.0}
    return {"message": "User created successfully"}

@app.delete("/users/{username}")
async def delete_user(username: str):
    if username not in fake_users_db:
        raise HTTPException(status_code=404, detail="User not found")
    del fake_users_db[username]
    del fake_accounts_db[username]
    return {"message": "User deleted successfully"}

@app.post("/login")
async def login(login_request: LoginRequest):
    user = fake_users_db.get(login_request.username)
    if not user or user["hashed_password"] != login_request.password:
        raise HTTPException(status_code=401, detail="Incorrect username or password")
    access_token = create_access_token(data={"sub": user["username"]})
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/users/me", response_model=User)
async def read_users_me(current_user: User = Depends(get_current_user)):
    return current_user

@app.get("/accounts/me", response_model=Account)
async def read_accounts_me(current_user: User = Depends(get_current_user)):
    account = fake_accounts_db.get(current_user['username'])
    if account is None:
        raise HTTPException(status_code=404, detail="Account not found")
    return account

@app.post("/transfer")
async def transfer(transaction: Transaction, current_user: User = Depends(get_current_user)):
    from_account_username = current_user['username']
    from_account = fake_accounts_db.get(from_account_username)
    to_account = fake_accounts_db.get(transaction.to_account)

    if from_account is None:
        raise HTTPException(status_code=404, detail="Sender's account not found")
    if to_account is None:
        raise HTTPException(status_code=404, detail="Receiver's account not found")
    if from_account["balance"] < transaction.amount:
        raise HTTPException(status_code=400, detail="Insufficient funds")

    from_account["balance"] -= transaction.amount
    to_account["balance"] += transaction.amount

    return {"message": "Transfer successful"}

@app.get("/")
async def read_root():
    return FileResponse(os.path.join(STATIC_DIR, 'index.html'))

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)