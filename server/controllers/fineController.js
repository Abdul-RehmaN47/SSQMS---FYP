import Fine from "../models/Fine.js";
import Notification from "../models/Notification.js";

// ─────────────────────────────────────────────────────────────────────────────
// PAYMENT MODE  (set in .env)
//
//   PAYMENT_MODE=demo        → Full UI flow with fake credentials, no real API
//                              call is made. Perfect for FYP evaluation.
//
//   PAYMENT_MODE=easypaisa   → Real EasyPaisa MA (Mobile Account) API.
//                              Requires EASYPAISA_USERNAME / _PASSWORD / _STORE_ID
//
// The frontend receives a `mode` field in every response so it can show the
// correct UI (demo badge vs real payment badge).
// ─────────────────────────────────────────────────────────────────────────────

const PAYMENT_MODE = () =>
  (process.env.PAYMENT_MODE || "demo").toLowerCase();

// EasyPaisa endpoints
const EP_URLS = {
  sandbox: {
    ma:      "https://easypaystg.easypaisa.com.pk/easypay-service/rest/v4/initiate-ma-transaction",
    inquiry: "https://easypaystg.easypaisa.com.pk/easypay-service/rest/v4/inquire-transaction",
  },
  production: {
    ma:      "https://easypay.easypaisa.com.pk/easypay-service/rest/v4/initiate-ma-transaction",
    inquiry:  "https://easypay.easypaisa.com.pk/easypay-service/rest/v4/inquire-transaction",
  },
};

const getEPEnv = () =>
  (process.env.EASYPAISA_ENV || "sandbox") === "production" ? "production" : "sandbox";

const epCredentials = () =>
  Buffer.from(
    `${process.env.EASYPAISA_USERNAME || "demo_user"}:${process.env.EASYPAISA_PASSWORD || "demo_pass"}`
  ).toString("base64");

