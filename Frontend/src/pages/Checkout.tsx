import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { paymentApi } from "@/services/api";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { CreditCard, Truck, ShieldCheck, ChevronRight, Loader2, Package } from "lucide-react";

// Razorpay script loader
declare global {
  interface Window {
    Razorpay: any;
  }
}

const loadRazorpayScript = (): Promise<boolean> =>
  new Promise((resolve) => {
    if (window.Razorpay) { resolve(true); return; }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const PAYMENT_METHODS = [
  {
    id: "razorpay",
    label: "Pay Online",
    desc: "Credit/Debit cards, UPI, Net Banking, Wallets",
    icon: CreditCard,
    badge: "Instant",
    badgeColor: "bg-green-100 text-green-700",
  },
  {
    id: "cod",
    label: "Cash on Delivery",
    desc: "Pay when your order arrives at your doorstep",
    icon: Truck,
    badge: "Free",
    badgeColor: "bg-amber-100 text-amber-700",
  },
] as const;

type PaymentMethod = "razorpay" | "cod";

const Checkout = () => {
  const { cartItems, getTotal, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("razorpay");
  const [form, setForm] = useState({
    fullName: user?.name || "",
    address: "",
    city: "",
    postalCode: "",
    country: "India",
  });

  // Pre-load Razorpay script on mount
  useEffect(() => { loadRazorpayScript(); }, []);

  const subtotal = getTotal();
  const shipping = subtotal > 999 ? 0 : 49; // Free shipping over ₹999
  const total = subtotal + shipping;

  const handleRazorpay = async () => {
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      toast.error("Failed to load payment gateway. Please try again.");
      return;
    }

    // 1. Create Razorpay order on backend
    const orderData = await paymentApi.createOrder(cartItems);

    // 2. Open Razorpay modal
    const options = {
      key: orderData.keyId,
      amount: orderData.amount,
      currency: orderData.currency,
      name: "Ayurvedha",
      description: "Authentic Ayurvedic Products",
      image: "/logo.png",
      order_id: orderData.razorpayOrderId,
      handler: async (response: any) => {
        try {
          await paymentApi.verifyPayment({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            items: cartItems,
            shippingAddress: form,
          });
          clearCart();
          toast.success("🎉 Payment successful! Order placed.");
          navigate("/order-success");
        } catch {
          toast.error("Payment verification failed. Contact support.");
        }
        setLoading(false);
      },
      prefill: {
        name: form.fullName,
        email: user?.email || "",
      },
      notes: {
        address: `${form.address}, ${form.city}, ${form.postalCode}, ${form.country}`,
      },
      theme: { color: "#166534" },
      modal: {
        ondismiss: () => {
          toast("Payment cancelled.");
          setLoading(false);
        },
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.open();
  };

  const handleCod = async () => {
    await paymentApi.createCodOrder(cartItems, form);
    clearCart();
    toast.success("✅ Order placed! Pay on delivery.");
    navigate("/order-success");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartItems.length === 0) return;
    setLoading(true);
    try {
      if (paymentMethod === "razorpay") {
        await handleRazorpay();
        // loading will be set to false inside handler/modal dismiss
      } else {
        await handleCod();
        setLoading(false);
      }
    } catch (err: any) {
      const msg = err?.data?.message || err?.message || "Something went wrong. Please try again.";
      toast.error(msg);
      setLoading(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="container-main py-20 text-center">
        <Package className="h-16 w-16 text-muted-foreground/30 mx-auto" />
        <h2 className="font-serif text-2xl font-bold mt-6">Your cart is empty</h2>
        <p className="text-muted-foreground mt-2">Add some products before checking out.</p>
        <button onClick={() => navigate("/products")} className="mt-6 bg-foreground text-background px-6 py-3 rounded-sm text-sm font-medium hover:opacity-90 transition-opacity">
          Browse Products
        </button>
      </div>
    );
  }

  return (
    <div className="container-main py-10">
      <h1 className="font-serif text-3xl font-bold mb-2">Checkout</h1>
      <p className="text-sm text-muted-foreground mb-8">Complete your order securely</p>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">

          {/* LEFT: Form + Payment Method */}
          <div className="lg:col-span-2 space-y-8">

            {/* Shipping Address */}
            <section className="border border-border rounded-xl p-6">
              <h2 className="font-semibold text-base mb-4 flex items-center gap-2">
                <Truck className="h-4 w-4 text-green-700" /> Shipping Address
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(["fullName", "address", "city", "postalCode", "country"] as const).map((field) => (
                  <div key={field} className={field === "address" ? "sm:col-span-2" : ""}>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wide">
                      {field === "fullName" ? "Full Name" : field === "postalCode" ? "Postal Code" : field.charAt(0).toUpperCase() + field.slice(1)}
                    </label>
                    <input
                      type="text"
                      required
                      value={form[field]}
                      onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                      className="w-full px-3 py-2.5 text-sm border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-green-600/30 focus:border-green-600 transition-colors"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* Payment Method Selector */}
            <section className="border border-border rounded-xl p-6">
              <h2 className="font-semibold text-base mb-4 flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-green-700" /> Payment Method
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PAYMENT_METHODS.map((method) => {
                  const Icon = method.icon;
                  const selected = paymentMethod === method.id;
                  return (
                    <motion.button
                      key={method.id}
                      type="button"
                      onClick={() => setPaymentMethod(method.id)}
                      whileTap={{ scale: 0.98 }}
                      className={`relative flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all duration-200 ${selected
                        ? "border-green-700 bg-green-50/50 dark:bg-green-950/20"
                        : "border-border hover:border-green-300 bg-background"
                        }`}
                    >
                      <div className={`mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${selected ? "border-green-700 bg-green-700" : "border-muted-foreground/40"
                        }`}>
                        {selected && <div className="h-2 w-2 rounded-full bg-white" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Icon className={`h-4 w-4 ${selected ? "text-green-700" : "text-muted-foreground"}`} />
                          <span className="text-sm font-semibold">{method.label}</span>
                          <span className={`ml-auto text-[10px] font-medium px-1.5 py-0.5 rounded-full ${method.badgeColor}`}>
                            {method.badge}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 leading-snug">{method.desc}</p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Razorpay test note */}
              <AnimatePresence>
                {paymentMethod === "razorpay" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-3 overflow-hidden"
                  >
                    <div className="flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                      <ShieldCheck className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-blue-700 dark:text-blue-300">
                        <strong>Test Mode Active.</strong> Use card <strong>4111 1111 1111 1111</strong>, any future expiry, and CVV <strong>123</strong> for testing. No real money is charged.
                      </p>
                    </div>
                  </motion.div>
                )}
                {paymentMethod === "cod" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-3 overflow-hidden"
                  >
                    <div className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200 dark:border-amber-800">
                      <Truck className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-700 dark:text-amber-300">
                        Pay the delivery agent in <strong>cash or UPI</strong> when your order arrives. Please keep exact change ready.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>

            {/* Place Order Button */}
            <motion.button
              type="submit"
              disabled={loading || cartItems.length === 0}
              whileTap={{ scale: 0.98 }}
              className="w-full flex items-center justify-center gap-2 bg-green-700 hover:bg-green-800 text-white py-4 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50 shadow-md shadow-green-700/20"
            >
              {loading ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Processing...</>
              ) : paymentMethod === "razorpay" ? (
                <><CreditCard className="h-4 w-4" /> Pay ₹{total.toFixed(0)} Securely <ChevronRight className="h-4 w-4" /></>
              ) : (
                <><Truck className="h-4 w-4" /> Place COD Order — ₹{total.toFixed(0)} <ChevronRight className="h-4 w-4" /></>
              )}
            </motion.button>
          </div>

          {/* RIGHT: Order Summary */}
          <div className="lg:col-span-1">
            <div className="border border-border rounded-xl p-6 sticky top-24 space-y-4">
              <h3 className="font-semibold">Order Summary</h3>

              <div className="space-y-3">
                {cartItems.map((item) => (
                  <div key={item.product._id} className="flex gap-3">
                    <div className="h-12 w-12 rounded-lg overflow-hidden bg-secondary flex-shrink-0">
                      <img src={item.product.image} alt={item.product.name} className="h-full w-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium line-clamp-1">{item.product.name}</p>
                      <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                    </div>
                    <span className="text-xs font-semibold">₹{(item.product.price * item.quantity).toFixed(0)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-border pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span><span>₹{subtotal.toFixed(0)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Shipping</span>
                  <span>{shipping === 0 ? <span className="text-green-600 font-medium">Free</span> : `₹${shipping}`}</span>
                </div>
                {paymentMethod === "cod" && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>COD Charges</span><span className="text-green-600 font-medium">Free</span>
                  </div>
                )}
                <div className="border-t border-border pt-2 flex justify-between font-bold text-base">
                  <span>Total</span><span>₹{total.toFixed(0)}</span>
                </div>
              </div>

              {shipping === 0 && (
                <p className="text-xs text-green-600 text-center bg-green-50 dark:bg-green-950/20 py-2 rounded-lg">
                  🎉 You qualify for free shipping!
                </p>
              )}
              {shipping > 0 && (
                <p className="text-xs text-muted-foreground text-center">
                  Add ₹{(999 - subtotal).toFixed(0)} more for free shipping
                </p>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default Checkout;
