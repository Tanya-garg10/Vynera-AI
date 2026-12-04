"""
Vynera AI — Optional Superlinked SIE Standalone Server Definition

This module defines the real Superlinked Spatial/Semantic Indexing Engine (SIE)
schema, spaces, index, and queries for Indian MSME product & customer matching.
Run this service independently if deploying a dedicated Python Superlinked Server
and configure SUPERLINKED_SERVER_URL in Vynera Settings.
"""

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

# Multi-space semantic representation for products
product_name_space = sl.TextSimilaritySpace(
    text=[product.name, product.aliases, product.brand],
    model="sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2",
)
product_desc_space = sl.TextSimilaritySpace(
    text=[product.description, product.category],
    model="sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2",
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
    model="sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2",
)
customer_city_space = sl.TextSimilaritySpace(
    text=[customer.city, customer.tier],
    model="sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2",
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
