using {inventory as db} from '../db/schema';


service CatalogService {
    entity Products as projection on db.Products actions {
            action receiveStock(quantity : Integer) returns Products; 
            action removeStock (quantity : Integer) returns Products;
            function stockStatus() returns String;
    };
    entity Categories as projection on db.Categories;
    entity Suppliers as projection on db.Suppliers;
    entity Orders as projection on db.Orders;

    //Unbound Function
    function lowStock(threshold : Integer) returns array of Products;  

}