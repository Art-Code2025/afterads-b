import express from 'express';
import Product from '../models/Product.js';
import Category from '../models/Category.js';

const router = express.Router();

// Get all products
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      category, 
      featured, 
      search, 
      minPrice, 
      maxPrice, 
      productType,
      sortBy = 'createdAt', 
      sortOrder = 'desc' 
    } = req.query;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const query = { isActive: true };
    
    // Filter by category
    if (category) {
      query.categoryId = parseInt(category);
    }
    
    // Filter by featured
    if (featured === 'true') {
      query.featured = true;
    }
    
    // Filter by product type
    if (productType) {
      query.productType = productType;
    }
    
    // Filter by price range
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }
    
    // Search by text
    if (search) {
      query.$text = { $search: search };
    }
    
    // Sort options
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    const products = await Product.find(query)
      .populate('category')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Product.countDocuments(query);
    
    res.json({
      products,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get featured products
router.get('/featured', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    
    const products = await Product.findFeatured()
      .populate('category')
      .limit(parseInt(limit));
    
    res.json(products);
  } catch (error) {
    console.error('Error fetching featured products:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get products by category
router.get('/category/:categoryId', async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Sort options
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    const products = await Product.findByCategory(parseInt(categoryId))
      .populate('category')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Product.countDocuments({ 
      categoryId: parseInt(categoryId), 
      isActive: true 
    });
    
    res.json({
      products,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching products by category:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Search products
router.get('/search', async (req, res) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;
    
    if (!q) {
      return res.status(400).json({ 
        error: 'Search query required',
        message: 'Please provide a search query'
      });
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const products = await Product.searchByText(q)
      .populate('category')
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Product.countDocuments({ 
      $text: { $search: q }, 
      isActive: true 
    });
    
    res.json({
      products,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error searching products:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get unavailable products
router.get('/unavailable', async (req, res) => {
  try {
    const products = await Product.findUnavailable()
      .populate('category');
    
    res.json(products);
  } catch (error) {
    console.error('Error fetching unavailable products:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get available products
router.get('/available', async (req, res) => {
  try {
    const products = await Product.findAvailable()
      .populate('category');
    
    res.json(products);
  } catch (error) {
    console.error('Error fetching available products:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get product by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const product = await Product.findOne({ id: parseInt(id), isActive: true })
      .populate('category');
    
    if (!product) {
      return res.status(404).json({ 
        error: 'Product not found',
        message: 'Product with this ID does not exist or is inactive'
      });
    }
    
    res.json(product);
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Create new product
router.post('/', async (req, res) => {
  try {
    const {
      name,
      shortDescription,
      description,
      price,
      originalPrice,
      isAvailable,
      categoryId,
      mainImage,
      detailedImages,
      featured,
      tags,
      seoTitle,
      seoDescription,
      metaTitle,
      metaDescription,
      faqs,
      addOns
    } = req.body;
    
    // Validate required fields
    if (!name || !description || !price || !categoryId) {
      return res.status(400).json({ 
        error: 'Validation error',
        message: 'Name, description, price, and category are required'
      });
    }
    
    // Check if category exists
    const category = await Category.findOne({ id: parseInt(categoryId), isActive: true });
    if (!category) {
      return res.status(400).json({ 
        error: 'Invalid category',
        message: 'Category does not exist or is inactive'
      });
    }
    
    // Get the next ID
    const lastProduct = await Product.findOne().sort({ id: -1 });
    const nextId = lastProduct ? lastProduct.id + 1 : 1;
    
    const newProduct = new Product({
      id: nextId,
      name,
      shortDescription,
      description,
      price: parseFloat(price),
      originalPrice: originalPrice ? parseFloat(originalPrice) : null,
      isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
      categoryId: parseInt(categoryId),
      mainImage: mainImage || '',
      detailedImages: detailedImages || [],
      featured: featured || false,
      tags: tags || [],
      seoTitle,
      seoDescription,
      metaTitle,
      metaDescription,
      faqs: faqs || [],
      addOns: addOns || []
    });
    
    const savedProduct = await newProduct.save();
    const populatedProduct = await Product.findOne({ id: savedProduct.id }).populate('category');
    
    res.status(201).json(populatedProduct);
  } catch (error) {
    console.error('Error creating product:', error);
    
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        error: 'Validation error',
        message: 'Invalid product data',
        details: validationErrors
      });
    }
    
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(409).json({
        error: 'Duplicate error',
        message: `Product with this ${field} already exists`
      });
    }
    
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Update product
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    const product = await Product.findOne({ id: parseInt(id) });
    if (!product) {
      return res.status(404).json({ 
        error: 'Product not found',
        message: 'Product with this ID does not exist'
      });
    }
    
    // If categoryId is being updated, check if it exists
    if (updateData.categoryId) {
      const category = await Category.findOne({ id: parseInt(updateData.categoryId), isActive: true });
      if (!category) {
        return res.status(400).json({ 
          error: 'Invalid category',
          message: 'Category does not exist or is inactive'
        });
      }
    }
    
    // Update fields
    Object.keys(updateData).forEach(key => {
      if (updateData[key] !== undefined) {
        if (key === 'price' || key === 'originalPrice') {
          product[key] = parseFloat(updateData[key]);
        } else if (key === 'categoryId') {
          product[key] = parseInt(updateData[key]);
        } else if (key === 'isAvailable') {
          product[key] = Boolean(updateData[key]);
        } else {
          product[key] = updateData[key];
        }
      }
    });
    
    const updatedProduct = await product.save();
    const populatedProduct = await Product.findOne({ id: updatedProduct.id }).populate('category');
    
    res.json(populatedProduct);
  } catch (error) {
    console.error('Error updating product:', error);
    
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        error: 'Validation error',
        message: 'Invalid product data',
        details: validationErrors
      });
    }
    
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Delete product
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const product = await Product.findOne({ id: parseInt(id) });
    if (!product) {
      return res.status(404).json({ 
        error: 'Product not found',
        message: 'Product with this ID does not exist'
      });
    }
    
    await Product.deleteOne({ id: parseInt(id) });
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

export default router;