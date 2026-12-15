"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  CreditCard,
  Lock,
  AlertTriangle,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import type { DiagnosticReport } from "@/lib/api/diagnostic-reports";
import {
  getPaymentGatewayStatus,
  createPaymentIntent,
  confirmPayment,
} from "@/lib/api/prescriptions-and-payments";

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPaymentSuccess: () => void;
  testResult: DiagnosticReport;
  amount: number;
}

export function PaymentModal({
  isOpen,
  onClose,
  onPaymentSuccess,
  testResult,
  amount,
}: PaymentModalProps) {
  const [provider, setProvider] = useState<"stripe" | "razorpay">("stripe");
  const [gatewayStatus, setGatewayStatus] = useState<{
    stripeConfigured: boolean;
    razorpayConfigured: boolean;
  } | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [pendingPaymentId, setPendingPaymentId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setCheckingStatus(true);
    setError(null);
    getPaymentGatewayStatus()
      .then((res) => {
        if (active) {
          setGatewayStatus(res);
          if (!res.stripeConfigured && res.razorpayConfigured) {
            setProvider("razorpay");
          }
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to check payment gateway status."
          );
        }
      })
      .finally(() => {
        if (active) setCheckingStatus(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  const isSelectedConfigured =
    provider === "stripe"
      ? Boolean(gatewayStatus?.stripeConfigured)
      : Boolean(gatewayStatus?.razorpayConfigured);

  const handleInitiatePayment = async () => {
    setError(null);
    setProcessing(true);
    try {
      const intent = await createPaymentIntent({
        reportId: testResult.id,
        provider,
        amount,
        currency: "INR",
      });
      setPendingPaymentId(intent.paymentId);
      toast.info(
        `Payment intent created (${intent.externalReference}). Complete checkout and confirm settlement.`
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Payment initiation failed.";
      setError(msg);
      toast.error(msg);
    } finally {
      setProcessing(false);
    }
  };

  const handleVerifySettlement = async () => {
    if (!pendingPaymentId) return;
    setError(null);
    setProcessing(true);
    try {
      const res = await confirmPayment({ paymentId: pendingPaymentId });
      if (res.status === "paid") {
        toast.success("Payment verified and recorded.");
        onPaymentSuccess();
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Unable to verify payment status.";
      setError(msg);
      toast.error(msg);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg border-[#E5EAF1] bg-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#12345B]">
            <CreditCard className="h-5 w-5 text-[#2563EB]" />
            Laboratory Diagnostic Billing
          </DialogTitle>
          <DialogDescription className="text-xs text-[#64748B]">
            Report {testResult.fhirId} • {testResult.labName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-xl border border-[#E5EAF1] bg-[#F5F8FC] p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#64748B]">Diagnostic Panel</span>
              <span className="font-medium text-[#172B4D]">
                {testResult.testName}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Laboratory</span>
              <span className="font-medium text-[#172B4D]">
                {testResult.labName}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#E5EAF1] font-semibold">
              <span className="text-[#12345B]">Invoice Total</span>
              <span className="text-[#12345B]">₹{amount}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Button
              type="button"
              variant={provider === "stripe" ? "default" : "outline"}
              className={
                provider === "stripe"
                  ? "bg-[#12345B] text-white"
                  : "border-[#E5EAF1]"
              }
              onClick={() => setProvider("stripe")}
            >
              Stripe
            </Button>
            <Button
              type="button"
              variant={provider === "razorpay" ? "default" : "outline"}
              className={
                provider === "razorpay"
                  ? "bg-[#12345B] text-white"
                  : "border-[#E5EAF1]"
              }
              onClick={() => setProvider("razorpay")}
            >
              Razorpay
            </Button>
          </div>

          {checkingStatus ? (
            <div className="flex items-center justify-center py-4 text-xs text-[#64748B] gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Checking configured payment gateway credentials...
            </div>
          ) : !isSelectedConfigured ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#E9A23B]" />
              <div>
                <p className="font-semibold">
                  Payment gateway credentials not configured
                </p>
                <p className="mt-1">
                  To process real {provider === "stripe" ? "Stripe" : "Razorpay"}{" "}
                  payments, configure{" "}
                  <code className="font-mono">
                    {provider === "stripe"
                      ? "STRIPE_SECRET_KEY"
                      : "RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET"}
                  </code>{" "}
                  in <code className="font-mono">backend/.env</code>. Simulated
                  payment approvals are disabled.
                </p>
              </div>
            </div>
          ) : null}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-[#DC4C4C]">
              {error}
            </div>
          )}

          <div className="flex items-center justify-center gap-1.5 text-xs text-[#64748B]">
            <Lock className="h-3.5 w-3.5" />
            <span>Gateway verification handled server-side</span>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={processing}>
              Close
            </Button>
            {!pendingPaymentId ? (
              <Button
                onClick={handleInitiatePayment}
                disabled={processing || !isSelectedConfigured}
                className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
              >
                {processing && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                Create Payment Order
              </Button>
            ) : (
              <Button
                onClick={handleVerifySettlement}
                disabled={processing}
                className="bg-[#16A36A] hover:bg-[#15803D] text-white"
              >
                {processing ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                )}
                Verify Settlement
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
