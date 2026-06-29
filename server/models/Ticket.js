import mongoose from "mongoose";

const ticketSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    bookingDate: {
      type: String,
      required: true,
      index: true,
    },

    scheduledDate: {
      type: String,
      default: undefined,
      index: true,
    },

    tokenNumber: {
      type: Number,
      default: undefined,
    },

    serviceType: {
      type: String,
      enum: ["result_card", "degree", "general_query", "custom", "fee_clearance"],
      required: true,
    },

    slotMinutes: {
      type: Number,
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "scheduled", "completed", "late", "incomplete", "cancelled"],
      default: "pending",
      index: true,
    },

    scheduledTime: {
      type: String,
      default: undefined,
    },

    customSlotRequest: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

ticketSchema.index({ student: 1, bookingDate: 1 }, { unique: true });

ticketSchema.index(
  { scheduledDate: 1, tokenNumber: 1 },
  {
    unique: true,
    partialFilterExpression: {
      scheduledDate: { $exists: true },
      tokenNumber: { $exists: true },
    },
  }
);

export default mongoose.model("Ticket", ticketSchema);