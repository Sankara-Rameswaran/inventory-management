using {inventory as db} from '../db/schema';


service CatalogService {
    entity Products as projection on db.Products;
    entity Categories as projection on db.Categories;
    entity Suppliers as projection on db.Suppliers;
    entity Orders as projection on db.Orders;
}