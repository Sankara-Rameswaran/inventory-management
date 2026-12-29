namespace inventory;
using { cuid } from '@sap/cds/common';

entity Products : cuid {
    name   : String(25);
    price  : Decimal(10,2);
    stock  : Integer;
    sku    : String(20);
    supplier : Association to Suppliers @assert.target;
    category : Association to Categories @assert.target;
};

entity Categories : cuid {
    name : String(25);
    description     : String(50);
    to_Products : Association to many Products on to_Products.category = $self;
};

entity Suppliers : cuid {
    name : String(25);
    email : String(25);
    phone : String(15);
    to_Products : Association to many Products on to_Products.supplier = $self;
} 

entity Orders : cuid {
    customerName : String(25);
    orderDate : Date;
    items : Composition of many OrderItems on items.order = $self;
    @assert.range status : String enum {
        open;confirmed;cancelled;
    } default #open;
}

entity OrderItems : cuid {
    order : Association to one Orders;
    product : Association to Products @assert.target;
    quantity : Integer;
    unitPrice : Decimal(10,2);
}

entity ProductsBySupplier as select from Products {
    key supplier.ID as supplierID,
    supplier.name as supplierName,
    count(*) as productCount : Integer
} group by supplier.ID,supplier.name;

entity StockByCategory as select from Products {
    key category.ID as categoryID,
    category.name as categoryName,
    sum(stock) as totalStock : Integer,
    count(*) as productCount : Integer
} group by category.ID,category.name;





