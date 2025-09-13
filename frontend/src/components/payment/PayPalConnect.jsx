// components/PayPalConnect.jsx
"use client";

import { useAuth } from "@/context/AuthContext"; // adjust if your context file differs
import { Button } from "@/components/ui/button";
import api from "@/lib/api"; // your axios instance
import { toast } from "sonner"; // or your toast lib

export default function PayPalConnect() {
  const { user, setUser, fetchUser } = useAuth();

  const isPayPalConnected = !!user?.paypalMerchantId;

  // 🔹 Handle "Connect with PayPal"
  const handleConnect = async () => {
    const toastId = toast.loading("Redirecting to PayPal...");
    try {
      const { data } = await api.post("/paypal/connect");
      if (data.onboardingUrl) {
        window.location.href = data.onboardingUrl; // redirect to PayPal onboarding
      } else {
        toast.error("No PayPal link received. Try again later.", { id: toastId });
      }
    } catch (error) {
      console.error("PayPal connect error:", error.response?.data || error.message);
      toast.error("Failed to connect with PayPal. Please try again.", { id: toastId });
    }
  };

  // 🔹 Handle "Disconnect PayPal"
  const handleDisconnect = async () => {
    const toastId = toast.loading("Disconnecting PayPal...");
    try {
      await api.delete("/paypal/disconnect");
      await fetchUser(); // refresh user from backend
      toast.success("PayPal disconnected successfully.", { id: toastId });
    } catch (error) {
      console.error("PayPal disconnect error:", error.response?.data || error.message);
      toast.error("Failed to disconnect PayPal. Please try again.", { id: toastId });
    }
  };

  return (
    <div>
      {isPayPalConnected ? (
        <div className="p-4 bg-secondary rounded-lg space-y-4">
          <div>
            <p className="font-semibold">PayPal Account Connected</p>
            <p className="text-sm text-muted-foreground">
              Merchant ID: {user.paypalMerchantId}
            </p>
            {user.paypalEmail && (
              <p className="text-sm text-muted-foreground">
                Email: {user.paypalEmail}
              </p>
            )}
          </div>
          <Button variant="destructive" size="sm" onClick={handleDisconnect}>
            Disconnect PayPal
          </Button>
        </div>
      ) : (
        <Button onClick={handleConnect}>Connect with PayPal</Button>
      )}
    </div>
  );
}
