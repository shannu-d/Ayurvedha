import { Leaf, ShieldCheck, HeartPulse, Recycle, Globe, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";

const About = () => {
    const { t } = useTranslation();

    const fadeIn = {
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.6 }
    };

    const values = [
        {
            icon: <Leaf className="h-6 w-6 text-green-600" />,
            title: "100% Natural",
            description: "We source only the purest organic herbs, grown sustainably without harmful chemicals or pesticides."
        },
        {
            icon: <ShieldCheck className="h-6 w-6 text-green-600" />,
            title: "Scientifically Validated",
            description: "Every product is backed by ancient wisdom and verified through rigorous modern scientific research."
        },
        {
            icon: <HeartPulse className="h-6 w-6 text-green-600" />,
            title: "Holistic Health",
            description: "We don't just treat symptoms; we aim to balance your entire body, mind, and spirit."
        },
        {
            icon: <Recycle className="h-6 w-6 text-green-600" />,
            title: "Eco-Friendly",
            description: "From our farming practices to our packaging, we are committed to protecting the earth."
        },
        {
            icon: <Globe className="h-6 w-6 text-green-600" />,
            title: "Global Community",
            description: "Connecting Ayurvedic practitioners and wellness seekers from all corners of the world."
        },
        {
            icon: <Users className="h-6 w-6 text-green-600" />,
            title: "Fair Trade",
            description: "We ensure fair wages and ethical working conditions for all our partner farmers."
        }
    ];

    return (
        <div className="min-h-screen bg-background">
            {/* Hero Section */}
            <section className="relative py-20 bg-primary/5 overflow-hidden">
                <div className="container-main relative z-10 text-center max-w-3xl mx-auto">
                    <motion.h1
                        className="font-serif text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-foreground"
                        {...fadeIn}
                    >
                        Rooted in <span className="text-primary italic">Nature</span>, <br className="hidden md:block" />
                        Backed by <span className="text-green-700 italic">Science</span>.
                    </motion.h1>
                    <motion.p
                        className="text-lg text-muted-foreground mb-8 leading-relaxed"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.3, duration: 0.8 }}
                    >
                        Welcome to Ayurvedh. We are on a mission to bring the ancient healing wisdom of Ayurveda into the modern world, making it accessible, validated, and personalized for everyone.
                    </motion.p>
                </div>

                {/* Decorative elements */}
                <div className="absolute top-10 left-10 text-primary/10 rotate-12">
                    <Leaf className="h-32 w-32" />
                </div>
                <div className="absolute bottom-10 right-10 text-green-700/10 -rotate-12">
                    <Leaf className="h-40 w-40" />
                </div>
            </section>

            {/* Our Story Section */}
            <section className="py-20">
                <div className="container-main">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                        <motion.div
                            initial={{ opacity: 0, x: -30 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.6 }}
                        >
                            <h2 className="font-serif text-3xl md:text-4xl font-bold mb-6">Our Story</h2>
                            <div className="space-y-4 text-muted-foreground leading-relaxed">
                                <p>
                                    Ayurvedh was born out of a profound respect for traditional Indian medicine and a frustration with the lack of access to authentic, high-quality Ayurvedic resources in the modern digital age.
                                </p>
                                <p>
                                    We recognized that while the wisdom of Ayurveda is timeless, it needed to be bridged with contemporary science. Our founders, a team of Ayurvedic practitioners and technologists, set out to create a platform that doesn't just sell herbs, but educates and empowers users to take control of their health.
                                </p>
                                <p>
                                    Today, Ayurvedh serves thousands of users by providing personalized Dosha analysis, AI-driven symptom checking, and a curated marketplace of scientifically validated herbal products.
                                </p>
                            </div>
                        </motion.div>

                        <motion.div
                            className="relative rounded-2xl overflow-hidden shadow-2xl aspect-square md:aspect-video lg:aspect-square"
                            initial={{ opacity: 0, scale: 0.95 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.6, delay: 0.2 }}
                        >
                            <img
                                src="https://www.ayurindus.com/wp-content/uploads/2024/10/evolving-ayurveda-in-modern-medicine-1200x673.jpeg"
                                alt="Evolving Ayurveda in Modern Medicine"
                                className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent flex items-end p-8">
                                <blockquote className="text-white italic font-medium text-lg">
                                    "Let thy food be thy medicine, and thy medicine be thy food."
                                </blockquote>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* Core Values Section */}
            <section className="py-20 bg-secondary/30">
                <div className="container-main">
                    <div className="text-center mb-16 max-w-2xl mx-auto">
                        <h2 className="font-serif text-3xl md:text-4xl font-bold mb-4">Our Core Values</h2>
                        <p className="text-muted-foreground">
                            These principles guide everything we do, from sourcing our ingredients to designing our digital experiences.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {values.map((value, index) => (
                            <motion.div
                                key={index}
                                className="bg-background p-8 rounded-2xl shadow-sm border border-border hover:shadow-md transition-shadow"
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.5, delay: index * 0.1 }}
                            >
                                <div className="h-12 w-12 bg-primary/10 rounded-full flex items-center justify-center mb-6">
                                    {value.icon}
                                </div>
                                <h3 className="text-xl font-semibold mb-3">{value.title}</h3>
                                <p className="text-muted-foreground leading-relaxed">
                                    {value.description}
                                </p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="py-24">
                <div className="container-main text-center">
                    <h2 className="font-serif text-3xl md:text-4xl font-bold mb-6">Ready to start your wellness journey?</h2>
                    <p className="text-muted-foreground mb-10 max-w-2xl mx-auto text-lg">
                        Discover your body type, check your symptoms, or explore our collection of natural remedies.
                    </p>
                    <div className="flex flex-col sm:flex-row justify-center gap-4">
                        <a href="/dosha-quiz" className="px-8 py-3.5 bg-primary text-primary-foreground font-medium rounded-md hover:bg-primary/90 transition-colors">
                            Take Dosha Quiz
                        </a>
                        <a href="/products" className="px-8 py-3.5 border-2 border-primary text-primary font-medium rounded-md hover:bg-primary/5 transition-colors">
                            Shop Herbals
                        </a>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default About;
