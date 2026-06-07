import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { requireAdmin } from '../middleware/admin.js';

const router = express.Router();

// Robust paths parsing for all node engines
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const productsPath = path.join(__dirname, '../data/products.json');

let products = [];
try {
  products = JSON.parse(fs.readFileSync(productsPath, 'utf8'));
} catch (e) {
  console.error("Failed to load products.json seed file:", e);
}

// GET /api/products - get list with filters, search, sorting and pagination
router.get('/', (req, res, next) => {
  try {
    let result = [...products];

    // 1. Filtering
    const category = req.query.category;
    if (category && category.toLowerCase() !== 'all') {
      result = result.filter(p => p.category.toLowerCase() === category.toLowerCase());
    }

    const brand = req.query.brand;
    if (brand && brand.toLowerCase() !== 'all') {
      result = result.filter(p => p.brand.toLowerCase() === brand.toLowerCase());
    }

    if (req.query.new === 'true') {
      result = result.filter(p => p.newArrival);
    }

    if (req.query.featured === 'true') {
      result = result.filter(p => p.featured);
    }

    // 2. Keyword Search
    const search = req.query.search;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(p => 
        p.name.toLowerCase().includes(q) || 
        p.brand.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    }

    // 3. Sorting
    const sort = req.query.sort || 'featured';
    switch (sort) {
      case 'price-asc':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        result.sort((a, b) => b.rating - a.rating);
        break;
      case 'new':
        // Sort new arrivals first
        result.sort((a, b) => (b.newArrival ? 1 : 0) - (a.newArrival ? 1 : 0));
        break;
      case 'featured':
      default:
        // Sort featured first
        result.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
        break;
    }

    // 4. Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 8;
    const startIndex = 0;
    const endIndex = page * limit;

    const totalProducts = result.length;
    const paginatedProducts = result.slice(startIndex, endIndex);

    res.status(200).json({
      status: 200,
      total: totalProducts,
      page,
      limit,
      hasMore: endIndex < totalProducts,
      products: paginatedProducts
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:id - get single product detail
router.get('/:id', (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const product = products.find(p => p.id === id);

    if (!product) {
      return res.status(404).json({
        status: 404,
        error: 'Not Found',
        message: `Product with ID ${req.params.id} does not exist in the vault.`
      });
    }

    res.status(200).json(product);
  } catch (err) {
    next(err);
  }
});

// POST /api/products - Create a new product (Admin Only)
router.post('/', requireAdmin, (req, res, next) => {
  try {
    const { name, brand, price, category, image, description, specs, sizes, colors } = req.body;
    
    if (!name || !price || !category) {
      return res.status(400).json({
        status: 400,
        error: 'Bad Request',
        message: 'Product name, price, and category are required.'
      });
    }

    const id = products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;
    const newProduct = {
      id,
      name,
      brand: brand || 'Generic',
      price: parseFloat(price),
      category,
      image: image || '/images/hero_stadium_1779502088670.png',
      description: description || '',
      specs: specs || {},
      sizes: sizes || [],
      colors: colors || [],
      rating: 5.0,
      featured: false,
      newArrival: true,
      reviews: []
    };

    products.push(newProduct);
    res.status(201).json(newProduct);
  } catch (err) {
    next(err);
  }
});

// PUT /api/products/:id - Update an existing product (Admin Only)
router.put('/:id', requireAdmin, (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const index = products.findIndex(p => p.id === id);

    if (index === -1) {
      return res.status(404).json({
        status: 404,
        error: 'Not Found',
        message: `Product with ID ${req.params.id} not found.`
      });
    }

    const existingProduct = products[index];
    const updatedProduct = {
      ...existingProduct,
      ...req.body,
      id // enforce immutable ID
    };

    products[index] = updatedProduct;
    res.status(200).json(updatedProduct);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/products/:id - Delete a product (Admin Only)
router.delete('/:id', requireAdmin, (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const index = products.findIndex(p => p.id === id);

    if (index === -1) {
      return res.status(404).json({
        status: 404,
        error: 'Not Found',
        message: `Product with ID ${req.params.id} not found.`
      });
    }

    products.splice(index, 1);
    res.status(200).json({
      status: 200,
      message: `Product with ID ${id} deleted successfully from the vault.`
    });
  } catch (err) {
    next(err);
  }
});

export default router;
