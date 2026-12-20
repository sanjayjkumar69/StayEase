const mongoose = require('mongoose');

const rentalRequestSchema = new mongoose.Schema(
  {
    tenant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected'],
      default: 'Pending',
    },
    message: { type: String, default: '' },
  },
  { timestamps: true }
);

// one request per tenant per property
rentalRequestSchema.index({ tenant: 1, property: 1 }, { unique: true });

module.exports = mongoose.model('RentalRequest', rentalRequestSchema);