import cds from '@sap/cds';

export default class CatalogService extends cds.ApplicationService {

    init() {

        const { Products } = this.entities;

        this.before(['CREATE', 'UPDATE'], Products, (req) => {

            const { name, price, stock } = req.data;

            // A PATCH contains only the changed fields, so skip required fields that were not sent
            const mustCheck = (field) => req.event === 'CREATE' || field in req.data;

            if (mustCheck('name') && !name?.trim()) req.error(400, 'Name is required', 'name');
            if (mustCheck('price') && !(price > 0)) req.error(400, 'Price is required and must be greater than 0', 'price');
            if (stock < 0) req.error(400, 'Stock cannot be negative', 'stock');

        });

        return super.init();

    }
}
