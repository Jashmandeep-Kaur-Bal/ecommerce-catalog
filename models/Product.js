const mongoose = require("mongoose");

/* ================= REVIEW SCHEMA ================= */
const reviewSchema = new mongoose.Schema({
  userId: {
    type: String,   // ✅ Changed from ObjectId to String
    required: true
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  comment: {
    type: String
  }
});

/* ================= VARIANT SCHEMA ================= */
const variantSchema = new mongoose.Schema({
  sku: {
    type: String,
    required: true
  },
  color: String,
  price: Number,
  stock: {
    type: Number,
    default: 0
  }
});

/* ================= PRODUCT SCHEMA ================= */
const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      index: true
    },
    category: {
      type: String,
      index: true
    },
    variants: [variantSchema],
    reviews: [reviewSchema],
    avgRating: {
      type: Number,
      default: 0
    }
  },
  { timestamps: true }
);

/* ================= INDEXING ================= */
productSchema.index({ category: 1 });
productSchema.index({ "variants.sku": 1 });

/* ================= CALCULATE AVERAGE RATING ================= */
productSchema.statics.calculateAverageRating = async function (productId) {
  const result = await this.aggregate([
    { $match: { _id: new mongoose.Types.ObjectId(productId) } },
    { $unwind: "$reviews" },
    {
      $group: {
        _id: "$_id",
        avgRating: { $avg: "$reviews.rating" }
      }
    }
  ]);

  await this.findByIdAndUpdate(productId, {
    avgRating: result[0] ? result[0].avgRating : 0
  });
};

/* ================= ATOMIC STOCK UPDATE ================= */
productSchema.methods.updateStock = async function (sku, quantity) {
  const variant = this.variants.find(v => v.sku === sku);

  if (!variant) throw new Error("Variant not found");
  if (variant.stock < quantity) throw new Error("Insufficient stock");

  variant.stock -= quantity;
  await this.save();
};

module.exports = mongoose.model("Product", productSchema);