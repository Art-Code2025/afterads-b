import express from 'express';
import Category from '../models/Category.js';

const router = express.Router();

// Get all categories
router.get('/', async (req, res) => {
  try {
    const { categoryType } = req.query;
    const query = { isActive: true };
    
    // Filter by category type
    if (categoryType) {
      query.categoryType = categoryType;
    }
    
    const categories = await Category.find(query)
      .sort({ order: 1, name: 1 })
      .populate('subcategories')
      .populate('productsCount');
    
    res.json(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get main categories (no parent)
router.get('/main', async (req, res) => {
  try {
    const categories = await Category.findMainCategories()
      .populate('subcategories')
      .populate('productsCount');
    
    res.json(categories);
  } catch (error) {
    console.error('Error fetching main categories:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get subcategories by parent ID
router.get('/subcategories/:parentId', async (req, res) => {
  try {
    const { parentId } = req.params;
    const categories = await Category.findSubcategories(parseInt(parentId))
      .populate('productsCount');
    
    res.json(categories);
  } catch (error) {
    console.error('Error fetching subcategories:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Get category by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const category = await Category.findOne({ id: parseInt(id), isActive: true })
      .populate('parent')
      .populate('subcategories')
      .populate('productsCount');
    
    if (!category) {
      return res.status(404).json({ 
        error: 'Category not found',
        message: 'Category with this ID does not exist or is inactive'
      });
    }
    
    res.json(category);
  } catch (error) {
    console.error('Error fetching category:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Create new category
router.post('/', async (req, res) => {
  try {
    const { name, description, image, parentId, order, seoTitle, seoDescription } = req.body;
    
    if (!name) {
      return res.status(400).json({ 
        error: 'Validation error',
        message: 'Category name is required'
      });
    }
    
    // Get the next ID
    const lastCategory = await Category.findOne().sort({ id: -1 });
    const nextId = lastCategory ? lastCategory.id + 1 : 1;
    
    const newCategory = new Category({
      id: nextId,
      name,
      description,
      image,
      parentId: parentId || null,
      order: order || 0,
      seoTitle,
      seoDescription
    });
    
    const savedCategory = await newCategory.save();
    res.status(201).json(savedCategory);
  } catch (error) {
    console.error('Error creating category:', error);
    
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        error: 'Validation error',
        message: 'Invalid category data',
        details: validationErrors
      });
    }
    
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(409).json({
        error: 'Duplicate error',
        message: `Category with this ${field} already exists`
      });
    }
    
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Update category
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, image, parentId, order, seoTitle, seoDescription, isActive } = req.body;
    
    const category = await Category.findOne({ id: parseInt(id) });
    if (!category) {
      return res.status(404).json({ 
        error: 'Category not found',
        message: 'Category with this ID does not exist'
      });
    }
    
    // Update fields
    if (name !== undefined) category.name = name;
    if (description !== undefined) category.description = description;
    if (image !== undefined) category.image = image;
    if (parentId !== undefined) category.parentId = parentId || null;
    if (order !== undefined) category.order = order;
    if (seoTitle !== undefined) category.seoTitle = seoTitle;
    if (seoDescription !== undefined) category.seoDescription = seoDescription;
    if (isActive !== undefined) category.isActive = isActive;
    
    const updatedCategory = await category.save();
    res.json(updatedCategory);
  } catch (error) {
    console.error('Error updating category:', error);
    
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        error: 'Validation error',
        message: 'Invalid category data',
        details: validationErrors
      });
    }
    
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

// Delete category
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const category = await Category.findOne({ id: parseInt(id) });
    if (!category) {
      return res.status(404).json({ 
        error: 'Category not found',
        message: 'Category with this ID does not exist'
      });
    }
    
    // Check if category has subcategories
    const subcategories = await Category.find({ parentId: parseInt(id) });
    if (subcategories.length > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete category',
        message: 'Category has subcategories. Please delete or move subcategories first.'
      });
    }
    
    await Category.deleteOne({ id: parseInt(id) });
    res.json({ message: 'Category deleted successfully' });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: error.message 
    });
  }
});

export default router;