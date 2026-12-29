import cds from '@sap/cds';
const { SELECT, UPDATE } = cds.ql;

export default class CatalogService extends cds.ApplicationService {

    init() {

        const { Products,Orders } = this.entities;

        this.before(['CREATE', 'UPDATE'], Products, (req) => {

            const { name, price, stock } = req.data;

            // A PATCH contains only the changed fields, so skip required fields that were not sent
            const mustCheck = (field) => req.event === 'CREATE' || field in req.data;

            if (mustCheck('name') && !name?.trim()) req.error(400, 'Name is required', 'name');
            if (mustCheck('price') && !(price > 0)) req.error(400, 'Price is required and must be greater than 0', 'price');
            if (stock < 0) req.error(400, 'Stock cannot be negative', 'stock');

        });

        this.before(['CREATE','UPDATE'],Orders,(req)=>{

                const {items,customerName} = req.data;

                const mustCheck = (field) => req.event === 'CREATE' || field in req.data;

                if(mustCheck('customerName') && !customerName?.trim()) req.error(400,'CustomerName is required','customerName');

                if(mustCheck('items') && (!items || items?.length == 0)) req.error (400,'Order items cant be empty','items');

        })

        //Action that adds stock to the Product
        this.on('receiveStock','Products',async (req) => {
            
            const ID = req.params[0].ID;

            const {quantity} = req.data;

            if(!quantity || quantity<=0) req.reject(400,'Quantity cant be less than 0 or equal to zero','quantity');

            const result = await UPDATE(Products,ID).with`stock = coalesce(stock, 0) + ${quantity}`;

            if(result!=1)
                req.reject(404,'Product not found','products');

            const updatedResult = await SELECT.one(Products,ID);
            return updatedResult;
        })

        //Action that removes stock from the product
        this.on('removeStock','Products',async(req)=>{

            const ID = req.params[0].ID;
            const {quantity} = req.data;
            if(!quantity || quantity<=0) req.reject(400,'Quantity cant be less than 0 or equal to zero','quantity');

            const result = await UPDATE(Products,ID).with`stock = stock - ${quantity}`.where`ID = ${ID} and stock >=${quantity}`;
            const updatedResult = await SELECT.one(Products,ID);
            if(result!=1 && !updatedResult)
                req.reject(404,'Product not found','products');
            else if(result!=1)
                req.reject(409,'Stock is too low than expected')

            return updatedResult;
        })

        //Function to fetch stock of a product
        this.on('stockStatus','Products',async (req) => {

            const ID = req.params[0].ID;

            const product = await  SELECT.one(Products,ID);

            if(!product)
                req.reject(404,'Product not found','product');

            const {stock} = product;

            if(stock==null || stock == 0)
                return 'OUT OF STOCK';
            else if(stock <= 10)
                return 'LOW STOCK'
            else 
                return `IN STOCK`;
        })

        //Fetches the products with low stock 
        this.on('lowStock',async (req)=> {
            const {threshold} = req.data; 
            if(threshold < 0)
                req.reject(400,'Threshold cant be negative')
            const limit = threshold ?? 10;

            const resultArray = await SELECT.from(Products).where`coalesce(stock,0) <= ${limit}`.orderBy('stock asc','name');

            return resultArray;
        })

        //Stock operations before creating the order
        this.before(['CREATE'],Orders,async (req) => {
            const {items} = req.data;

            if(!items)
                return;

            for (const item of items){
                if(!item.quantity || item.quantity<=0) req.reject(400,'Quantity cant be less than 0 or equal to zero','quantity');
                if(!item.product_ID) req.reject(400,'Product missing in the order','order')
                const result = await UPDATE(Products,item.product_ID).with`stock = stock - ${item.quantity}`.where`ID = ${item.product_ID} and stock >=${item.quantity}`;
                const updatedResult = await SELECT.one(Products,item.product_ID);
                if(result!=1 && !updatedResult)
                    req.reject(404,'Product not found','products');
                else if(result!=1)
                    req.reject(409,'Stock is too low than expected')

                item.unitPrice = updatedResult.price;
            }
        });

        this.before('UPDATE',Orders,async(req)=>{
            
            const {ID,status} = req.data;
            const order = await SELECT.one(Orders,ID);

            if(!order)
                req.reject(404,'Order not found','orders');

            if(status == 'cancelled')
                req.reject(400,'Use the cancelOrder method','orders');

            if(order.status == 'cancelled')
                req.reject(409,'A cancelled order cannot be changed');

        })

        //Action that cancels an order and returns its stock
        this.on('cancelOrder','Orders',async (req) =>{

            const ID = req.params[0].ID;

            // Only one request can change the status, so the stock is returned only once
            const result = await UPDATE(Orders,ID).with`status = 'cancelled'`.where`ID = ${ID} and status != 'cancelled'`;
            const order = await SELECT.one.from(Orders,ID).columns(o => { o('*'), o.items('*') });

            if(!order)
                req.reject(404,'Order not found');
            if(result!=1)
                req.reject(409,'Order is already cancelled');

            // Give the stock of every item back to its product
            for (const item of order.items){
                await UPDATE(Products).with`stock = coalesce(stock, 0) + ${item.quantity}`.where`ID = ${item.product_ID}`;
            }

            return await SELECT.one(Orders,ID);
        })

        return super.init();

    }
}