// ── GET /api/fines/my ─────────────────────────────────────────────────────────
export const myFines = async (req, res) => {
  try {
    const fines = await Fine.find({ student: req.user._id })
      .populate("ticket", "serviceType bookingDate scheduledDate scheduledTime tokenNumber")
      .sort({ createdAt: -1 });

    const totalUnpaid = fines
      .filter((f) => f.status === "unpaid")
      .reduce((sum, f) => sum + f.amount, 0);

    res.json({ fines, totalUnpaid });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ── POST /api/fines/initiate-payment/:id ─────────────────────────────────────
// DEMO MODE  → immediately returns a "mock initiated" response with a fake
//              transaction reference. No real API call. No credentials needed.
//
// REAL MODE  → calls EasyPaisa MA API, returns response code.
export const initiatePayment = async (req, res) => {
  try {
    const fine = await Fine.findById(req.params.id);
    if (!fine) return res.status(404).json({ message: "Fine not found" });

    if (fine.student.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
    if (fine.status === "paid") {
      return res.status(400).json({ message: "Fine is already paid" });
    }

    const mode = PAYMENT_MODE();

    // ── DEMO MODE ────────────────────────────────────────────────────────────
    if (mode === "demo") {
      const demoOrderId = `DEMO-FINE-${fine._id}-${Date.now()}`;
      fine.pendingOrderId = demoOrderId;
      await fine.save();

      return res.json({
        mode: "demo",
        message: "DEMO: Payment request simulated (no real money moved). Click 'Confirm Payment' to complete.",
        orderId: demoOrderId,
        amount: fine.amount,
        instructions: [
          "This is FYP demo mode — a real EasyPaisa PIN request would appear on the student's phone here.",
          "After approval, the student clicks 'Confirm Payment' to mark the fine as paid.",
          "To enable real payments, set PAYMENT_MODE=easypaisa in .env with valid credentials.",
        ],
      });
    }

    // ── REAL EASYPAISA MODE ──────────────────────────────────────────────────
    const { mobileNumber } = req.body;
    if (!mobileNumber) {
      return res.status(400).json({ message: "EasyPaisa mobile number is required (03xxxxxxxxx)" });
    }
    if (!/^03\d{9}$/.test(mobileNumber.replace(/\s/g, ""))) {
      return res.status(400).json({ message: "Mobile number must be 11 digits: 03xxxxxxxxx" });
    }

    const orderId  = `FINE-${fine._id}-${Date.now()}`;
    const storeId  = process.env.EASYPAISA_STORE_ID || "";
    const apiUrl   = EP_URLS[getEPEnv()].ma;

    const payload = {
      orderId,
      storeId,
      transactionAmount: fine.amount.toFixed(2),
      transactionType: "MA",
      mobileAccountNo: mobileNumber.replace(/\s/g, ""),
      emailAddress: req.user.email || "",
    };

    const epResponse = await fetch(apiUrl, {
      method: "POST",
      headers: {
        credentials: epCredentials(),
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    const epData = await epResponse.json();

    if (epData.responseCode !== "0000") {
      return res.status(400).json({
        mode: "easypaisa",
        message: `EasyPaisa error: ${epData.responseDesc || "Transaction initiation failed"}`,
        responseCode: epData.responseCode,
      });
    }

    fine.pendingOrderId = orderId;
    fine.pendingTransactionId = epData.transactionId || null;
    await fine.save();

    return res.json({
      mode: "easypaisa",
      message: "EasyPaisa PIN request sent to your mobile. Approve it in the EasyPaisa app then click Confirm.",
      orderId,
      transactionId: epData.transactionId,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ── POST /api/fines/verify-payment/:id ───────────────────────────────────────
// DEMO MODE  → instantly marks fine as paid with a fake transaction ID.
// REAL MODE  → inquires EasyPaisa transaction status and marks paid on "PAID".
export const verifyPayment = async (req, res) => {
  try {
    const fine = await Fine.findById(req.params.id);
    if (!fine) return res.status(404).json({ message: "Fine not found" });

    if (fine.student.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
    if (fine.status === "paid") {
      return res.json({ message: "Fine was already marked as paid", fine });
    }

    const mode = PAYMENT_MODE();

    // ── DEMO MODE ────────────────────────────────────────────────────────────
    if (mode === "demo") {
      fine.status = "paid";
      fine.paidAt = new Date();
      fine.paymentMethod = "demo";
      fine.transactionId = `DEMO-TXN-${Date.now()}`;
      fine.pendingOrderId = null;
      fine.pendingTransactionId = null;
      await fine.save();

      await Notification.create({
        user: fine.student,
        title: "Fine Paid (Demo Mode)",
        message: `Your fine of Rs. ${fine.amount} has been cleared in demo mode. Transaction: ${fine.transactionId}`,
        type: "fine",
        link: "/student/fines",
      });

      return res.json({
        mode: "demo",
        message: "DEMO: Fine marked as paid successfully! (No real transaction processed)",
        fine,
      });
    }

    // ── REAL EASYPAISA MODE ──────────────────────────────────────────────────
    const orderId = fine.pendingOrderId;
    if (!orderId) {
      return res.status(400).json({ message: "No pending EasyPaisa transaction. Please initiate payment first." });
    }

    const storeId    = process.env.EASYPAISA_STORE_ID || "";
    const inquiryUrl = EP_URLS[getEPEnv()].inquiry;

    const inquiryResponse = await fetch(inquiryUrl, {
      method: "POST",
      headers: {
        credentials: epCredentials(),
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ orderId, storeId }),
    });

    const inquiryData = await inquiryResponse.json();
    const txStatus = (inquiryData.transactionStatus || "").toUpperCase();

    if (txStatus === "PAID") {
      fine.status = "paid";
      fine.paidAt = new Date();
      fine.paymentMethod = "easypaisa";
      fine.transactionId = inquiryData.transactionId || orderId;
      fine.pendingOrderId = null;
      fine.pendingTransactionId = null;
      await fine.save();

      await Notification.create({
        user: fine.student,
        title: "Fine Paid via EasyPaisa",
        message: `Your fine of Rs. ${fine.amount} has been paid via EasyPaisa. Transaction: ${fine.transactionId}`,
        type: "fine",
        link: "/student/fines",
      });

      return res.json({ mode: "easypaisa", message: "Fine paid successfully via EasyPaisa!", fine });
    }

    if (txStatus === "PENDING") {
      return res.status(202).json({
        mode: "easypaisa",
        message: "Transaction is still pending. Please approve the PIN in your EasyPaisa app, then try again.",
        transactionStatus: txStatus,
      });
    }

    return res.status(400).json({
      mode: "easypaisa",
      message: `EasyPaisa payment ${txStatus.toLowerCase()}. Please try again.`,
      transactionStatus: txStatus,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ── GET /api/fines/payment-mode ───────────────────────────────────────────────
// Frontend calls this once on load to know whether to show "Demo" or "EasyPaisa"
export const getPaymentMode = async (_req, res) => {
  const mode = PAYMENT_MODE();
  res.json({
    mode,
    label: mode === "demo" ? "Demo Payment (FYP Evaluation Mode)" : "EasyPaisa Mobile Account",
    isDemo: mode === "demo",
  });
};

// ── POST /api/fines/pay/:id  (manual/cash fallback) ───────────────────────────
export const payFine = async (req, res) => {
  try {
    const fine = await Fine.findById(req.params.id);
    if (!fine) return res.status(404).json({ message: "Fine not found" });
    if (fine.student.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }
    if (fine.status === "paid") return res.status(400).json({ message: "Fine already paid" });

    fine.status = "paid";
    fine.paidAt = new Date();
    fine.paymentMethod = "manual";
    await fine.save();

    await Notification.create({
      user: fine.student,
      title: "Fine Paid",
      message: `Your fine of Rs. ${fine.amount} has been marked as paid.`,
      type: "fine",
      link: "/student/fines",
    });

    res.json({ message: "Fine paid successfully", fine });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ── GET /api/fines/all  (admin) ────────────────────────────────────────────────
export const getAllFines = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Fine.countDocuments(filter);

    const fines = await Fine.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate("student", "fullName rollNo email")
      .populate("ticket", "serviceType bookingDate scheduledDate scheduledTime");

    res.json({ fines, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ── PATCH /api/fines/waive/:id  (admin) ────────────────────────────────────────
export const waiveFine = async (req, res) => {
  try {
    const fine = await Fine.findById(req.params.id).populate("student", "fullName _id");
    if (!fine) return res.status(404).json({ message: "Fine not found" });
    if (fine.status === "paid") return res.status(400).json({ message: "Fine is already paid/waived" });

    fine.status = "paid";
    fine.paidAt = new Date();
    fine.paymentMethod = "admin_waived";
    await fine.save();

    if (fine.student?._id) {
      await Notification.create({
        user: fine.student._id,
        title: "Fine Waived",
        message: `Your fine of Rs. ${fine.amount} has been waived by the admin.`,
        type: "fine",
        link: "/student/fines",
      });
    }

    res.json({ message: "Fine waived successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ── GET /api/fines/stats  (admin) ──────────────────────────────────────────────
export const getFineStats = async (req, res) => {
  try {
    const [totalFines, unpaidFines, paidFines, totalAmountAgg, unpaidAmountAgg,
           collectedAmountAgg, byPaymentMethod] = await Promise.all([
      Fine.countDocuments(),
      Fine.countDocuments({ status: "unpaid" }),
      Fine.countDocuments({ status: "paid" }),
      Fine.aggregate([{ $group: { _id: null, total: { $sum: "$amount" } } }]),
      Fine.aggregate([{ $match: { status: "unpaid" } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
      Fine.aggregate([{ $match: { status: "paid" } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
      Fine.aggregate([
        { $match: { status: "paid" } },
        { $group: { _id: "$paymentMethod", count: { $sum: 1 }, total: { $sum: "$amount" } } },
      ]),
    ]);

    res.json({
      totalFines,
      unpaidFines,
      paidFines,
      totalAmount: totalAmountAgg[0]?.total || 0,
      unpaidAmount: unpaidAmountAgg[0]?.total || 0,
      collectedAmount: collectedAmountAgg[0]?.total || 0,
      byPaymentMethod,
      currentPaymentMode: PAYMENT_MODE(),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};