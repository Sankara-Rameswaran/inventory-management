namespace inventory;
using {cuid} from '@sap/cds/common';

entity Products : cuid {
    name   : String(25);
    price  : Decimal(10,2);
    stock  : Integer;
    supplier : Association to Suppliers;
    category : Association to Categories;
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





