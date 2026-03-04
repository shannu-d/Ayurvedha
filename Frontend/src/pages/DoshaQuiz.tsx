import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { authApi } from "@/services/api";
import { toast } from "sonner";
import { Brain, Wind, Flame, Droplets, ArrowRight, ArrowLeft, CheckCircle2, RefreshCw, Leaf, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";

// ─── Quiz Questions ────────────────────────────────────────────────────────────
const QUESTIONS = [
    {
        id: 1,
        question: "How would you describe your body frame?",
        options: [
            { text: "Thin, light, hard to gain weight", dosha: "Vata", points: 3 },
            { text: "Medium, muscular, athletic build", dosha: "Pitta", points: 3 },
            { text: "Large, solid, tend to gain weight easily", dosha: "Kapha", points: 3 },
        ],
    },
    {
        id: 2,
        question: "What is your skin like?",
        options: [
            { text: "Dry, rough, or thin — gets chapped easily", dosha: "Vata", points: 3 },
            { text: "Warm, oily, prone to acne or rashes", dosha: "Pitta", points: 3 },
            { text: "Thick, oily, smooth, and cool", dosha: "Kapha", points: 3 },
        ],
    },
    {
        id: 3,
        question: "How is your digestion?",
        options: [
            { text: "Irregular — sometimes strong, sometimes weak, bloating is common", dosha: "Vata", points: 3 },
            { text: "Strong and sharp — I get very hungry and irritable if I skip meals", dosha: "Pitta", points: 3 },
            { text: "Slow and steady — I can skip meals without much discomfort", dosha: "Kapha", points: 3 },
        ],
    },
    {
        id: 4,
        question: "How do you handle stress?",
        options: [
            { text: "I worry, feel anxious or fearful, and can lose sleep", dosha: "Vata", points: 3 },
            { text: "I get frustrated, irritable, or angry", dosha: "Pitta", points: 3 },
            { text: "I withdraw, become lethargic, or hold onto things", dosha: "Kapha", points: 3 },
        ],
    },
    {
        id: 5,
        question: "How do you sleep?",
        options: [
            { text: "Light sleeper, wake up easily, difficulty falling back to sleep", dosha: "Vata", points: 3 },
            { text: "Moderate sleep, but wake up if something is on my mind", dosha: "Pitta", points: 3 },
            { text: "Deep, heavy sleeper — 8+ hours and still feel tired", dosha: "Kapha", points: 3 },
        ],
    },
    {
        id: 6,
        question: "How would others describe your personality?",
        options: [
            { text: "Creative, enthusiastic, changeable and full of ideas", dosha: "Vata", points: 3 },
            { text: "Driven, focused, competitive, and direct", dosha: "Pitta", points: 3 },
            { text: "Calm, patient, loyal, and sometimes stubborn", dosha: "Kapha", points: 3 },
        ],
    },
    {
        id: 7,
        question: "What type of weather affects you most?",
        options: [
            { text: "Cold and windy weather makes me uncomfortable", dosha: "Vata", points: 3 },
            { text: "Hot and humid weather drains me quickly", dosha: "Pitta", points: 3 },
            { text: "Cold and damp weather makes me feel heavy and sluggish", dosha: "Kapha", points: 3 },
        ],
    },
    {
        id: 8,
        question: "How is your memory?",
        options: [
            { text: "Quick to learn, but also quick to forget", dosha: "Vata", points: 3 },
            { text: "Sharp and focused, good at retaining what I study", dosha: "Pitta", points: 3 },
            { text: "Slow to learn but excellent long-term memory", dosha: "Kapha", points: 3 },
        ],
    },
    {
        id: 9,
        question: "What are your energy levels like during the day?",
        options: [
            { text: "Variable — bursts of energy followed by sudden fatigue", dosha: "Vata", points: 3 },
            { text: "Strong and purposeful — I channel energy into goals", dosha: "Pitta", points: 3 },
            { text: "Steady but slow to start — once going, I have good stamina", dosha: "Kapha", points: 3 },
        ],
    },
    {
        id: 10,
        question: "How do you feel about your appetite?",
        options: [
            { text: "Irregular — I forget to eat or lose appetite under stress", dosha: "Vata", points: 3 },
            { text: "Strong — I need meals on time, skip meals and I get irritable", dosha: "Pitta", points: 3 },
            { text: "Moderate — I can go long periods without feeling hungry", dosha: "Kapha", points: 3 },
        ],
    },
    {
        id: 11,
        question: "What are your joints and bones like?",
        options: [
            { text: "Thin bones, joints crack often, prone to dryness", dosha: "Vata", points: 3 },
            { text: "Moderate, well-formed, prone to inflammation when stressed", dosha: "Pitta", points: 3 },
            { text: "Large, well-padded joints, strong bones", dosha: "Kapha", points: 3 },
        ],
    },
    {
        id: 12,
        question: "How do you make decisions?",
        options: [
            { text: "Quickly but change my mind often", dosha: "Vata", points: 3 },
            { text: "Decisively with analysis and conviction", dosha: "Pitta", points: 3 },
            { text: "Slowly, but once decided I stick with it", dosha: "Kapha", points: 3 },
        ],
    },
];

// ─── Dosha Info ────────────────────────────────────────────────────────────────
const DOSHA_PROFILES: Record<string, {
    title: string; emoji: string; color: string; bg: string; border: string;
    tagline: string; description: string; qualities: string[];
    herbs: string[]; foods: string[]; lifestyle: string[];
    categoryFilter: string;
}> = {
    Vata: {
        title: "Vata", emoji: "🌬️", color: "text-purple-700", bg: "bg-purple-50", border: "border-purple-200",
        tagline: "The Energy of Movement",
        description: "Vata governs movement, creativity, and the nervous system. You are naturally creative, enthusiastic, and quick-thinking. When balanced, you're full of ideas and adaptable.",
        qualities: ["Creative & imaginative", "Quick learner", "Energetic in bursts", "Adaptable & flexible"],
        herbs: ["Ashwagandha", "Shatavari", "Brahmi", "Bala"],
        foods: ["Warm, cooked foods", "Sweet, sour, salty tastes", "Ghee, sesame oil", "Root vegetables"],
        lifestyle: ["Maintain a consistent daily routine", "Stay warm and avoid cold winds", "Practice calming yoga & meditation", "Get 7–8 hours of sleep"],
        categoryFilter: "nervous system",
    },
    Pitta: {
        title: "Pitta", emoji: "🔥", color: "text-orange-700", bg: "bg-orange-50", border: "border-orange-200",
        tagline: "The Energy of Transformation",
        description: "Pitta governs digestion, metabolism, and transformation. You are naturally sharp, focused, and driven. When balanced, you're a natural leader with strong decision-making skills.",
        qualities: ["Sharp intellect", "Strong leadership", "Goal-oriented", "Direct communicator"],
        herbs: ["Amalaki (Amla)", "Shatavari", "Guduchi", "Licorice Root"],
        foods: ["Cool, refreshing foods", "Sweet, bitter, astringent tastes", "Coconut oil, ghee", "Leafy greens"],
        lifestyle: ["Avoid intense midday sun", "Practice cooling breathing (Sheetali pranayama)", "Engage in moderate exercise", "Avoid overworking or overheating"],
        categoryFilter: "cooling",
    },
    Kapha: {
        title: "Kapha", emoji: "🌊", color: "text-teal-700", bg: "bg-teal-50", border: "border-teal-200",
        tagline: "The Energy of Lubrication & Structure",
        description: "Kapha governs structure, immunity, and stability. You are naturally calm, patient, and compassionate. When balanced, you're the most grounded and loyal of the three types.",
        qualities: ["Calm & patient", "Excellent stamina", "Loyal & caring", "Strong immunity"],
        herbs: ["Trikatu", "Triphala", "Tulasi", "Ginger"],
        foods: ["Light, warm, spicy foods", "Pungent, bitter, astringent tastes", "Honey (small amounts)", "Legumes, vegetables"],
        lifestyle: ["Get up early and exercise vigorously", "Avoid daytime napping", "Seek stimulation and variety", "Eat light, especially in the evening"],
        categoryFilter: "immunity",
    },
};

function getDualDosha(scores: Record<string, number>): string {
    const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const [first, second] = sorted;
    const total = Object.values(scores).reduce((a, b) => a + b, 0);
    // If top two are within 15% of total of each other, it's a dual dosha
    if (total > 0 && Math.abs(first[1] - second[1]) <= total * 0.15) {
        if (first[1] === second[1] && sorted[2][1] === first[1]) return "Tridoshic";
        return `${first[0]}-${second[0]}`;
    }
    return first[0];
}

export default function DoshaQuiz() {
    const [step, setStep] = useState<"intro" | "quiz" | "result">("intro");
    const [currentQ, setCurrentQ] = useState(0);
    const [answers, setAnswers] = useState<Record<number, { dosha: string; points: number }>>({});
    const [scores, setScores] = useState<Record<string, number>>({ Vata: 0, Pitta: 0, Kapha: 0 });
    const [dominantDosha, setDominantDosha] = useState("");
    const [saving, setSaving] = useState(false);
    const { user } = useAuth();
    const navigate = useNavigate();

    const handleAnswer = (dosha: string, points: number) => {
        const newAnswers = { ...answers, [currentQ]: { dosha, points } };
        const newScores = { Vata: 0, Pitta: 0, Kapha: 0 };
        Object.values(newAnswers).forEach(a => {
            newScores[a.dosha as keyof typeof newScores] += a.points;
        });
        setAnswers(newAnswers);
        setScores(newScores);

        if (currentQ < QUESTIONS.length - 1) {
            setTimeout(() => setCurrentQ(currentQ + 1), 300);
        } else {
            const dosha = getDualDosha(newScores);
            setDominantDosha(dosha);
            saveProfile(dosha, newScores);
            setTimeout(() => setStep("result"), 400);
        }
    };

    const saveProfile = async (dosha: string, finalScores: Record<string, number>) => {
        if (!user) return;
        setSaving(true);
        try {
            await authApi.saveDoshaProfile(dosha, finalScores as any);
            // Update localStorage user with doshaProfile
            const stored = JSON.parse(localStorage.getItem("user") || "{}");
            stored.doshaProfile = { dosha, scores: finalScores, completedAt: new Date().toISOString() };
            localStorage.setItem("user", JSON.stringify(stored));
            toast.success("Your Dosha profile has been saved! 🌿");
        } catch (e) {
            console.error("Failed to save dosha profile", e);
        }
        setSaving(false);
    };

    const restart = () => {
        setAnswers({});
        setScores({ Vata: 0, Pitta: 0, Kapha: 0 });
        setCurrentQ(0);
        setDominantDosha("");
        setStep("intro");
    };

    // Get the primary dosha info (use first dosha if dual)
    const primaryDosha = dominantDosha.split("-")[0] || "Vata";
    const profile = DOSHA_PROFILES[primaryDosha];
    const progress = ((currentQ) / QUESTIONS.length) * 100;
    const totalScore = Object.values(scores).reduce((a, b) => a + b, 0);

    return (
        <div className="min-h-screen bg-gradient-to-b from-amber-50/40 to-background">
            <div className="container-main py-10 max-w-2xl">

                <AnimatePresence mode="wait">

                    {/* ── INTRO SCREEN ── */}
                    {step === "intro" && (
                        <motion.div key="intro" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                            className="text-center">
                            <div className="inline-flex items-center gap-2 bg-amber-100 text-amber-800 px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider mb-6">
                                <Brain className="h-3.5 w-3.5" /> Ayurvedic Prakriti Assessment
                            </div>
                            <h1 className="font-serif text-4xl md:text-5xl font-bold mb-4">
                                Discover Your <span className="text-amber-700">Dosha Type</span>
                            </h1>
                            <p className="text-muted-foreground text-lg mb-8 max-w-lg mx-auto">
                                Answer 12 questions about your natural tendencies to reveal your unique Ayurvedic constitution — your <em>Prakriti</em>.
                            </p>

                            <div className="grid grid-cols-3 gap-4 mb-10">
                                {[
                                    { emoji: "🌬️", name: "Vata", desc: "Movement & Creativity", color: "bg-purple-50 border-purple-200" },
                                    { emoji: "🔥", name: "Pitta", desc: "Transformation & Focus", color: "bg-orange-50 border-orange-200" },
                                    { emoji: "🌊", name: "Kapha", desc: "Stability & Nourishment", color: "bg-teal-50 border-teal-200" },
                                ].map(d => (
                                    <div key={d.name} className={`border rounded-xl p-4 text-center ${d.color}`}>
                                        <div className="text-3xl mb-2">{d.emoji}</div>
                                        <p className="font-semibold text-sm">{d.name}</p>
                                        <p className="text-xs text-muted-foreground mt-1">{d.desc}</p>
                                    </div>
                                ))}
                            </div>

                            <button onClick={() => setStep("quiz")}
                                className="inline-flex items-center gap-2 bg-amber-700 text-white px-8 py-3 rounded-xl text-sm font-semibold hover:bg-amber-800 transition-colors">
                                Begin Assessment <ArrowRight className="h-4 w-4" />
                            </button>
                            <p className="text-xs text-muted-foreground mt-4">~3 minutes · 12 questions</p>
                        </motion.div>
                    )}

                    {/* ── QUIZ SCREEN ── */}
                    {step === "quiz" && (
                        <motion.div key="quiz" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
                            {/* Progress */}
                            <div className="mb-8">
                                <div className="flex justify-between text-xs text-muted-foreground mb-2">
                                    <span>Question {currentQ + 1} of {QUESTIONS.length}</span>
                                    <span>{Math.round(progress)}% complete</span>
                                </div>
                                <div className="h-2 bg-border rounded-full">
                                    <motion.div className="h-2 bg-amber-500 rounded-full" animate={{ width: `${progress}%` }} transition={{ duration: 0.4 }} />
                                </div>
                            </div>

                            {/* Question */}
                            <AnimatePresence mode="wait">
                                <motion.div key={currentQ} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                                    transition={{ duration: 0.25 }}>
                                    <h2 className="font-serif text-2xl font-bold mb-6 text-center">
                                        {QUESTIONS[currentQ].question}
                                    </h2>
                                    <div className="space-y-3">
                                        {QUESTIONS[currentQ].options.map((opt, i) => {
                                            const doshaColors: Record<string, string> = {
                                                Vata: "hover:border-purple-400 hover:bg-purple-50",
                                                Pitta: "hover:border-orange-400 hover:bg-orange-50",
                                                Kapha: "hover:border-teal-400 hover:bg-teal-50",
                                            };
                                            return (
                                                <button key={i} onClick={() => handleAnswer(opt.dosha, opt.points)}
                                                    className={`w-full text-left p-4 rounded-xl border border-border bg-background transition-all text-sm hover:shadow-sm ${doshaColors[opt.dosha]}`}>
                                                    <span className="text-muted-foreground mr-3 font-semibold">{String.fromCharCode(65 + i)}.</span>
                                                    {opt.text}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </motion.div>
                            </AnimatePresence>

                            {/* Back button */}
                            {currentQ > 0 && (
                                <button onClick={() => setCurrentQ(currentQ - 1)}
                                    className="mt-6 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
                                    <ArrowLeft className="h-3 w-3" /> Previous question
                                </button>
                            )}
                        </motion.div>
                    )}

                    {/* ── RESULT SCREEN ── */}
                    {step === "result" && profile && (
                        <motion.div key="result" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6">

                            {/* Result Header */}
                            <div className={`border rounded-2xl p-8 text-center ${profile.bg} ${profile.border}`}>
                                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: "spring" }}
                                    className="text-7xl mb-4">{profile.emoji}</motion.div>
                                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1">Your Prakriti (Constitution)</p>
                                <h2 className={`font-serif text-4xl font-bold mb-2 ${profile.color}`}>{dominantDosha} {dominantDosha.includes("-") ? "Type" : "Dosha"}</h2>
                                <p className={`text-sm font-medium ${profile.color} mb-3`}>{profile.tagline}</p>
                                <p className="text-sm text-muted-foreground max-w-md mx-auto">{profile.description}</p>

                                {/* Score bars */}
                                <div className="grid grid-cols-3 gap-3 mt-6">
                                    {Object.entries(scores).map(([d, s]) => {
                                        const pct = totalScore > 0 ? Math.round((s / totalScore) * 100) : 0;
                                        const barColor = d === "Vata" ? "bg-purple-500" : d === "Pitta" ? "bg-orange-500" : "bg-teal-500";
                                        const textColor = d === "Vata" ? "text-purple-700" : d === "Pitta" ? "text-orange-700" : "text-teal-700";
                                        return (
                                            <div key={d} className="bg-background rounded-lg p-3 border border-border/50">
                                                <p className="text-xs text-muted-foreground">{d === "Vata" ? "🌬️" : d === "Pitta" ? "🔥" : "🌊"} {d}</p>
                                                <p className={`text-xl font-bold ${textColor}`}>{pct}%</p>
                                                <div className="h-1.5 bg-border rounded-full mt-1">
                                                    <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ delay: 0.5, duration: 0.6 }}
                                                        className={`h-1.5 rounded-full ${barColor}`} />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                                {saving && <p className="text-xs text-muted-foreground mt-3 animate-pulse">Saving your profile...</p>}
                                {!user && <p className="text-xs text-amber-700 mt-3">💡 <Link to="/login" className="underline">Log in</Link> to save this result to your profile.</p>}
                            </div>

                            {/* Qualities */}
                            <div className="border border-border rounded-xl p-5">
                                <h3 className="font-semibold mb-3 flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-600" /> Your Natural Strengths</h3>
                                <div className="flex flex-wrap gap-2">
                                    {profile.qualities.map(q => (
                                        <span key={q} className={`text-xs px-3 py-1.5 rounded-full ${profile.bg} ${profile.color} border ${profile.border}`}>{q}</span>
                                    ))}
                                </div>
                            </div>

                            {/* Herbs & Foods */}
                            <div className="grid sm:grid-cols-2 gap-4">
                                <div className="border border-border rounded-xl p-5">
                                    <h3 className="font-semibold mb-3 flex items-center gap-2"><Leaf className="h-4 w-4 text-green-700" /> Balancing Herbs</h3>
                                    <ul className="space-y-1">
                                        {profile.herbs.map(h => (
                                            <li key={h} className="text-sm text-muted-foreground flex items-center gap-2">
                                                <span className="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0" />{h}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <div className="border border-border rounded-xl p-5">
                                    <h3 className="font-semibold mb-3">🥗 Dietary Guidelines</h3>
                                    <ul className="space-y-1">
                                        {profile.foods.map(f => (
                                            <li key={f} className="text-sm text-muted-foreground flex items-center gap-2">
                                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />{f}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>

                            {/* Lifestyle */}
                            <div className="border border-border rounded-xl p-5">
                                <h3 className="font-semibold mb-3">🌅 Lifestyle Recommendations</h3>
                                <div className="grid sm:grid-cols-2 gap-2">
                                    {profile.lifestyle.map(item => (
                                        <p key={item} className="text-sm text-muted-foreground flex items-start gap-2">
                                            <span className="text-amber-500 font-bold mt-0.5">✓</span>{item}
                                        </p>
                                    ))}
                                </div>
                            </div>

                            {/* CTA Buttons */}
                            <div className="flex flex-col sm:flex-row gap-3">
                                <Link to="/products" className="flex-1 flex items-center justify-center gap-2 bg-green-700 text-white px-6 py-3 rounded-xl text-sm font-semibold hover:bg-green-800 transition-colors">
                                    <ShoppingBag className="h-4 w-4" /> Shop for {primaryDosha} Types
                                </Link>
                                <Link to="/symptoms" className="flex-1 flex items-center justify-center gap-2 border border-border px-6 py-3 rounded-xl text-sm font-semibold hover:bg-secondary transition-colors">
                                    <Brain className="h-4 w-4" /> Check Your Symptoms
                                </Link>
                                <button onClick={restart} className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                                    <RefreshCw className="h-4 w-4" /> Retake
                                </button>
                            </div>

                            <p className="text-xs text-center text-muted-foreground border-t border-border pt-4">
                                ⚕️ This Dosha assessment is for educational purposes and general wellness guidance. Consult an Ayurvedic practitioner for a full Prakriti analysis.
                            </p>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
