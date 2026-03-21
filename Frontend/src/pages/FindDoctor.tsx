import { useState, useEffect } from "react";
import { MapPin, Phone, Globe, Star, Search, Loader2, Navigation, MessageSquare } from "lucide-react";
import { doctorApi } from "@/services/api";
import { toast } from "sonner";
import { motion } from "framer-motion";

const FindDoctor = () => {
    const [loading, setLoading] = useState(false);
    const [doctors, setDoctors] = useState<any[]>([]);
    const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [radius, setRadius] = useState(50);
    const [specialization, setSpecialization] = useState("");
    const [gettingLocation, setGettingLocation] = useState(false);

    const fetchDoctors = async (lat: number, lng: number) => {
        setLoading(true);
        try {
            const { doctors } = await doctorApi.getNearby(lat, lng, radius, specialization);
            setDoctors(doctors);
            if (doctors.length === 0) {
                toast.info("No doctors found in this radius. Try increasing it.");
            }
        } catch (err: any) {
            toast.error(err.message || "Failed to fetch doctors");
        } finally {
            setLoading(false);
        }
    };

    const handleGetLocation = () => {
        setGettingLocation(true);
        if (!navigator.geolocation) {
            toast.error("Geolocation is not supported by your browser");
            setGettingLocation(false);
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                setLocation({ lat: latitude, lng: longitude });
                fetchDoctors(latitude, longitude);
                setGettingLocation(false);
            },
            (error) => {
                console.error("Location error:", error);
                toast.error("Could not get your location. Please enter it manually or check permissions.");
                setGettingLocation(false);
            }
        );
    };

    // Initial fetch (if location permission already handled or default)
    useEffect(() => {
        // Optionally auto-fetch if location is already known
    }, []);

    const specialties = [
        "General Ayurveda", "Panchakarma", "Kaya Chikitsa", "Shalya Tantra",
        "Skin Care", "Digestive Health", "Stress Management", "Immunity"
    ];

    return (
        <div className="container-main py-12 min-h-[80vh]">
            <div className="max-w-4xl mx-auto text-center mb-12">
                <motion.h1
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="font-serif text-4xl font-bold mb-4"
                >
                    Find an Ayurvedic Practitioner
                </motion.h1>
                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="text-muted-foreground text-lg"
                >
                    Connect with certified Ayurvedic doctors and experts near you
                </motion.p>
            </div>

            <div className="bg-secondary/30 p-6 rounded-2xl border border-border mb-12 backdrop-blur-sm">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                    <div className="md:col-span-1">
                        <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block">Your Location</label>
                        <button
                            onClick={handleGetLocation}
                            disabled={gettingLocation}
                            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-background border border-border rounded-lg hover:bg-secondary transition-colors disabled:opacity-50"
                        >
                            {gettingLocation ? <Loader2 className="h-4 w-4 animate-spin" /> : <Navigation className="h-4 w-4" />}
                            {location ? "Update Location" : "Detect Location"}
                        </button>
                    </div>

                    <div className="md:col-span-1">
                        <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block">Search Radius (km)</label>
                        <select
                            value={radius}
                            onChange={(e) => setRadius(Number(e.target.value))}
                            className="w-full px-4 py-2.5 bg-background border border-border rounded-lg outline-none focus:ring-2 focus:ring-brand-olive/20"
                        >
                            <option value={10}>10 km</option>
                            <option value={25}>25 km</option>
                            <option value={50}>50 km</option>
                            <option value={100}>100 km</option>
                            <option value={500}>500 km</option>
                        </select>
                    </div>

                    <div className="md:col-span-1">
                        <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 block">Specialty</label>
                        <select
                            value={specialization}
                            onChange={(e) => setSpecialization(e.target.value)}
                            className="w-full px-4 py-2.5 bg-background border border-border rounded-lg outline-none focus:ring-2 focus:ring-brand-olive/20"
                        >
                            <option value="">All Specialties</option>
                            {specialties.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>

                    <div className="md:col-span-1">
                        <button
                            onClick={() => location && fetchDoctors(location.lat, location.lng)}
                            disabled={loading || !location}
                            className="w-full flex items-center justify-center gap-2 px-6 py-2.5 bg-brand-olive text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 font-medium"
                        >
                            <Search className="h-4 w-4" />
                            Find Doctors
                        </button>
                    </div>
                </div>
                {!location && !gettingLocation && (
                    <p className="text-[10px] text-center mt-4 text-muted-foreground italic flex items-center justify-center gap-1">
                        <MapPin className="h-3 w-3" /> Detect your location to find doctors nearby
                    </p>
                )}
            </div>

            {loading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                    <Loader2 className="h-10 w-10 animate-spin text-brand-olive" />
                    <p className="text-muted-foreground animate-pulse">Searching for practitioners...</p>
                </div>
            ) : doctors.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {doctors.map((doc, i) => (
                        <motion.div
                            key={doc._id}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: i * 0.05 }}
                            className="group bg-background border border-border rounded-2xl overflow-hidden hover:shadow-xl hover:border-brand-olive/30 transition-all"
                        >
                            <div className="p-6">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="flex gap-4">
                                        <div className="w-16 h-16 rounded-xl bg-brand-olive/10 flex items-center justify-center text-brand-olive shrink-0 overflow-hidden border border-brand-olive/5">
                                            {doc.image ? (
                                                <img src={doc.image} alt={doc.name} className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="font-serif text-2xl font-bold uppercase">{doc.name.charAt(0)}</div>
                                            )}
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg leading-tight group-hover:text-brand-olive transition-colors">{doc.name}</h3>
                                            <p className="text-sm text-brand-olive font-medium mt-1">{doc.specialization.join(", ")}</p>
                                            <div className="flex items-center gap-1 mt-2">
                                                <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                                                <span className="text-sm font-bold">{doc.rating || "New"}</span>
                                                <span className="text-xs text-muted-foreground">({doc.reviewsCount || 0} reviews)</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-3 pt-4 border-t border-border">
                                    <div className="flex items-start gap-3 text-sm text-muted-foreground">
                                        <MapPin className="h-4 w-4 mt-0.5 shrink-0" />
                                        <span className="line-clamp-2">{doc.address}</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                                        <Phone className="h-4 w-4 shrink-0" />
                                        <span>{doc.phone}</span>
                                    </div>
                                    {doc.website && (
                                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                                            <Globe className="h-4 w-4 shrink-0" />
                                            <a href={doc.website} target="_blank" rel="noopener noreferrer" className="hover:text-brand-olive hover:underline truncate">
                                                {doc.website.replace(/^https?:\/\//, '')}
                                            </a>
                                        </div>
                                    )}
                                </div>

                                <div className="mt-6 flex gap-3">
                                    <button className="flex-1 px-4 py-2 bg-brand-olive text-white text-xs font-bold rounded-lg hover:opacity-90 transition-opacity">
                                        Book Appointment
                                    </button>
                                    <button className="px-3 py-2 border border-border rounded-lg hover:bg-secondary transition-colors">
                                        <MessageSquare className="h-4 w-4 text-muted-foreground" />
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            ) : location && !loading ? (
                <div className="text-center py-20 bg-secondary/10 rounded-3xl border border-dashed border-border">
                    <MapPin className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
                    <h3 className="text-xl font-bold mb-2">No Doctors Found</h3>
                    <p className="text-muted-foreground max-w-sm mx-auto">
                        We couldn't find any Ayurvedic practitioners within {radius}km of your location. Try searching in a wider area.
                    </p>
                </div>
            ) : (
                <div className="text-center py-20 bg-secondary/20 rounded-3xl border border-border">
                    <div className="w-16 h-16 bg-background rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
                        <Search className="h-6 w-6 text-brand-olive" />
                    </div>
                    <h3 className="text-xl font-bold mb-3">Nearby Practitioners</h3>
                    <p className="text-muted-foreground max-w-md mx-auto mb-8 px-6">
                        Enter your location to find registered Ayurvedic doctors, clinics, and specialists near your area.
                    </p>
                </div>
            )}
        </div>
    );
};

export default FindDoctor;
