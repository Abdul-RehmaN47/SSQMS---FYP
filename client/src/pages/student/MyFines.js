import { useState, useEffect } from "react";
import {
  Box, Typography, Paper, Table, TableHead, TableRow, TableCell, TableBody, TableContainer,
  Chip, Button, Stack, Alert, CircularProgress, Dialog, DialogTitle, 
  DialogContent, DialogActions, TextField, Divider
} from "@mui/material";
import WarningAmberIcon  from "@mui/icons-material/WarningAmber";
import CheckCircleIcon   from "@mui/icons-material/CheckCircle";
import PaymentIcon       from "@mui/icons-material/Payment";
import PhoneAndroidIcon  from "@mui/icons-material/PhoneAndroid";
import {
  getMyFines,  initiatePayment, verifyPayment
} from "../../services/fineService";

const reasonLabels = {
  late:       "Late Arrival",
  incomplete: "No Show / Missed Appointment",
  manual:     "Administrative Fine",
};

// ── Payment Dialog ─────────────────────────────────────────────────────────────
function PaymentDialog({ open, onClose, fine, onSuccess }) {
  const [step,   setStep]   = useState("confirm");  // confirm | loading | initiated | done | error
  const [mobile, setMobile] = useState("");
  const [info,   setInfo]   = useState(null);
  const [errMsg, setErrMsg] = useState("");

  const reset = () => { setStep("confirm"); setMobile(""); setInfo(null); setErrMsg(""); };

  const handleInitiate = async () => {
    setErrMsg(""); setStep("loading");
    try {
      const body = mobile ? { mobileNumber: mobile } : {};
      const res  = await initiatePayment(fine._id, body);
      setInfo(res);
      setStep("initiated");
    } catch (e) {
      setErrMsg(e.response?.data?.message || "Could not initiate payment. Please try again.");
      setStep("confirm");
    }
  };

  const handleVerify = async () => {
    setErrMsg(""); setStep("loading");
    try {
      await verifyPayment(fine._id);
      setStep("done");
      setTimeout(() => { onSuccess(); onClose(); reset(); }, 1800);
    } catch (e) {
      const status = e.response?.status;
      const msg    = e.response?.data?.message || "Payment verification failed.";
      if (status === 202) {
        // Still pending — stay on initiated screen
        setErrMsg(msg);
        setStep("initiated");
      } else {
        setErrMsg(msg);
        setStep("confirm");
      }
    }
  };

  const handleClose = () => { reset(); onClose(); };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 800, color: "#1e3c72" }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <PhoneAndroidIcon sx={{ color: "#2e7d32" }} />
          <span>Pay Fine</span>
        </Stack>
      </DialogTitle>

      <DialogContent>
        {step === "confirm" && (
          <Box>
            <Paper sx={{ p: 2, borderRadius: 2, bgcolor: "#f8faff", border: "1px solid #e0e8ff", mb: 2 }}>
              <Typography sx={{ fontWeight: 700 }}>
                Amount Due: <span style={{ color: "#c62828" }}>Rs. {fine?.amount}</span>
              </Typography>
              <Typography sx={{ fontSize: 13, color: "text.secondary", mt: 0.5 }}>
                Reason: {reasonLabels[fine?.reason] || fine?.reason}
              </Typography>
            </Paper>

            <Alert severity="info" sx={{ mb: 2, fontSize: 13 }}>
              Enter your registered mobile number. A payment request will be sent to your
              account. Approve it, then click <b>"Confirm Payment"</b> to complete.
            </Alert>

            <TextField
              fullWidth
              label="Mobile Number"
              placeholder="03xxxxxxxxx"
              value={mobile}
              onChange={e => setMobile(e.target.value)}
              size="small"
              inputProps={{ maxLength: 11 }}
            />

            {errMsg && <Alert severity="error" sx={{ mt: 1.5 }}>{errMsg}</Alert>}
          </Box>
        )}

        {step === "loading" && (
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", py: 4, gap: 2 }}>
            <CircularProgress />
            <Typography sx={{ color: "text.secondary", fontSize: 14 }}>Processing…</Typography>
          </Box>
        )}

        {step === "initiated" && info && (
          <Box>
            <Alert severity="success" sx={{ mb: 2 }}>
              Payment request sent. Please approve it on your mobile, then click
              <b> "Confirm Payment"</b> to complete.
            </Alert>

            <Paper sx={{ p: 2, borderRadius: 2, bgcolor: "#f8faff", border: "1px solid #e0e8ff", mb: 2 }}>
              <Typography sx={{ fontWeight: 700, fontSize: 13, mb: 0.5 }}>Reference Number:</Typography>
              <Typography sx={{ fontFamily: "monospace", fontSize: 13, color: "#1e3c72", wordBreak: "break-all" }}>
                {info.orderId}
              </Typography>
              <Divider sx={{ my: 1 }} />
              <Typography sx={{ fontWeight: 700, fontSize: 13 }}>Amount:</Typography>
              <Typography sx={{ fontSize: 13 }}>Rs. {fine?.amount}</Typography>
            </Paper>

            {errMsg && <Alert severity="warning" sx={{ mt: 1 }}>{errMsg}</Alert>}
          </Box>
        )}

        {step === "done" && (
          <Alert severity="success" sx={{ fontSize: 14 }}>
            Payment confirmed! Your fine has been cleared. You can now book new tickets.
          </Alert>
        )}

        {step === "error" && errMsg && (
          <Alert severity="error">{errMsg}</Alert>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        {step !== "done" && (
          <Button onClick={handleClose} variant="outlined">Cancel</Button>
        )}
        {step === "confirm" && (
          <Button
            onClick={handleInitiate}
            variant="contained"
            disabled={!mobile}
            startIcon={<PhoneAndroidIcon />}
            sx={{ bgcolor: "#2e7d32", "&:hover": { bgcolor: "#1b5e20" } }}
          >
            Send Payment Request
          </Button>
        )}
        {step === "initiated" && (
          <Button
            onClick={handleVerify}
            variant="contained"
            sx={{ bgcolor: "#1e3c72", "&:hover": { bgcolor: "#162d5a" } }}
          >
            Confirm Payment
          </Button>
        )}
        {step === "done" && (
          <Button onClick={handleClose} variant="contained" color="success">
            Close
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function MyFines() {
  const [fines,       setFines]       = useState([]);
  const [totalUnpaid, setTotalUnpaid] = useState(0);
  const [loading,     setLoading]     = useState(true);
  const [msg,         setMsg]         = useState("");
  const [err,         setErr]         = useState("");
  const [dialogFine,  setDialogFine]  = useState(null);

  const fetchFines = async () => {
    try {
      setLoading(true);
      const data = await getMyFines();
      setFines(data.fines || []);
      setTotalUnpaid(data.totalUnpaid || 0);
    } catch {
      setErr("Unable to load fines. Please refresh.");
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchFines(); }, []);

  const handleSuccess = () => {
    setMsg("Payment successful! Your fine has been cleared.");
    fetchFines();
  };

  const methodLabel = {
    easypaisa:    { text: "EasyPaisa",  color: "#2e7d32", bg: "#e8f5e9" },
    demo:         { text: "Online",     color: "#2e7d32", bg: "#e8f5e9" },
    jazzcash:     { text: "JazzCash",   color: "#1565c0", bg: "#e3f2fd" },
    admin_waived: { text: "Waived",     color: "#1565c0", bg: "#e3f2fd" },
    manual:       { text: "Cash",       color: "#555",    bg: "#f5f5f5" },
  };

  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 800, color: "#1e3c72", mb: 0.5 }}>
        My Fines
      </Typography>
      <Typography sx={{ color: "text.secondary", fontSize: 13, mb: 3 }}>
        Outstanding and settled fines for your appointments
      </Typography>

      {msg && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setMsg("")}>{msg}</Alert>}
      {err && <Alert severity="error"   sx={{ mb: 2 }} onClose={() => setErr("")}>{err}</Alert>}

      {totalUnpaid > 0 && (
        <Paper sx={{
          p: 2.5, mb: 3, borderRadius: 2.5,
          bgcolor: "#fff3e0", border: "1px solid #ffcc02",
        }}>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <WarningAmberIcon sx={{ color: "#e65100", fontSize: 28 }} />
            <Box>
              <Typography sx={{ fontWeight: 700, color: "#e65100" }}>
                Outstanding balance: Rs. {totalUnpaid}
              </Typography>
              <Typography sx={{ fontSize: 13, color: "#7c4d00" }}>
                Please clear all fines to book new tickets.
              </Typography>
            </Box>
          </Stack>
        </Paper>
      )}

      {totalUnpaid === 0 && !loading && fines.length > 0 && (
        <Paper sx={{
          p: 2, mb: 3, borderRadius: 2.5,
          bgcolor: "#e8f5e9", border: "1px solid #a5d6a7",
        }}>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <CheckCircleIcon sx={{ color: "#2e7d32" }} />
            <Typography sx={{ fontWeight: 600, color: "#2e7d32" }}>
              No outstanding fines — you can book new tickets.
            </Typography>
          </Stack>
        </Paper>
      )}

      <Paper sx={{ borderRadius: 3, border: "1px solid #eef0f8", overflow: "hidden" }}>
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
            <CircularProgress />
          </Box>
        ) : (
          <TableContainer sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 600 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: "#fafbff" }}>
                {["Reason", "Service", "Date Issued", "Amount", "Status", "Paid Via", "Action"].map(h => (
                  <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {fines.map(f => {
                const method = methodLabel[f.paymentMethod] || null;
                return (
                  <TableRow key={f._id} hover>
                    <TableCell sx={{ fontWeight: 600 }}>
                      {reasonLabels[f.reason] || f.reason}
                    </TableCell>
                    <TableCell sx={{ color: "text.secondary", fontSize: 13 }}>
                      {f.ticket?.serviceType?.replace(/_/g, " ") || "—"}
                      {f.ticket?.scheduledDate && (
                        <Typography sx={{ fontSize: 11, color: "text.secondary" }}>
                          {f.ticket.scheduledDate}
                          {f.ticket.scheduledTime ? ` @ ${f.ticket.scheduledTime}` : ""}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell sx={{ fontSize: 13 }}>
                      {new Date(f.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell sx={{
                      fontWeight: 700,
                      color: f.status === "unpaid" ? "#e53935" : "#2e7d32",
                    }}>
                      Rs. {f.amount}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={f.status === "unpaid" ? "Unpaid" : "Paid"}
                        size="small"
                        sx={{
                          fontWeight: 700, fontSize: 11,
                          bgcolor: f.status === "unpaid" ? "#fce4ec" : "#e8f5e9",
                          color:   f.status === "unpaid" ? "#c62828" : "#2e7d32",
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      {method ? (
                        <Stack spacing={0.3}>
                          <Chip
                            label={method.text}
                            size="small"
                            sx={{ fontSize: 10, bgcolor: method.bg, color: method.color, fontWeight: 700 }}
                          />
                          {f.paidAt && (
                            <Typography sx={{ fontSize: 11, color: "text.secondary" }}>
                              {new Date(f.paidAt).toLocaleDateString()}
                            </Typography>
                          )}
                        </Stack>
                      ) : "—"}
                    </TableCell>
                    <TableCell>
                      {f.status === "unpaid" ? (
                        <Button
                          variant="contained" size="small"
                          startIcon={<PaymentIcon />}
                          onClick={() => setDialogFine(f)}
                          sx={{
                            bgcolor: "#1e3c72",
                            "&:hover": { bgcolor: "#162d5a" },
                            borderRadius: 1.5, fontSize: 11,
                          }}
                        >
                          Pay Now
                        </Button>
                      ) : (
                        <Chip
                          label="Cleared ✓"
                          size="small"
                          sx={{ bgcolor: "#e8f5e9", color: "#2e7d32", fontWeight: 600 }}
                        />
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}

              {fines.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <CheckCircleIcon sx={{ fontSize: 40, color: "#ccc", mb: 1 }} />
                    <Typography sx={{ color: "text.secondary" }}>
                      No fines on record. Keep attending your appointments!
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table></TableContainer>
        )}
      </Paper>

      {dialogFine && (
        <PaymentDialog
          open={!!dialogFine}
          fine={dialogFine}
          onClose={() => setDialogFine(null)}
          onSuccess={handleSuccess}
        />
      )}
    </Box>
  );
}