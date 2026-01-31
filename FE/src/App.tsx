import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "sonner";
import { RefreshCcw, ShoppingBag } from "lucide-react";
import matcha from "./assets/matcha.png";
import { useGetMatcha } from "./hooks/useGetMatcha";
import { usePlaceOrder } from "./hooks/usePlaceOrder";
import { Input } from "./components/ui/input";

function App() {
  const { data: matchaData, isLoading, refetch } = useGetMatcha();
  const { mutate: mutatePlaceOrder, isPending } = usePlaceOrder();
  const [quantity, setQuantity] = useState(1);

  const handleOrder = async () => {
    mutatePlaceOrder(
      { quantity },
      {
        onSuccess: () => {
          refetch();
        },
      },
    );
  };

  return (
    <div className="min-h-screen bg-emerald-50 flex items-center justify-center p-4">
      <Toaster position="top-center" />
      <Card className="w-full max-w-md overflow-hidden shadow-xl border-0 ring-1 ring-gray-100">
        <div className="relative h-96 bg-emerald-900/5 flex items-center justify-center overflow-hidden">
          <img
            src={matcha}
            alt="Mighty Matcha Tin"
            className="object-cover w-full h-full"
          />
          <div className="absolute top-4 right-4">
            {isLoading ? (
              <Skeleton className="h-6 w-16" />
            ) : (
              <Badge
                variant={
                  matchaData && matchaData.matchaQty > 0
                    ? "default"
                    : "destructive"
                }
                className="text-sm font-medium bg-white"
              >
                {matchaData && matchaData.matchaQty > 0
                  ? `${matchaData.matchaQty} Left`
                  : "Out of Stock"}
              </Badge>
            )}
          </div>
        </div>

        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-2xl font-bold text-emerald-950">
                Mighty Matcha
              </CardTitle>
              <CardDescription className="text-emerald-700 font-medium mt-1">
                Ceremonial Grade • 30g
              </CardDescription>
            </div>
            <div className="text-right">
              <span className="text-2xl font-bold">$19.00</span>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <p className="text-gray-600 leading-relaxed text-sm">
            {matchaData?.matchaInfo?.description ||
              "Experience the vibrant, umami-rich flavor of our premium ceremonial grade matcha. Sourced directly from Uji, Japan, these first-harvest leaves are stone-ground to preserve their brilliant green hue and potent antioxidants."}
          </p>
        </CardContent>

        <CardFooter className="gap-2">
          <Input
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            min={1}
            max={matchaData?.matchaQty}
          />
          <Button
            size="lg"
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20"
            onClick={handleOrder}
            disabled={
              isPending ||
              isLoading ||
              Boolean(matchaData && matchaData.matchaQty <= 0)
            }
          >
            {isPending ? (
              <>
                <RefreshCcw className="mr-2 h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <ShoppingBag className="mr-2 h-4 w-4" />
                {matchaData && matchaData.matchaQty <= 0
                  ? "Out of Stock"
                  : "Order Now"}
              </>
            )}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

export default App;
