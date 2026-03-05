const express = require("express");
const Product = require("../models/Product");
const router = express.Router();

/* ================= CREATE PRODUCT ================= */
router.post("/", async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= ADD REVIEW ================= */
router.post("/:id/review", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    const { userId, rating, comment } = req.body;

    product.reviews.push({ userId, rating, comment });

    await product.save();

    // ✅ Recalculate average rating
    await Product.calculateAverageRating(product._id);

    // Return updated product
    const updatedProduct = await Product.findById(req.params.id);

    res.json(updatedProduct);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/* ================= UPDATE STOCK ================= */
router.post("/:id/stock", async (req, res) => {
  try {
    const { sku, quantity } = req.body;

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    await product.updateStock(sku, quantity);

    res.json(product);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= LOW STOCK AGGREGATION ================= */
router.get("/low-stock", async (req, res) => {
  try {
    const lowStockProducts = await Product.aggregate([
      { $unwind: "$variants" },
      { $match: { "variants.stock": { $lt: 5 } } },
      {
        $group: {
          _id: "$_id",
          name: { $first: "$name" },
          variants: { $push: "$variants" }
        }
      }
    ]);

    res.json({ lowStockProducts });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= CATEGORY AVERAGE RATINGS ================= */
router.get("/category-ratings", async (req, res) => {
  try {
    const categoryRatings = await Product.aggregate([
      { $unwind: { path: "$reviews", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: "$category",
          avgCategoryRating: { $avg: "$reviews.rating" }
        }
      }
    ]);

    res.json({ categoryRatings });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= GET ALL PRODUCTS ================= */
router.get("/", async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;