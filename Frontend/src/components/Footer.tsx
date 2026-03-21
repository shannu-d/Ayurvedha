import { Link } from "react-router-dom";
import { Leaf, Instagram, Twitter, Youtube, Mail, Phone, MapPin } from "lucide-react";

const Footer = () => {
  return (
    <footer className="border-t border-border bg-secondary/30 mt-20">
      <div className="container-main py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">

          {/* Brand */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <Leaf className="h-5 w-5 text-primary" />
              <h3 className="font-serif text-xl font-bold">Ayurvedh</h3>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Ancient wisdom, modern wellness. Discover the healing power of nature through authentic Ayurvedic herbs and remedies.
            </p>
            <div className="flex gap-3 mt-5">
              <a href="#" aria-label="Instagram" className="p-2 rounded-full bg-secondary hover:bg-primary hover:text-primary-foreground transition-colors">
                <Instagram className="h-4 w-4" />
              </a>
              <a href="#" aria-label="Twitter" className="p-2 rounded-full bg-secondary hover:bg-primary hover:text-primary-foreground transition-colors">
                <Twitter className="h-4 w-4" />
              </a>
              <a href="#" aria-label="YouTube" className="p-2 rounded-full bg-secondary hover:bg-primary hover:text-primary-foreground transition-colors">
                <Youtube className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Shop */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider mb-4">Shop</h4>
            <div className="flex flex-col gap-2.5">
              <Link to="/products" className="text-sm text-muted-foreground hover:text-foreground transition-colors">All Herbs & Products</Link>
              <Link to="/products?category=Antibacterial" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Antibacterial</Link>
              <Link to="/products?category=Antioxidant" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Antioxidant</Link>
              <Link to="/products?category=Immunomodulator" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Immunomodulator</Link>
              <Link to="/products?category=Adaptogen" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Adaptogen</Link>
              <Link to="/products?category=Digestive" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Digestive</Link>
            </div>
          </div>

          {/* Explore */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider mb-4">Explore</h4>
            <div className="flex flex-col gap-2.5">
              <Link to="/symptom-checker" className="text-sm text-muted-foreground hover:text-foreground transition-colors">AI Symptom Checker</Link>
              <Link to="/dosha-quiz" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Dosha Quiz</Link>
              <Link to="/about" className="text-sm text-muted-foreground hover:text-foreground transition-colors">About Ayurvedh</Link>
              <Link to="/profile" className="text-sm text-muted-foreground hover:text-foreground transition-colors">My Profile</Link>
              <Link to="/wishlist" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Wishlist</Link>
            </div>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider mb-4">Contact</h4>
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-2.5 text-sm text-muted-foreground">
                <Mail className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                <span>ayurvedh.cure@gmail.com</span>
              </div>
              <div className="flex items-start gap-2.5 text-sm text-muted-foreground">
                <Phone className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                <span>+91 98765 43210</span>
              </div>
              <div className="flex items-start gap-2.5 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                <span>Bhimavaram, West Godavari, India</span>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom bar */}
        <div className="border-t border-border mt-12 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Ayurvedh. All rights reserved.
          </p>
          <p className="text-xs text-muted-foreground italic">
            "Let food be thy medicine" — ancient wisdom for modern living.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
