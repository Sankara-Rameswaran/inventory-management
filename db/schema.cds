namespace inventory;
using {cuid} from '@sap/cds/common';

entity Products : cuid {
    name   : String(25);
    price  : Decimal(10,2);
    stock  : Integer;
};

