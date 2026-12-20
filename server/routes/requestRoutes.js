const express = require('express');
const mongoose = require('mongoose');
const RentalRequest = require('../models/RentalRequest');
const Property = require('../models/Property');
const { protect, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Tenant submits a rental request
router.post('/', protect, authorizeRoles('Tenant'), async (req, res) => {
  try {
    const { propertyId, message } = req.body;

    if (!propertyId || !mongoose.Types.ObjectId.isValid(propertyId)) {
      return res.status(400).json({ message: 'A valid propertyId is required' });
    }

    const property = await Property.findById(propertyId);
    if (!property || !property.isAvailable) {
      return res.status(404).json({ message: 'Property not found or unavailable' });
    }

    const existing = await RentalRequest.findOne({
      tenant: req.user._id,
      property: propertyId,
    });
    if (existing) {
      return res
        .status(400)
        .json({ message: 'You have already submitted a request for this property' });
    }

    const request = await RentalRequest.create({
      tenant: req.user._id,
      property: propertyId,
      message: message?.trim() || 'Interested in renting this property.',
      status: 'Pending',
    });

    res.status(201).json(request);
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(400)
        .json({ message: 'You have already submitted a request for this property' });
    }
    res.status(500).json({ message: error.message });
  }
});

// Tenant views their own submitted requests
router.get('/my-requests', protect, authorizeRoles('Tenant'), async (req, res) => {
  try {
    const requests = await RentalRequest.find({ tenant: req.user._id })
      .populate('property', 'title location price isAvailable')
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Landlord views pending requests for their own properties
router.get('/my-properties', protect, authorizeRoles('Landlord'), async (req, res) => {
  try {
    const ownedProperties = await Property.find({ landlord: req.user._id }).select('_id');
    const propertyIds = ownedProperties.map((p) => p._id);

    const requests = await RentalRequest.find({
      property: { $in: propertyIds },
      status: 'Pending',
    })
      .populate('property', 'title location price')
      .populate('tenant', 'name email')
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Landlord accepts or rejects a request for their own property
router.patch('/:id/status', protect, authorizeRoles('Landlord'), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid request ID' });
    }

    const { status } = req.body;
    if (!['Accepted', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be Accepted or Rejected' });
    }

    const rentalRequest = await RentalRequest.findById(req.params.id).populate('property');
    if (!rentalRequest) {
      return res.status(404).json({ message: 'Rental request not found' });
    }

    if (!rentalRequest.property) {
      return res.status(404).json({ message: 'Associated property no longer exists' });
    }

    if (rentalRequest.property.landlord.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: You do not own this property' });
    }

    if (rentalRequest.status !== 'Pending') {
      return res.status(400).json({ message: `Request is already ${rentalRequest.status}` });
    }

    rentalRequest.status = status;
    await rentalRequest.save();

    if (status === 'Accepted') {
      rentalRequest.property.isAvailable = false;
      await rentalRequest.property.save();

      // Auto-reject all other pending requests for this property
      await RentalRequest.updateMany(
        {
          property: rentalRequest.property._id,
          _id: { $ne: rentalRequest._id },
          status: 'Pending',
        },
        { status: 'Rejected' }
      );
    }

    res.json(rentalRequest);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;