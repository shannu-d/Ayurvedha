import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { productApi } from "@/services/api";
import { Product } from "@/services/mockData";
import ProductCard from "@/components/ProductCard";
import heroImage from "@/assets/hero-image.jpg";
import { useTranslation } from "react-i18next";

const Home = () => {
  const [featured, setFeatured] = useState<Product[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    productApi.getFeatured().then(setFeatured);
  }, []);



  return (
    <div>
      {/* Hero */}
      <section className="relative h-[85vh] flex items-center overflow-hidden">
        <div className="absolute inset-0">
          <img src={heroImage} alt="Hero" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-foreground/60 to-foreground/20" />
        </div>
        <div className="container-main relative z-10 flex items-left gap-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 8, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-xl"
          >
            <span className="text-primary-foreground/80 text-sm uppercase tracking-[0.3em] font-medium">Discover Ayurvedh</span>
            <h1 className="font-serif text-5xl md:text-6xl font-bold text-primary-foreground mt-4 leading-tight">
              AI-Powered Ayurvedic Intelligence
            </h1>
            <p className="text-primary-foreground/80 mt-6 text-lg max-w-md">
              Analyze symptoms, discover your Dosha, and find nearby practitioners with personalized herbal remedies backed by real scientific research.
            </p>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 mt-8 bg-background text-foreground px-8 py-3.5 rounded-sm text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Explore Products <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>
        </div>
      </section>
      {/* Quote Banner */}
      <section className="bg-secondary/40 border-y border-border py-12">
        <div className="container-main text-center">
          <p className="font-serif text-2xl md:text-3xl text-foreground italic leading-relaxed">
            "When diet is wrong, medicine is of no use. When diet is correct, medicine is of no need."
          </p>
          <span className="mt-4 block text-sm text-muted-foreground tracking-widest uppercase">— Ayurvedic Proverb</span>
        </div>
      </section>

      {/* New Arrivals */}
      <section className="container-main py-20">
        <div className="flex items-end justify-between mb-10">
          <div>
            <h2 className="font-serif text-3xl md:text-4xl font-bold">{t("newArrivals")}</h2>
            <p className="text-muted-foreground mt-2">{t("mostLoved")}</p>
          </div>
          <Link to="/products" className="text-sm font-medium text-primary hover:underline flex items-center gap-1">
            {t("viewAll")} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {featured.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="container-main pb-20">
        <div className="flex items-end justify-between mb-10">
          <div>
            <h2 className="font-serif text-3xl md:text-4xl font-bold">{t("featuredProducts")}</h2>
            <p className="text-muted-foreground mt-2">{t("mostLoved")}</p>
          </div>
          <Link to="/products" className="text-sm font-medium text-primary hover:underline flex items-center gap-1">
            {t("viewAll")} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {featured.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
};

export default Home;
