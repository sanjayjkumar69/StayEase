const express = require('express');
const mongoose = require('mongoose');
const Property = require('../models/Property');
const RentalRequest = require('../models/RentalRequest');
const { protect, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Public feed: available properties only
router.get('/', async (req, res) => {
  try {
    const properties = await Property.find({ isAvailable: true })
      .populate('landlord', 'name email')
      .sort({ createdAt: -1 });
    res.json(properties);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Landlord's own listings (must be defined BEFORE /:id)
router.get('/my-listings', protect, authorizeRoles('Landlord'), async (req, res) => {
  try {
    const properties = await Property.find({ landlord: req.user._id }).sort({ createdAt: -1 });
    res.json(properties);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Single property details (Public)
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid property ID' });
    }

    const property = await Property.findById(req.params.id).populate('landlord', 'name email');
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    res.json(property);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create a new property (Landlord only)
router.post('/', protect, authorizeRoles('Landlord'), async (req, res) => {
  try {
    const { title, description, location, price } = req.body;

    if (!title?.trim() || !description?.trim() || !location?.trim() || price === undefined) {
      return res
        .status(400)
        .json({ message: 'Title, description, location, and price are required' });
    }

    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      return res.status(400).json({ message: 'Price must be a valid positive number' });
    }

    const property = await Property.create({
      title: title.trim(),
      description: description.trim(),
      location: location.trim(),
      price: numericPrice,
      landlord: req.user._id,
    });

    res.status(201).json(property);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update a property (Owner only)
router.put('/:id', protect, authorizeRoles('Landlord'), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid property ID' });
    }

    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    if (property.landlord.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: You do not own this property' });
    }

    const { title, description, location, price, isAvailable } = req.body;

    if (title !== undefined && title.trim()) property.title = title.trim();
    if (description !== undefined && description.trim()) property.description = description.trim();
    if (location !== undefined && location.trim()) property.location = location.trim();
    if (price !== undefined) {
      const numericPrice = Number(price);
      if (Number.isNaN(numericPrice) || numericPrice <= 0) {
        return res.status(400).json({ message: 'Price must be a valid positive number' });
      }
      property.price = numericPrice;
    }
    if (typeof isAvailable === 'boolean') {
      property.isAvailable = isAvailable;
    }

    await property.save();
    res.json(property);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete a property (Owner only)
router.delete('/:id', protect, authorizeRoles('Landlord'), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid property ID' });
    }

    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    if (property.landlord.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: You do not own this property' });
    }

    await RentalRequest.deleteMany({ property: property._id });
    await property.deleteOne();
    res.json({ message: 'Property deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;