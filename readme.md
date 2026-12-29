# Inventory Management

A backend service for inventory management, built with [SAP Cloud Application Programming Model (CAP)](https://cap.cloud.sap) and Node.js. It manages products, categories, suppliers and customer orders through an OData V4 API, and stores its data in a local SQLite file.

This is a practice project. I use it as a sandbox to learn SAP CAP and Core Data Services (CDS) by applying each concept to a realistic business case. It runs entirely on a local machine and needs no SAP BTP or cloud account.

## Features

- Create, read, update and delete products, categories, suppliers and orders
- Create an order together with its items in one request
- Receive and remove stock safely: stock can never drop below zero, even when requests arrive at the same time
- Reserve stock when an order is placed, and return it when the order is cancelled
- List products that are running low
- Report total stock per category and the number of products per supplier
- Reject invalid data with clear error messages

## Technical topics covered

| Area | What is implemented |
|---|---|
| CDS modelling | Entities, the reusable `cuid` aspect for UUID keys, enums and default values |
| Relationships | Managed and unmanaged associations, and a composition for orders and their items |
| Services | Projections that expose the data model as an OData V4 API, with CAP's generic create, read, update and delete handlers |
| OData | Reading related data with `$expand`, and creating an order with its items in one request (deep insert) |
| Custom handlers | `before` handlers for validation and `on` handlers for custom operations |
| Validation | `@assert.target` and `@assert.range` annotations, and error handling with `req.error` and `req.reject` |
| Actions and functions | Bound actions on products and orders, a bound function on products, and an unbound function for the low-stock list |
| Reporting | CDS views with joins, grouping and aggregation (`count`, `sum`) |
| Transactions | Placing an order updates the stock of every item or of none, using CAP's automatic rollback |

## Getting started

You need [Node.js](https://nodejs.org) 22.13 or later.

```sh
git clone https://github.com/Sankara-Rameswaran/inventory-management.git
cd inventory-management
npm install
npx cds-deploy
npm start
```

`npx cds-deploy` creates the database file `db.sqlite` and loads sample categories and suppliers.

The API is then available at <http://localhost:4004/odata/v4/catalog>.

For development, install the CAP tools with `npm install -g @sap/cds-dk` and run `cds watch`, which restarts the server whenever a file changes.

## Data model

| Entity | Description | Related to |
|---|---|---|
| `Products` | Name, price, stock and SKU | One category and one supplier |
| `Categories` | Name and description | Many products |
| `Suppliers` | Name, email and phone | Many products |
| `Orders` | Customer, date and status (`open`, `confirmed` or `cancelled`) | Many order items |
| `OrderItems` | Quantity and unit price | One order and one product |

Order items belong to their order: they are read and created through it, and deleted with it.

## API

All paths are relative to `http://localhost:4004/odata/v4/catalog`.

### Stock and order operations

| Request | Description |
|---|---|
| `POST /Products(<id>)/CatalogService.receiveStock` | Adds `quantity` to the stock |
| `POST /Products(<id>)/CatalogService.removeStock` | Subtracts `quantity`, or returns `409` if there is not enough stock |
| `GET /Products(<id>)/CatalogService.stockStatus()` | Returns `OUT OF STOCK`, `LOW STOCK` (1 to 10) or `IN STOCK` |
| `GET /lowStock(threshold=10)` | Lists products at or below the threshold, lowest stock first. The default is 10 |
| `POST /Orders(<id>)/CatalogService.cancelOrder` | Cancels the order and returns its stock, or returns `409` if it is already cancelled |

Placing an order (`POST /Orders`) reduces the stock of every product in it. If any item is short, the request returns `409` and nothing is saved. The unit price always comes from the product, so any price sent by the client is ignored.

### Reports

| Request | Description |
|---|---|
| `GET /StockByCategory` | Number of products and total stock per category |
| `GET /ProductsBySupplier` | Number of products per supplier |

### Validation

| Data | Rule |
|---|---|
| Product | Name is required, price must be greater than 0, and stock cannot be negative |
| Product's category and supplier | Must exist if given |
| Order | Customer name and at least one item are required |
| Order status | Must be `open`, `confirmed` or `cancelled` |
| Order item | Product is required and must exist, and quantity must be greater than 0 |
| Cancelled order | Cannot be changed |

Invalid data returns `400`, an unknown record returns `404`, and a request that conflicts with the current data, such as too little stock, returns `409`.

## Working with the database

Back up the database before changing the data model:

```sh
npm run backup
npx cds-deploy
```

`npm run backup` creates a timestamped copy. Use it instead of copying `db.sqlite` by hand, because recent changes may still be in a separate file.

Deploying keeps your existing data when you add fields. It also resets the sample categories and suppliers to the values in `db/data`.

## Project structure

```
db/schema.cds             Data model
db/data/                  Sample categories and suppliers
srv/catalog-service.cds   API definition
srv/catalog-service.js    Validation, stock and order logic
scripts/backup.js         Database backup
```
