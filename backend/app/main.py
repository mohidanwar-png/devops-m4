from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from app.db import Item, SessionLocal

app = FastAPI(title="Todo API")


class ItemIn(BaseModel):
    title: str
    done: bool = False


class ItemOut(ItemIn):
    id: int
    model_config = {"from_attributes": True}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/items", response_model=list[ItemOut])
def list_items():
    with SessionLocal() as s:
        return s.query(Item).order_by(Item.id).all()


@app.post("/items", response_model=ItemOut, status_code=201)
def create_item(data: ItemIn):
    with SessionLocal() as s:
        item = Item(**data.model_dump())
        s.add(item)
        s.commit()
        return item


@app.put("/items/{item_id}", response_model=ItemOut)
def update_item(item_id: int, data: ItemIn):
    with SessionLocal() as s:
        item = s.get(Item, item_id)
        if not item:
            raise HTTPException(404, "Item not found")
        item.title, item.done = data.title, data.done
        s.commit()
        return item


@app.delete("/items/{item_id}", status_code=204)
def delete_item(item_id: int):
    with SessionLocal() as s:
        item = s.get(Item, item_id)
        if not item:
            raise HTTPException(404, "Item not found")
        s.delete(item)
        s.commit()
