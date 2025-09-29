import mongoose from 'mongoose';



// Main Product Schema
const productSchema = new mongoose.Schema({
  id: {
    type: Number,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
    maxlength: [200, 'Product name cannot be more than 200 characters']
  },
  shortDescription: {
    type: String,
    trim: true,
    maxlength: [300, 'Short description cannot be more than 300 characters'],
    default: ''
  },
  description: {
    type: String,
    required: [true, 'Product description is required'],
    trim: true,
    maxlength: [5000, 'Product description cannot be more than 5000 characters']
  },
  price: {
    type: Number,
    required: [true, 'Product price is required'],
    min: [0, 'Price cannot be negative']
  },
  originalPrice: {
    type: Number,
    min: [0, 'Original price cannot be negative'],
    default: null
  },
  isAvailable: {
    type: Boolean,
    required: [true, 'Product availability is required'],
    default: true
  },
  categoryId: {
    type: Number,
    required: [true, 'Category ID is required'],
    ref: 'Category'
  },
  productType: {
    type: String,
    enum: ['product', 'theme'],
    default: 'product',
    required: [true, 'Product type is required']
  },
  
  // FAQ Section
  faqs: [{
    question: {
      type: String,
      required: true,
      trim: true,
      maxlength: [200, 'FAQ question cannot be more than 200 characters']
    },
    answer: {
      type: String,
      required: true,
      trim: true,
      maxlength: [1000, 'FAQ answer cannot be more than 1000 characters']
    }
  }],
  
  // Add-ons/Additional Services
  addOns: [{
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: [100, 'Add-on name cannot be more than 100 characters']
    },
    price: {
      type: Number,
      required: true,
      min: [0, 'Add-on price cannot be negative']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Add-on description cannot be more than 300 characters'],
      default: ''
    }
  }],
  
  mainImage: {
    type: String,
    trim: true,
    default: ''
  },
  detailedImages: {
    type: [String],
    default: []
  },

  isActive: {
    type: Boolean,
    default: true
  },
  featured: {
    type: Boolean,
    default: false
  },
  tags: {
    type: [String],
    default: []
  },
  seoTitle: {
    type: String,
    trim: true,
    maxlength: [60, 'SEO title cannot be more than 60 characters']
  },
  seoDescription: {
    type: String,
    trim: true,
    maxlength: [160, 'SEO description cannot be more than 160 characters']
  },
  metaTitle: {
    type: String,
    trim: true,
    maxlength: [60, 'Meta title cannot be more than 60 characters'],
    default: ''
  },
  metaDescription: {
    type: String,
    trim: true,
    maxlength: [160, 'Meta description cannot be more than 160 characters'],
    default: ''
  }
}, {
  timestamps: {
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  },
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better performance
productSchema.index({ id: 1 });
productSchema.index({ categoryId: 1 });
productSchema.index({ name: 'text', description: 'text' });
productSchema.index({ price: 1 });
productSchema.index({ isAvailable: 1 });
productSchema.index({ isActive: 1 });
productSchema.index({ featured: 1 });
productSchema.index({ productType: 1 });
productSchema.index({ createdAt: -1 });

// Virtual for category population
productSchema.virtual('category', {
  ref: 'Category',
  localField: 'categoryId',
  foreignField: 'id',
  justOne: true
});

// Instance methods
productSchema.methods.isInStock = function() {
  return this.isAvailable;
};

productSchema.methods.setAvailability = function(availability) {
  this.isAvailable = availability;
  return this.save();
};

productSchema.methods.markAsAvailable = function() {
  this.isAvailable = true;
  return this.save();
};

productSchema.methods.markAsUnavailable = function() {
  this.isAvailable = false;
  return this.save();
};



// Static methods
productSchema.statics.findByCategory = function(categoryId) {
  return this.find({ categoryId, isActive: true }).sort({ createdAt: -1 });
};



productSchema.statics.findFeatured = function() {
  return this.find({ featured: true, isActive: true }).sort({ createdAt: -1 });
};

productSchema.statics.searchByText = function(searchText) {
  return this.find({
    $text: { $search: searchText },
    isActive: true
  }).sort({ score: { $meta: 'textScore' } });
};

productSchema.statics.findUnavailable = function() {
  return this.find({ 
    isAvailable: false,
    isActive: true 
  }).sort({ createdAt: -1 });
};

productSchema.statics.findAvailable = function() {
  return this.find({ 
    isAvailable: true,
    isActive: true 
  }).sort({ createdAt: -1 });
};

productSchema.statics.findByType = function(productType) {
  return this.find({ 
    productType,
    isActive: true 
  }).sort({ createdAt: -1 });
};

productSchema.statics.findThemes = function() {
  return this.find({ 
    productType: 'theme',
    isActive: true 
  }).sort({ createdAt: -1 });
};

productSchema.statics.findProducts = function() {
  return this.find({ 
    productType: 'product',
    isActive: true 
  }).sort({ createdAt: -1 });
};

// Pre-save middleware
productSchema.pre('save', function(next) {
  // Auto-generate SEO fields if not provided
  if (!this.seoTitle && this.name) {
    this.seoTitle = this.name.substring(0, 60);
  }
  
  if (!this.seoDescription && this.description) {
    this.seoDescription = this.description.substring(0, 160);
  }
  
  // Dynamic options can be set manually if needed
  
  next();
});

// Auto-generate unique ID for new products
productSchema.pre('save', async function(next) {
  if (this.isNew && !this.id) {
    const lastProduct = await this.constructor.findOne().sort({ id: -1 });
    this.id = lastProduct ? lastProduct.id + 1 : 1;
  }
  next();
});

const Product = mongoose.model('Product', productSchema);

export default Product;