import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

export const usePlaceOrder = () => {
  const API_URL = import.meta.env.VITE_API_URL;
  return useMutation({
    mutationFn: async ({ quantity }: { quantity: number }) => {
      const res = await fetch(`${API_URL}/order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: "1", quantity }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Something went wrong");
      }

      toast.success("Order placed successfully!", {
        description: `Order ID: ${data.orderId}`,
      });
    },
  });
};
