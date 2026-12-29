import cds from '@sap/cds';
import { SELECT, UPDATE } from '@sap/cds/lib/ql/cds-ql.js';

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

            if(!quantity || quantity<=0) req.error(400,'Quantity cant be less than 0 or equal to zero','quantity');

            await UPDATE(Products,ID).with({stock:{'+=':quantity}});

            const updatedResult = await SELECT.one(Products,ID);
            return updatedResult;
        })

        return super.init();

    }
}
