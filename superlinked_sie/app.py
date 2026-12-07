"""
Vynera AI — Superlinked SIE FastAPI Server

Runs a live Superlinked Spatial/Semantic Indexing Engine (SIE) over FastAPI
for Indian MSME product & customer matching.

Run locally:
  cd superlinked_sie
  pip install -r requirements.txt
  uvicorn app:api --host 0.0.0.0 --port 8080

Then set SUPERLINKED_SERVER_URL="http://localhost:8080" (or your deployed URL).
"""

from contextlib import asynccontextmanager
import json
import os
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from superlinked import framework as sl


class ProductSchema(sl.Schema):
    id: sl.IdField
    sku: sl.String
    name: sl.String
    brand: sl.String
    category: sl.String
    aliases: sl.String
    description: sl.String
    unit_price: sl.Float


class CustomerSchema(sl.Schema):
    id: sl.IdField
    company_name: sl.String
    contact_name: sl.String
    aliases: sl.String
    city: sl.String
    tier: sl.String


product = ProductSchema()
customer = CustomerSchema()

MODEL_NAME = os.getenv(
    "SUPERLINKED_MODEL",
    "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2",
)

# Multi-space semantic representation for products
product_name_space = sl.TextSimilaritySpace(
    text=[product.name, product.aliases, product.brand],
    model=MODEL_NAME,
)
product_desc_space = sl.TextSimilaritySpace(
    text=[product.description, product.category],
    model=MODEL_NAME,
)

product_index = sl.Index([product_name_space, product_desc_space])

product_query = (
    sl.Query(
        product_index,
        weights={
            product_name_space: sl.Param("name_weight", default=0.7),
            product_desc_space: sl.Param("desc_weight", default=0.3),
        },
    )
    .find(product)
    .similar(product_name_space, sl.Param("query_text"))
    .similar(product_desc_space, sl.Param("query_text"))
    .select_all()
    .limit(sl.Param("limit", default=5))
)

# Multi-space semantic representation for customers
customer_name_space = sl.TextSimilaritySpace(
    text=[customer.company_name, customer.contact_name, customer.aliases],
    model=MODEL_NAME,
)
customer_city_space = sl.TextSimilaritySpace(
    text=[customer.city, customer.tier],
    model=MODEL_NAME,
)

customer_index = sl.Index([customer_name_space, customer_city_space])

customer_query = (
    sl.Query(
        customer_index,
        weights={
            customer_name_space: sl.Param("name_weight", default=0.75),
            customer_city_space: sl.Param("city_weight", default=0.25),
        },
    )
    .find(customer)
    .similar(customer_name_space, sl.Param("query_text"))
    .select_all()
    .limit(sl.Param("limit", default=5))
)

product_source: sl.InMemorySource = sl.InMemorySource(product)
customer_source: sl.InMemorySource = sl.InMemorySource(customer)
executor_app: Any = None


def load_workspace_records() -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    db_path = Path(
        os.getenv(
            "VYNERA_DB_PATH",
            str(Path(__file__).resolve().parent.parent / "data" / "vynera-db.json"),
        )
    )
    if not db_path.exists():
        return [], []
    with db_path.open("r", encoding="utf-8") as f:
        data = json.load(f)

    products_raw = data.get("products", [])
    customers_raw = data.get("customers", [])

    prod_docs = [
        {
            "id": p["id"],
            "sku": p.get("sku", ""),
            "name": p.get("name", ""),
            "brand": p.get("brand", ""),
            "category": p.get("category", ""),
            "aliases": ", ".join(p.get("aliases", [])),
            "description": p.get("description", ""),
            "unit_price": float(p.get("unitPrice", 0)),
        }
        for p in products_raw
    ]

    cust_docs = [
        {
            "id": c["id"],
            "company_name": c.get("companyName", ""),
            "contact_name": c.get("name", ""),
            "aliases": ", ".join(c.get("aliases", [])),
            "city": c.get("city", ""),
            "tier": c.get("tier", "Standard"),
        }
        for c in customers_raw
    ]
    return prod_docs, cust_docs


def init_superlinked() -> None:
    global executor_app
    executor = sl.InMemoryExecutor(
        sources=[product_source, customer_source],
        indices=[product_index, customer_index],
    )
    executor_app = executor.run()
    prod_docs, cust_docs = load_workspace_records()
    if prod_docs:
        product_source.put(prod_docs)
    if cust_docs:
        customer_source.put(cust_docs)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_superlinked()
    yield


api = FastAPI(title="Vynera Superlinked SIE", version="1.0.0", lifespan=lifespan)


class SearchRequest(BaseModel):
    query_text: str
    limit: int = 5


@api.get("/health")
def health():
    return {"ok": True, "engine": "external-superlinked-sie", "model": MODEL_NAME}


@api.post("/api/v1/ingest")
def reingest():
    if executor_app is None:
        raise HTTPException(status_code=503, detail="Superlinked executor not initialized")
    prod_docs, cust_docs = load_workspace_records()
    if prod_docs:
        product_source.put(prod_docs)
    if cust_docs:
        customer_source.put(cust_docs)
    return {"ok": True, "products": len(prod_docs), "customers": len(cust_docs)}


@api.post("/api/v1/search/product_query")
def search_products(req: SearchRequest):
    if executor_app is None:
        raise HTTPException(status_code=503, detail="Superlinked executor not initialized")
    result = executor_app.query(
        product_query,
        query_text=req.query_text,
        limit=req.limit,
    )
    entries = []
    for entry in getattr(result, "entries", []):
        entries.append(
            {
                "id": str(entry.id),
                "metadata": {"similarity": getattr(entry, "similarity", None)},
            }
        )
    return {"entries": entries}


@api.post("/api/v1/search/customer_query")
def search_customers(req: SearchRequest):
    if executor_app is None:
        raise HTTPException(status_code=503, detail="Superlinked executor not initialized")
    result = executor_app.query(
        customer_query,
        query_text=req.query_text,
        limit=req.limit,
    )
    entries = []
    for entry in getattr(result, "entries", []):
        entries.append(
            {
                "id": str(entry.id),
                "metadata": {"similarity": getattr(entry, "similarity", None)},
            }
        )
    return {"entries": entries}
