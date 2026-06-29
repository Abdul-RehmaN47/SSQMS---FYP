import mongoose from "mongoose";

const fineSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // ticket is optional — admin may issue fines manually
    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Ticket",
      default: null,
    },

    amount: {
      type: Number,
      required: true,
      default: 200,
      min: 1,
    },

    reason: {
      type: String,
      enum: ["late", "incomplete", "manual"],
      required: true,
    },

    status: {
      type: String,
      enum: ["unpaid", "paid"],
      default: "unpaid",
      index: true,
    },

    // Payment tracking
    paymentMethod: {
      type: String,
      // "demo" = FYP demo/evaluation mode (no real gateway needed)
      enum: ["easypaisa", "jazzcash", "demo", "admin_waived", "manual", null],
      default: null,
    },

    // Gateway transaction reference
    transactionId: {
      type: String,
      default: null,
    },

    // Pending payment state (used by gateway flow before confirmation)
    pendingOrderId: {
      type: String,
      default: null,
    },

    pendingTransactionId: {
      type: String,
      default: null,
    },

    paidAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Fine", fineSchema);