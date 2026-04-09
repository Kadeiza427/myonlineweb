const router       = require('express').Router();
const Product      = require('../models/Product');
const fallback     = require('../data/products');
const { isDBAvailable } = require('../db');

// In-memory overrides (availability + price) for fallback products
const availabilityOverrides = {};
const priceOverrides        = {};
const deletedProductNames   = new Set();

function applyProductOverrides(p) {
    const obj = { ...p };
    if (availabilityOverrides[p.name] !== undefined) obj.available = availabilityOverrides[p.name];
    else obj.available = p.available !== false;
    const po = priceOverrides[p.name];
    if (po) { obj.price = po.price; obj.originalPrice = po.originalPrice; }
    return obj;
}

// Public: list products
router.get('/', async (req, res) => {
    const category = (req.query.category || '').toLowerCase();
    let products = [];

    if (isDBAvailable()) {
        const dbProducts = await Product.find().lean().catch(() => []);
        const dbNames    = new Set(dbProducts.map(p => p.name));
        const extra      = fallback
            .filter(p => !dbNames.has(p.name) && !deletedProductNames.has(p.name))
            .map(applyProductOverrides);
        products = [
            ...dbProducts.map(applyProductOverrides),
            ...extra
        ];
    } else {
        products = fallback
            .filter(p => !deletedProductNames.has(p.name))
            .map(applyProductOverrides);
    }

    if (category && category !== 'all')
        products = products.filter(p => (p.category || '').toLowerCase() === category);

    res.json(products);
});

module.exports = { router, availabilityOverrides, priceOverrides, deletedProductNames, applyProductOverrides };
