import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { authApi, doshaQuizApi } from "@/services/api";
import { toast } from "sonner";
import { Brain, ArrowRight, ArrowLeft, CheckCircle2, RefreshCw, Leaf, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";

type Dosha = "Vata" | "Pitta" | "Kapha";

type QuizScores = Record<Dosha, number>;

interface QuizOption {
    id: string;
    text: string;
    dosha: Dosha;
}

interface QuizQuestion {
    id: string;
    question: string;
    category: string;
    options: QuizOption[];
}

interface QuizSession {
    version: string;
    askedQuestionIds: string[];
    answers: Array<{ questionId: string; optionId: string; dosha: Dosha; points: number }>;
    scores: QuizScores;
    confidence: number;
    status: "in-progress" | "complete";
    dominantDosha?: string;
}

interface QuizHistoryItem {
    session: QuizSession;
    question: QuizQuestion;
}

interface QuizResultHistoryItem {
    dosha: string;
    scores: QuizScores;
    confidence?: number;
    answeredCount?: number;
    completedAt?: string;
}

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
    const [quizSession, setQuizSession] = useState<QuizSession | null>(null);
    const [currentQuestion, setCurrentQuestion] = useState<QuizQuestion | null>(null);
    const [scores, setScores] = useState<QuizScores>({ Vata: 0, Pitta: 0, Kapha: 0 });
    const [dominantDosha, setDominantDosha] = useState("");
    const [saving, setSaving] = useState(false);
    const [loadingQuestion, setLoadingQuestion] = useState(false);
    const [historyStack, setHistoryStack] = useState<QuizHistoryItem[]>([]);
    const [quizHistory, setQuizHistory] = useState<QuizResultHistoryItem[]>([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const { user } = useAuth();

    const loadQuizHistory = async () => {
        if (!user) {
            setQuizHistory([]);
            return;
        }

        setHistoryLoading(true);
        try {
            const res = await authApi.getDoshaHistory();
            const history = Array.isArray(res?.history) ? res.history : [];
            setQuizHistory(history);
        } catch (error) {
            console.error("Failed to load quiz history", error);
        }
        setHistoryLoading(false);
    };

    useEffect(() => {
        loadQuizHistory();
    }, [user]);

    const startAdaptiveQuiz = async () => {
        setLoadingQuestion(true);
        try {
            const res = await doshaQuizApi.analyze();
            setQuizSession(res.session);
            setCurrentQuestion(res.nextQuestion || null);
            setScores(res.session?.scores || { Vata: 0, Pitta: 0, Kapha: 0 });
            setHistoryStack(res.nextQuestion ? [{ session: res.session, question: res.nextQuestion }] : []);
            setStep("quiz");
        } catch (error) {
            console.error("Failed to start adaptive quiz", error);
            toast.error("Could not start the quiz. Please try again.");
        }
        setLoadingQuestion(false);
    };

    const handleAnswer = async (option: QuizOption) => {
        if (!quizSession || !currentQuestion || loadingQuestion) return;

        setLoadingQuestion(true);
        try {
            const res = await doshaQuizApi.analyze({
                session: quizSession,
                answer: { questionId: currentQuestion.id, optionId: option.id },
            });

            setQuizSession(res.session);
            setScores(res.session?.scores || { Vata: 0, Pitta: 0, Kapha: 0 });

            if (res.isComplete) {
                const computedDosha = res?.result?.dosha || getDualDosha(res.session?.scores || scores);
                setDominantDosha(computedDosha);
                setCurrentQuestion(null);
                await saveProfile(computedDosha, res.result?.scores || res.session?.scores || scores, {
                    confidence: res.result?.confidence,
                    answeredCount: res.result?.answeredCount,
                    questionPath: res.result?.questionPath,
                    version: res.result?.version || res.session?.version,
                });
                setStep("result");
            } else {
                setCurrentQuestion(res.nextQuestion || null);
                if (res.nextQuestion) {
                    setHistoryStack((prev) => [...prev, { session: res.session, question: res.nextQuestion }]);
                }
            }
        } catch (error) {
            console.error("Failed to analyze answer", error);
            toast.error("Could not continue the quiz. Please retry.");
        }
        setLoadingQuestion(false);
    };

    const handlePreviousQuestion = () => {
        if (loadingQuestion || historyStack.length <= 1) return;

        const newStack = historyStack.slice(0, -1);
        const previousState = newStack[newStack.length - 1];
        if (!previousState) return;

        setHistoryStack(newStack);
        setQuizSession(previousState.session);
        setCurrentQuestion(previousState.question);
        setScores(previousState.session.scores || { Vata: 0, Pitta: 0, Kapha: 0 });
    };

    const saveProfile = async (
        dosha: string,
        finalScores: QuizScores,
        quizMeta?: { confidence?: number; answeredCount?: number; questionPath?: string[]; version?: string }
    ) => {
        if (!user) return;
        setSaving(true);
        try {
            await authApi.saveDoshaProfile(dosha, finalScores, quizMeta);
            // Update localStorage user with doshaProfile
            const stored = JSON.parse(localStorage.getItem("user") || "{}");
            stored.doshaProfile = {
                dosha,
                scores: finalScores,
                confidence: quizMeta?.confidence,
                answeredCount: quizMeta?.answeredCount,
                questionPath: quizMeta?.questionPath || [],
                version: quizMeta?.version,
                completedAt: new Date().toISOString(),
            };
            localStorage.setItem("user", JSON.stringify(stored));
            await loadQuizHistory();
            toast.success("Your Dosha profile has been saved! 🌿");
        } catch (e) {
            console.error("Failed to save dosha profile", e);
        }
        setSaving(false);
    };

    const restart = () => {
        setScores({ Vata: 0, Pitta: 0, Kapha: 0 });
        setQuizSession(null);
        setCurrentQuestion(null);
        setDominantDosha("");
        setStep("intro");
        setLoadingQuestion(false);
        setHistoryStack([]);
    };

    // Get the primary dosha info (use first dosha if dual)
    const primaryDosha = dominantDosha.split("-")[0] || "Vata";
    const profile = DOSHA_PROFILES[primaryDosha];
    const answeredCount = quizSession?.answers?.length || 0;
    const progress = step === "result" ? 100 : Math.min(100, (answeredCount / 12) * 100);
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
                                Answer adaptive questions about your natural tendencies to reveal your unique Ayurvedic constitution — your <em>Prakriti</em>.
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

                            <button onClick={startAdaptiveQuiz}
                                disabled={loadingQuestion}
                                className="inline-flex items-center gap-2 bg-amber-700 text-white px-8 py-3 rounded-xl text-sm font-semibold hover:bg-amber-800 transition-colors">
                                {loadingQuestion ? "Preparing Quiz..." : "Begin Assessment"} <ArrowRight className="h-4 w-4" />
                            </button>
                            <p className="text-xs text-muted-foreground mt-4">~3 minutes · adaptive 8–12 questions</p>
                        </motion.div>
                    )}

                    {/* ── QUIZ SCREEN ── */}
                    {step === "quiz" && (
                        <motion.div key="quiz" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
                            {/* Progress */}
                            <div className="mb-8">
                                <div className="flex justify-between text-xs text-muted-foreground mb-2">
                                    <span>Question {Math.max(1, answeredCount + (step === "quiz" ? 1 : 0))} of up to 12</span>
                                    <span>{Math.round(progress)}% complete</span>
                                </div>
                                <div className="h-2 bg-border rounded-full">
                                    <motion.div className="h-2 bg-amber-500 rounded-full" animate={{ width: `${progress}%` }} transition={{ duration: 0.4 }} />
                                </div>
                                {quizSession?.confidence !== undefined && (
                                    <p className="text-[11px] text-muted-foreground mt-2">Accuracy confidence: {Math.round((quizSession.confidence || 0) * 100)}%</p>
                                )}
                            </div>

                            {/* Question */}
                            <AnimatePresence mode="wait">
                                <motion.div key={currentQuestion?.id || "loading"} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                                    transition={{ duration: 0.25 }}>
                                    <h2 className="font-serif text-2xl font-bold mb-6 text-center">
                                        {currentQuestion?.question || "Loading next question..."}
                                    </h2>
                                    <div className="space-y-3">
                                        {(currentQuestion?.options || []).map((opt, i) => {
                                            const doshaColors: Record<string, string> = {
                                                Vata: "hover:border-purple-400 hover:bg-purple-50",
                                                Pitta: "hover:border-orange-400 hover:bg-orange-50",
                                                Kapha: "hover:border-teal-400 hover:bg-teal-50",
                                            };
                                            return (
                                                <button key={opt.id} onClick={() => handleAnswer(opt)} disabled={loadingQuestion}
                                                    className={`w-full text-left p-4 rounded-xl border border-border bg-background transition-all text-sm hover:shadow-sm disabled:opacity-60 disabled:cursor-not-allowed ${doshaColors[opt.dosha]}`}>
                                                    <span className="text-muted-foreground mr-3 font-semibold">{String.fromCharCode(65 + i)}.</span>
                                                    {opt.text}
                                                </button>
                                            );
                                        })}
                                        {!currentQuestion && (
                                            <p className="text-sm text-muted-foreground text-center">Fetching adaptive question...</p>
                                        )}
                                    </div>
                                </motion.div>
                            </AnimatePresence>

                            {historyStack.length > 1 && (
                                <button
                                    onClick={handlePreviousQuestion}
                                    disabled={loadingQuestion}
                                    className="mt-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                                >
                                    <ArrowLeft className="h-4 w-4" /> Previous question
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

                            {user && (
                                <div className="border border-border rounded-xl p-5">
                                    <h3 className="font-semibold mb-3">📜 Quiz History</h3>
                                    {historyLoading ? (
                                        <p className="text-sm text-muted-foreground">Loading your previous quiz results...</p>
                                    ) : quizHistory.length === 0 ? (
                                        <p className="text-sm text-muted-foreground">No previous quiz attempts yet.</p>
                                    ) : (
                                        <div className="space-y-2">
                                            {quizHistory.slice(0, 5).map((item, idx) => {
                                                const total = (item.scores?.Vata || 0) + (item.scores?.Pitta || 0) + (item.scores?.Kapha || 0);
                                                const dateLabel = item.completedAt ? new Date(item.completedAt).toLocaleString() : "Unknown date";
                                                const vataPct = total > 0 ? Math.round(((item.scores?.Vata || 0) / total) * 100) : 0;
                                                const pittaPct = total > 0 ? Math.round(((item.scores?.Pitta || 0) / total) * 100) : 0;
                                                const kaphaPct = total > 0 ? Math.round(((item.scores?.Kapha || 0) / total) * 100) : 0;

                                                return (
                                                    <div key={`${item.completedAt || "unknown"}-${idx}`} className="rounded-lg border border-border/70 p-3 bg-background">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <p className="text-sm font-medium">{item.dosha}</p>
                                                            <p className="text-xs text-muted-foreground">{dateLabel}</p>
                                                        </div>
                                                        <p className="text-xs text-muted-foreground mt-1">
                                                            Vata {vataPct}% · Pitta {pittaPct}% · Kapha {kaphaPct}%
                                                            {typeof item.confidence === "number" ? ` · Confidence ${Math.round(item.confidence * 100)}%` : ""}
                                                        </p>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}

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
