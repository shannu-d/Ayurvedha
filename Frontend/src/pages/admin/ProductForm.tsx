import { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, Loader2, Plus, X, Image as ImageIcon, Sparkles, Languages, Save } from "lucide-react";
import { adminApi, productApi } from "@/services/api";
import { toast } from "sonner";

const DEFAULT_CATEGORIES = [
  "Antibacterial", "Antiviral", "Antifungal", "Anti-inflammatory", "Antioxidant",
  "Immunomodulator", "Adaptogen", "Digestive", "Detoxifying", "Analgesic",
  "Anti-diabetic", "Cardioprotective", "Hepatoprotective", "Neuroprotective",
  "Skin-healing", "Respiratory-support"
];
const TASTE_OPTIONS = ["Sweet", "Sour", "Salty", "Pungent", "Bitter", "Astringent", "Amla (sour)", "Kashaya (astringent)"];
const GUNA_OPTIONS = ["Light", "Heavy", "Dry", "Oily", "Sharp", "Dull", "Hot", "Cold", "Rough", "Smooth"];
const DOSHA_OPTIONS = ["Vata", "Pitta", "Kapha"];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const SectionHeader = ({ title, subtitle }: { title: string; subtitle?: string }) => (
  <div className="border-b border-border pb-3 mb-5">
    <h2 className="font-semibold text-base">{title}</h2>
    {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
  </div>
);

const Field = ({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) => (
  <div>
    <label className="text-sm font-medium mb-1.5 block">{label}{required && " *"}</label>
    {children}
  </div>
);

const inputClass = "w-full px-3 py-2.5 text-sm border border-border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring";
const textareaClass = `${inputClass} resize-none`;

// ─── Multi-value list editor (tags input) ─────────────────────────────────────
const TagsInput = ({ values = [], onChange, placeholder }: { values?: string[]; onChange: (v: string[]) => void; placeholder?: string }) => {
  const [draft, setDraft] = useState("");
  const safeValues = values || [];
  const add = () => { const t = draft.trim(); if (t && !safeValues.includes(t)) { onChange([...safeValues, t]); } setDraft(""); };
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
          placeholder={placeholder || "Type and press Enter"} className={`${inputClass} flex-1`} />
        <button type="button" onClick={add} className="px-3 py-2 border border-border rounded-md text-sm hover:bg-secondary transition-colors">
          <Plus className="h-4 w-4" />
        </button>
      </div>
      {safeValues.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {safeValues.map((v, i) => (
            <span key={i} className="inline-flex items-center gap-1.5 text-xs bg-secondary px-2.5 py-1 rounded-full">
              {v}
              <button type="button" onClick={() => onChange(safeValues.filter((_, j) => j !== i))} className="hover:text-destructive"><X className="h-3 w-3" /></button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Dynamic key-value pair editor ───────────────────────────────────────────
const PairsInput = ({ values = [], onChange, keyLabel, valueLabel }: { values?: { form?: string; groupName?: string; amount?: string; detail?: string }[]; onChange: (v: any[]) => void; keyLabel: string; valueLabel: string }) => {
  const safeValues = values || [];
  const keyField = keyLabel === "Form" ? "form" : "groupName";
  const valField = keyLabel === "Form" ? "amount" : "detail";
  return (
    <div className="space-y-2">
      {safeValues.map((item, i) => (
        <div key={i} className="flex gap-2 items-start">
          <input value={(item as any)[keyField] || ""} onChange={e => { const upd = [...safeValues]; (upd[i] as any)[keyField] = e.target.value; onChange(upd); }}
            placeholder={keyLabel} className={`${inputClass} w-32 flex-shrink-0`} />
          <input value={(item as any)[valField] || ""} onChange={e => { const upd = [...safeValues]; (upd[i] as any)[valField] = e.target.value; onChange(upd); }}
            placeholder={valueLabel} className={`${inputClass} flex-1`} />
          <button type="button" onClick={() => onChange(safeValues.filter((_, j) => j !== i))} className="mt-2.5 hover:text-destructive flex-shrink-0"><X className="h-4 w-4" /></button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...safeValues, { [keyField]: "", [valField]: "" }])}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <Plus className="h-3.5 w-3.5" /> Add {keyLabel}
      </button>
    </div>
  );
};

// ─── Checkbox multi-select ────────────────────────────────────────────────────
const CheckboxGroup = ({ options, values = [], onChange }: { options: string[]; values?: string[]; onChange: (v: string[]) => void }) => {
  const safeValues = values || [];
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(opt => (
        <label key={opt} className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border cursor-pointer transition-colors ${safeValues.includes(opt) ? "bg-foreground text-background border-foreground" : "border-border hover:bg-secondary"}`}>
          <input type="checkbox" className="sr-only" checked={safeValues.includes(opt)}
            onChange={e => onChange(e.target.checked ? [...safeValues, opt] : safeValues.filter(v => v !== opt))} />
          {opt}
        </label>
      ))}
    </div>
  );
};

// ─── Main component ───────────────────────────────────────────────────────────
const ProductForm = () => {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isFetchingPubmed, setIsFetchingPubmed] = useState(false);

  // ── Product fields ──────────────────────────────────────────────────────────
  const [product, setProduct] = useState({
    name: "", price: "", originalPrice: "", description: "",
    category: DEFAULT_CATEGORIES[0], stock: "", featured: false,
  });

  // ── Image fields ────────────────────────────────────────────────────────────
  const [primaryImage, setPrimaryImage] = useState("");
  const [additionalImages, setAdditionalImages] = useState<string[]>([]);
  const [imgDraft, setImgDraft] = useState("");

  // ── Herb: Botanical ─────────────────────────────────────────────────────────
  const [botanical, setBotanical] = useState({
    botanicalName: "", englishName: "", sanskritName: "",
    family: "", geographicOrigin: "", otherNames: [] as string[],
    partUsed: [] as string[],
  });

  // ── Herb: Ayurvedic properties ─────────────────────────────────────────────
  const [properties, setProperties] = useState({
    taste: [] as string[], guna: [] as string[],
    energy: "", vipaka: "", dosha: [] as string[],
  });

  // ── Herb: Clinical ─────────────────────────────────────────────────────────
  const [clinical, setClinical] = useState({
    description: "",
    benefits: [] as string[],
    healthBenefitGroups: [] as { groupName: string; detail: string }[],
    dosageForms: [] as { form: string; amount: string }[],
    uses: [] as string[],
    indications: [] as string[],
    precautions: [] as string[],
    contraindications: [] as string[],
    storageInstructions: [] as string[],
  });

  // ── Herb: Science (Layer 3) ─────────────────────────────────────────────────
  const [science, setScience] = useState({
    researchBadge: false,
    activeCompounds: [] as string[],
    pubmedLinks: [] as string[],
  });

  // ── Herb: Translations (Layer 4) ────────────────────────────────────────────
  const [translations, setTranslations] = useState<Record<string, any>>({
    te: { description: "", benefits: [], uses: [], indications: [], healthBenefitGroups: [], precautions: [], contraindications: [], storageInstructions: [], englishName: "", family: "", taste: [], guna: [], energy: "", vipaka: "", dosha: [], dosage: "", activeCompounds: [] },
    hi: { description: "", benefits: [], uses: [], indications: [], healthBenefitGroups: [], precautions: [], contraindications: [], storageInstructions: [], englishName: "", family: "", taste: [], guna: [], energy: "", vipaka: "", dosha: [], dosage: "", activeCompounds: [] },
    ta: { description: "", benefits: [], uses: [], indications: [], healthBenefitGroups: [], precautions: [], contraindications: [], storageInstructions: [], englishName: "", family: "", taste: [], guna: [], energy: "", vipaka: "", dosha: [], dosage: "", activeCompounds: [] },
    ml: { description: "", benefits: [], uses: [], indications: [], healthBenefitGroups: [], precautions: [], contraindications: [], storageInstructions: [], englishName: "", family: "", taste: [], guna: [], energy: "", vipaka: "", dosha: [], dosage: "", activeCompounds: [] },
  });

  const updateTrans = (lang: string, field: string, val: any) => {
    setTranslations(prev => ({ ...prev, [lang]: { ...prev[lang], [field]: val } }));
  };

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async (e?: React.FormEvent, isQuickSave = false) => {
    if (e) e.preventDefault();
    setSaving(true);
    const allImages = [primaryImage, ...additionalImages].filter(Boolean);
    const data = {
      name: product.name.trim(),
      price: Number(product.price),
      originalPrice: product.originalPrice ? Number(product.originalPrice) : undefined,
      description: product.description.trim(),
      category: product.category,
      image: primaryImage.trim(),
      images: allImages,
      stock: Number(product.stock),
      featured: product.featured,
      herb: {
        name: product.name.trim(),
        ...botanical,
        category: [product.category],
        description: clinical.description || product.description.trim(),
        ...properties,
        ...clinical,
        ...science,
        translations: translations,
      },
    };
    try {
      if (isEdit) { await adminApi.updateProduct(id!, data); toast.success("Product updated"); }
      else { await adminApi.addProduct(data); toast.success("Product added"); }
      if (!isQuickSave) {
        navigate("/admin/products");
      }
    } catch (err: any) { toast.error(err?.message || "Failed to save product"); }
    setSaving(false);
  };

  // Ctrl+S shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSubmit(undefined, true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, botanical, properties, clinical, translations, primaryImage, additionalImages]);

  // AI Auto-Fill Handler
  const handleAutoFill = async () => {
    if (!product.name.trim()) {
      toast.error("Please enter a product name first");
      return;
    }
    setIsGenerating(true);
    try {
      const data = await adminApi.autoFillHerb(product.name);
      if (data) {
        setBotanical(prev => ({
          ...prev,
          botanicalName: data.botanicalName || prev.botanicalName,
          englishName: data.englishName || prev.englishName,
          sanskritName: data.sanskritName || prev.sanskritName,
          family: data.family || prev.family,
          geographicOrigin: data.geographicOrigin || prev.geographicOrigin,
          otherNames: data.otherNames || prev.otherNames,
          partUsed: data.partUsed || prev.partUsed,
        }));
        setProperties(prev => ({
          ...prev,
          taste: data.taste || prev.taste,
          guna: data.guna || prev.guna,
          energy: data.energy || prev.energy,
          vipaka: data.vipaka || prev.vipaka,
          dosha: data.dosha || prev.dosha,
        }));
        setClinical(prev => ({
          ...prev,
          description: data.description || prev.description,
          benefits: data.benefits || prev.benefits,
          healthBenefitGroups: data.healthBenefitGroups || prev.healthBenefitGroups,
          dosageForms: data.dosageForms || prev.dosageForms,
          uses: data.uses || prev.uses,
          indications: data.indications || prev.indications,
          precautions: data.precautions || prev.precautions,
          contraindications: data.contraindications || prev.contraindications,
          storageInstructions: data.storageInstructions || prev.storageInstructions,
        }));
        setScience({
          researchBadge: data.researchBadge ?? false,
          activeCompounds: data.activeCompounds || [],
          pubmedLinks: data.pubmedLinks || [],
        });
        if (data.category) {
          setProduct(prev => ({ ...prev, category: data.category }));
        }
        if (data.suggestedImageUrls && data.suggestedImageUrls.length > 0) {
          setPrimaryImage(data.suggestedImageUrls[0]);
          if (data.suggestedImageUrls.length > 1) {
            setAdditionalImages(data.suggestedImageUrls.slice(1));
          }
        }
        toast.success("AI Auto-filled from Ayurvedic Database (including images & science)");
        setActiveSection(2);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to auto-fill details");
    } finally {
      setIsGenerating(false);
    }
  };

  // AI Translate Handler
  const handleAutoTranslate = async () => {
    const contentToTranslate = {
      description: clinical.description || product.description,
      benefits: clinical.benefits,
      uses: clinical.uses,
      indications: clinical.indications,
      healthBenefitGroups: clinical.healthBenefitGroups,
      precautions: clinical.precautions,
      contraindications: clinical.contraindications,
      storageInstructions: clinical.storageInstructions,
      englishName: botanical.englishName,
      family: botanical.family,
      taste: properties.taste,
      guna: properties.guna,
      energy: properties.energy,
      vipaka: properties.vipaka,
      dosha: properties.dosha,
      dosage: clinical.dosageForms.length
        ? clinical.dosageForms.map(d => `${d.form}: ${d.amount}`).join(", ")
        : clinical.description,
      activeCompounds: science.activeCompounds,
    };
    if (!contentToTranslate.description && !contentToTranslate.benefits.length && !contentToTranslate.englishName) {
      toast.error("Add some content to translate first");
      return;
    }
    setIsTranslating(true);
    try {
      const langs = ["te", "hi", "ta", "ml"];
      for (const lang of langs) {
        toast.info(`Translating ${lang === 'te' ? 'Telugu' : lang === 'hi' ? 'Hindi' : lang === 'ta' ? 'Tamil' : 'Malayalam'}...`, { duration: 1500 });
        const transResults: Record<string, any> = await adminApi.autoTranslateHerb(contentToTranslate, [lang]);

        setTranslations(prev => ({
          ...prev,
          [lang]: { ...(prev[lang] || {}), ...(transResults[lang] || {}) }
        }));
      }
      toast.success("AI Translated all sections into 4 regional languages sequentially");
    } catch (err: any) {
      toast.error(err.message || "Translation failed");
    } finally {
      setIsTranslating(false);
    }
  };

  const handleFetchPubmed = async () => {
    if (!product.name.trim()) {
      toast.error("Please enter a product name first");
      return;
    }
    setIsFetchingPubmed(true);
    try {
      const data = await adminApi.fetchPubmedArticles(product.name, science.activeCompounds);
      if (data && data.pubmedLinks) {
        setScience(prev => ({
          ...prev,
          pubmedLinks: Array.from(new Set([...prev.pubmedLinks, ...data.pubmedLinks])),
          researchBadge: data.pubmedLinks.length > 0 ? true : prev.researchBadge
        }));
        toast.success(`Found ${data.pubmedLinks.length} research links on PubMed`);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to fetch PubMed articles");
    } finally {
      setIsFetchingPubmed(false);
    }
  };

  const handleCopyEnglishToAll = () => {
    const baseContent = {
      description: clinical.description || product.description,
      benefits: clinical.benefits,
      uses: clinical.uses,
      indications: clinical.indications,
      healthBenefitGroups: clinical.healthBenefitGroups,
      precautions: clinical.precautions,
      contraindications: clinical.contraindications,
      storageInstructions: clinical.storageInstructions,
      englishName: botanical.englishName,
      family: botanical.family,
      taste: properties.taste,
      guna: properties.guna,
      energy: properties.energy,
      vipaka: properties.vipaka,
      dosha: properties.dosha,
      dosage: clinical.dosageForms.length
        ? clinical.dosageForms.map(d => `${d.form}: ${d.amount}`).join(", ")
        : clinical.description,
      activeCompounds: science.activeCompounds,
      botanicalName: botanical.botanicalName,
      sanskritName: botanical.sanskritName,
      geographicOrigin: botanical.geographicOrigin,
      otherNames: botanical.otherNames,
      dosageForms: clinical.dosageForms,
    };

    setTranslations(prev => {
      const next = { ...prev };
      ["te", "hi", "ta", "ml"].forEach(lang => {
        next[lang] = { ...baseContent };
      });
      return next;
    });
    toast.success("Copied English content (including Botanical & Data) to all translation fields");
  };

  // ── Load data in edit mode ─────────────────────────────────────────────────
  useEffect(() => {
    productApi.getCategories().then((cats: string[]) => {
      if (cats.length > 0) {
        setCategories(prev => Array.from(new Set([...prev, ...cats])));
      }
    }).catch(() => { });
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    const load = async () => {
      try {
        const data: any = await productApi.getById(id!);
        const p = data.product || data;
        const h = data.herb || null;
        setProduct({ name: p.name, price: String(p.price), originalPrice: String(p.originalPrice || ""), description: p.description, category: p.category, stock: String(p.stock), featured: p.featured || false });
        setPrimaryImage(p.image || "");
        setAdditionalImages(p.images?.filter((img: string) => img !== p.image) || []);
        if (h) {
          setBotanical({ botanicalName: h.botanicalName || "", englishName: h.englishName || "", sanskritName: h.sanskritName || "", family: h.family || "", geographicOrigin: h.geographicOrigin || "", otherNames: h.otherNames || [], partUsed: h.partUsed || [] });
          setProperties({ taste: h.taste || [], guna: h.guna || [], energy: h.energy || "", vipaka: h.vipaka || "", dosha: h.dosha || [] });
          setClinical({
            description: h.description || "",
            benefits: h.benefits || [],
            healthBenefitGroups: h.healthBenefitGroups || [],
            dosageForms: h.dosageForms || [],
            uses: h.uses || [],
            indications: h.indications || [],
            precautions: h.precautions || [],
            contraindications: h.contraindications || [],
            storageInstructions: h.storageInstructions || []
          });
          setScience({
            researchBadge: h.researchBadge || false,
            activeCompounds: h.activeCompounds || [],
            pubmedLinks: h.pubmedLinks || [],
          });
          if (h.translations) {
            setTranslations(prev => ({ ...prev, ...h.translations }));
          }
        }
      } catch { toast.error("Failed to load product"); navigate("/admin/products"); }
      setLoading(false);
    };
    load();
  }, [id, isEdit, navigate]);

  if (loading) return <div className="flex justify-center items-center min-h-[60vh]"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;

  const sections = ["Basic Info", "Images", "Botanical", "Ayurvedic", "Benefits & Dosage", "Science", "Translations"];

  return (
    <div className="container-main py-10 max-w-3xl">
      <Link to="/admin/products" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="h-4 w-4" /> Back to Products
      </Link>
      <h1 className="font-serif text-3xl font-bold mb-2">{isEdit ? "Edit Product" : "Add New Product"}</h1>
      <p className="text-sm text-muted-foreground mb-8">Fill in the product details and Ayurvedic herb information</p>

      {/* Section nav tabs */}
      <div className="flex gap-1 mb-8 overflow-x-auto pb-1">
        {sections.map((s, i) => (
          <button key={s} type="button" onClick={() => setActiveSection(i)}
            className={`px-3 py-1.5 text-xs font-medium rounded-full whitespace-nowrap transition-colors ${activeSection === i ? "bg-foreground text-background" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>
            {i + 1}. {s}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {activeSection === 0 && (
          <div className="space-y-4">
            <SectionHeader title="Basic Product Information" subtitle="Core details that appear on the product card and listing" />
            <Field label="Product Name" required>
              <div className="flex gap-2">
                <input type="text" required value={product.name} onChange={e => setProduct({ ...product, name: e.target.value })} className={inputClass} placeholder="e.g. Ashwagandha Root Extract" />
                <button type="button" onClick={handleAutoFill} disabled={isGenerating}
                  className="flex items-center gap-2 px-4 py-2 bg-brand-olive text-white text-sm font-medium rounded-md hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap">
                  {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  Auto_fill from database
                </button>
              </div>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Selling Price (₹)" required>
                <input type="number" required min={0} value={product.price} onChange={e => setProduct({ ...product, price: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Original Price (₹)">
                <input type="number" min={0} value={product.originalPrice} onChange={e => setProduct({ ...product, originalPrice: e.target.value })} className={inputClass} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Category" required>
                <select value={product.category} onChange={e => setProduct({ ...product, category: e.target.value })} className={inputClass}>
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Stock Quantity" required>
                <input type="number" required min={0} value={product.stock} onChange={e => setProduct({ ...product, stock: e.target.value })} className={inputClass} />
              </Field>
            </div>
            <Field label="Short Description" required>
              <textarea required rows={3} value={product.description} onChange={e => setProduct({ ...product, description: e.target.value })} className={textareaClass} />
            </Field>
            <div className="flex items-center gap-3 p-3 border border-border rounded-md">
              <input type="checkbox" id="featured" checked={product.featured} onChange={e => setProduct({ ...product, featured: e.target.checked })} className="h-4 w-4 rounded" />
              <label htmlFor="featured" className="text-sm font-medium cursor-pointer">Feature on Homepage</label>
            </div>
          </div>
        )}

        {activeSection === 1 && (
          <div className="space-y-5">
            <SectionHeader title="Product Images" subtitle="Paste image URLs" />
            <Field label="Primary Image URL" required>
              <div className="flex gap-2">
                <input type="url" value={primaryImage} onChange={e => setPrimaryImage(e.target.value)} className={`${inputClass} flex-1`} />
                <span className="flex items-center px-3 border border-border rounded-md text-muted-foreground"><ImageIcon className="h-4 w-4" /></span>
              </div>
              {primaryImage && (
                <div className="mt-3 relative w-32 h-32">
                  <img src={primaryImage} alt="Preview" className="w-full h-full object-cover rounded-md border border-border" />
                  <button type="button" onClick={() => setPrimaryImage("")} className="absolute top-1 right-1 bg-background rounded-full p-0.5 border border-border hover:bg-destructive hover:text-white transition-colors"><X className="h-3 w-3" /></button>
                </div>
              )}
            </Field>
            <Field label="Additional Images">
              <div className="flex gap-2 mb-3">
                <input type="url" value={imgDraft} onChange={e => setImgDraft(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); if (imgDraft.trim()) { setAdditionalImages(prev => [...prev, imgDraft.trim()]); setImgDraft(""); } } }} className={`${inputClass} flex-1`} placeholder="Paste URL and press Enter" />
                <button type="button" onClick={() => { if (imgDraft.trim()) { setAdditionalImages(prev => [...prev, imgDraft.trim()]); setImgDraft(""); } }} className="px-3 py-2 border border-border rounded-md hover:bg-secondary"><Plus className="h-4 w-4" /></button>
              </div>
              {additionalImages.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  {additionalImages.map((img, i) => (
                    <div key={i} className="relative w-24 h-24">
                      <img src={img} alt={`Img ${i}`} className="w-full h-full object-cover rounded-md border border-border" />
                      <button type="button" onClick={() => setAdditionalImages(prev => prev.filter((_, j) => j !== i))} className="absolute top-1 right-1 bg-background rounded-full p-0.5 border border-border hover:bg-destructive hover:text-white transition-colors"><X className="h-3 w-3" /></button>
                    </div>
                  ))}
                </div>
              )}
            </Field>
          </div>
        )}

        {activeSection === 2 && (
          <div className="space-y-4">
            <SectionHeader title="Botanical Information" />
            <div className="grid grid-cols-2 gap-4">
              <Field label="Botanical Name">
                <input value={botanical.botanicalName} onChange={e => setBotanical({ ...botanical, botanicalName: e.target.value })} className={inputClass} />
              </Field>
              <Field label="English Name">
                <input value={botanical.englishName} onChange={e => setBotanical({ ...botanical, englishName: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Sanskrit Name">
                <input value={botanical.sanskritName} onChange={e => setBotanical({ ...botanical, sanskritName: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Plant Family">
                <input value={botanical.family} onChange={e => setBotanical({ ...botanical, family: e.target.value })} className={inputClass} />
              </Field>
            </div>
            <Field label="Geographic Origin">
              <input value={botanical.geographicOrigin} onChange={e => setBotanical({ ...botanical, geographicOrigin: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Other Names">
              <TagsInput values={botanical.otherNames} onChange={v => setBotanical({ ...botanical, otherNames: v })} />
            </Field>
            <Field label="Parts Used">
              <TagsInput values={botanical.partUsed} onChange={v => setBotanical({ ...botanical, partUsed: v })} />
            </Field>
          </div>
        )}

        {activeSection === 3 && (
          <div className="space-y-5">
            <SectionHeader title="Ayurvedic Properties" />
            <Field label="Rasa — Taste">
              <CheckboxGroup options={TASTE_OPTIONS} values={properties.taste} onChange={v => setProperties({ ...properties, taste: v })} />
            </Field>
            <Field label="Guna — Quality">
              <CheckboxGroup options={GUNA_OPTIONS} values={properties.guna} onChange={v => setProperties({ ...properties, guna: v })} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Virya — Energy">
                <select value={properties.energy} onChange={e => setProperties({ ...properties, energy: e.target.value })} className={inputClass}>
                  <option value="">Select…</option>
                  <option>Hot</option>
                  <option>Cold</option>
                  <option>Neutral</option>
                </select>
              </Field>
              <Field label="Vipaka — Post-digestive">
                <select value={properties.vipaka} onChange={e => setProperties({ ...properties, vipaka: e.target.value })} className={inputClass}>
                  <option value="">Select…</option>
                  <option>Sweet</option>
                  <option>Sour</option>
                  <option>Pungent</option>
                </select>
              </Field>
            </div>
            <Field label="Dosha — Balances">
              <CheckboxGroup options={DOSHA_OPTIONS} values={properties.dosha} onChange={v => setProperties({ ...properties, dosha: v })} />
            </Field>
          </div>
        )}

        {activeSection === 4 && (
          <div className="space-y-5">
            <SectionHeader title="Benefits & Dosage" />
            <Field label="Full Description">
              <textarea rows={4} value={clinical.description} onChange={e => setClinical({ ...clinical, description: e.target.value })} className={textareaClass} />
            </Field>
            <Field label="Key Benefits">
              <TagsInput values={clinical.benefits} onChange={v => setClinical({ ...clinical, benefits: v })} />
            </Field>
            <Field label="Usage & Indications">
              <TagsInput values={clinical.uses} onChange={v => setClinical({ ...clinical, uses: v })} />
            </Field>
            <Field label="Health Benefit Groups">
              <PairsInput values={clinical.healthBenefitGroups} onChange={v => setClinical({ ...clinical, healthBenefitGroups: v })} keyLabel="Group" valueLabel="Detail" />
            </Field>
            <Field label="Dosage by Form">
              <PairsInput values={clinical.dosageForms} onChange={v => setClinical({ ...clinical, dosageForms: v })} keyLabel="Form" valueLabel="Amount" />
            </Field>
          </div>
        )}

        {activeSection === 5 && (
          <div className="space-y-5">
            <SectionHeader title="Clinical Information" />
            <Field label="Indications">
              <TagsInput values={clinical.indications} onChange={v => setClinical({ ...clinical, indications: v })} />
            </Field>
            <Field label="Precautions">
              <TagsInput values={clinical.precautions} onChange={v => setClinical({ ...clinical, precautions: v })} />
            </Field>
            <Field label="Contraindications">
              <TagsInput values={clinical.contraindications} onChange={v => setClinical({ ...clinical, contraindications: v })} />
            </Field>
            <Field label="Storage">
              <TagsInput values={clinical.storageInstructions} onChange={v => setClinical({ ...clinical, storageInstructions: v })} />
            </Field>
          </div>
        )}

        {activeSection === 5 && (
          <div className="space-y-5">
            <SectionHeader title="Scientific Validation (Layer 3)" subtitle="Peer-reviewed research and pharmacological compounds" />
            <div className="flex items-center gap-3 p-4 border border-blue-100 bg-blue-50/50 rounded-md">
              <input type="checkbox" id="researchBadge" checked={science.researchBadge} onChange={e => setScience({ ...science, researchBadge: e.target.checked })} className="h-4 w-4 rounded" />
              <label htmlFor="researchBadge" className="text-sm font-medium cursor-pointer">Research Backed (Layer 3 Badge)</label>
            </div>
            <Field label="Active Compounds (e.g. Curcumin, Withanolides)">
              <TagsInput values={science.activeCompounds} onChange={v => setScience({ ...science, activeCompounds: v })} placeholder="Type compound and press Enter" />
            </Field>
            <Field label="Research / PubMed Links">
              <div className="flex gap-2 mb-2">
                <TagsInput values={science.pubmedLinks} onChange={v => setScience({ ...science, pubmedLinks: v })} placeholder="Paste PubMed URL and press Enter" />
              </div>
              <button
                type="button"
                onClick={handleFetchPubmed}
                disabled={isFetchingPubmed || !product.name}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {isFetchingPubmed ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                Fetch Real Research from PubMed
              </button>
            </Field>
          </div>
        )}

        {activeSection === 6 && (
          <div className="space-y-8">
            <div className="flex items-center justify-between border-b border-border pb-3 mb-5">
              <div>
                <h2 className="font-semibold text-base">Multilingual Translations</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Add content in regional languages</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={handleCopyEnglishToAll}
                  className="flex items-center gap-2 px-4 py-2 bg-secondary text-foreground text-sm font-medium rounded-md hover:bg-border transition-colors">
                  <Sparkles className="h-4 w-4" />
                  Copy English
                </button>
                <button type="button" onClick={handleAutoTranslate} disabled={isTranslating}
                  className="flex items-center gap-2 px-4 py-2 bg-brand-olive text-white text-sm font-medium rounded-md hover:opacity-90 transition-opacity disabled:opacity-50">
                  {isTranslating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Languages className="h-4 w-4" />}
                  Auto-Translate All
                </button>
              </div>
            </div>

            {["te", "hi", "ta", "ml"].map(lang => {
              const langName = lang === "te" ? "Telugu" : lang === "hi" ? "Hindi" : lang === "ta" ? "Tamil" : "Malayalam";
              return (
                <div key={lang} className="p-4 border border-border rounded-md bg-secondary/10">
                  <h3 className="font-bold text-sm mb-4 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-brand-olive text-white flex items-center justify-center text-[10px] uppercase font-bold">{lang}</span>
                    {langName} Content
                  </h3>
                  <div className="space-y-4">
                    <Field label={`${langName} Description`}>
                      <textarea rows={3} value={translations[lang].description} onChange={e => updateTrans(lang, "description", e.target.value)} className={textareaClass} />
                    </Field>
                    <Field label={`${langName} Benefits`}>
                      <TagsInput values={translations[lang].benefits} onChange={v => updateTrans(lang, "benefits", v)} />
                    </Field>
                    <Field label={`${langName} Health Benefit Groups`}>
                      <PairsInput values={translations[lang].healthBenefitGroups} onChange={v => updateTrans(lang, "healthBenefitGroups", v)} keyLabel="Group (Local)" valueLabel="Detail (Local)" />
                    </Field>
                    <Field label={`${langName} Usage & Indications`}>
                      <TagsInput values={translations[lang].uses} onChange={v => updateTrans(lang, "uses", v)} />
                    </Field>
                    <Field label={`${langName} Indications`}>
                      <TagsInput values={translations[lang].indications} onChange={v => updateTrans(lang, "indications", v)} />
                    </Field>
                    <Field label={`${langName} Precautions`}>
                      <TagsInput values={translations[lang].precautions} onChange={v => updateTrans(lang, "precautions", v)} />
                    </Field>
                    <Field label={`${langName} Contraindications`}>
                      <TagsInput values={translations[lang].contraindications} onChange={v => updateTrans(lang, "contraindications", v)} />
                    </Field>
                    <Field label={`${langName} Storage Instructions`}>
                      <TagsInput values={translations[lang].storageInstructions} onChange={v => updateTrans(lang, "storageInstructions", v)} />
                    </Field>

                    <div className="pt-4 border-t border-border mt-4">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">Botanical & Properties</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <Field label={`${langName} English Name`}>
                          <input value={translations[lang].englishName || ""} onChange={e => updateTrans(lang, "englishName", e.target.value)} className={inputClass} />
                        </Field>
                        <Field label={`${langName} Family`}>
                          <input value={translations[lang].family || ""} onChange={e => updateTrans(lang, "family", e.target.value)} className={inputClass} />
                        </Field>
                        <Field label={`${langName} Botanical Name`}>
                          <input value={translations[lang].botanicalName || ""} onChange={e => updateTrans(lang, "botanicalName", e.target.value)} className={inputClass} />
                        </Field>
                        <Field label={`${langName} Sanskrit Name`}>
                          <input value={translations[lang].sanskritName || ""} onChange={e => updateTrans(lang, "sanskritName", e.target.value)} className={inputClass} />
                        </Field>
                      </div>
                      <div className="mt-4">
                        <Field label={`${langName} Geographic Origin`}>
                          <input value={translations[lang].geographicOrigin || ""} onChange={e => updateTrans(lang, "geographicOrigin", e.target.value)} className={inputClass} />
                        </Field>
                      </div>
                      <div className="mt-4">
                        <Field label={`${langName} Other Names`}>
                          <TagsInput values={translations[lang].otherNames} onChange={v => updateTrans(lang, "otherNames", v)} />
                        </Field>
                      </div>
                      <div className="space-y-4 mt-4">
                        <Field label={`${langName} Taste`}>
                          <TagsInput values={translations[lang].taste} onChange={v => updateTrans(lang, "taste", v)} />
                        </Field>
                        <Field label={`${langName} Guna`}>
                          <TagsInput values={translations[lang].guna} onChange={v => updateTrans(lang, "guna", v)} />
                        </Field>
                        <div className="grid grid-cols-2 gap-4">
                          <Field label={`${langName} Energy`}>
                            <input value={translations[lang].energy || ""} onChange={e => updateTrans(lang, "energy", e.target.value)} className={inputClass} />
                          </Field>
                          <Field label={`${langName} Vipaka`}>
                            <input value={translations[lang].vipaka || ""} onChange={e => updateTrans(lang, "vipaka", e.target.value)} className={inputClass} />
                          </Field>
                        </div>
                        <Field label={`${langName} Dosha`}>
                          <TagsInput values={translations[lang].dosha} onChange={v => updateTrans(lang, "dosha", v)} />
                        </Field>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-border mt-4">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">Usage & Science</h4>
                      <Field label={`${langName} Dosage Summary`}>
                        <textarea rows={2} value={translations[lang].dosage || ""} onChange={e => updateTrans(lang, "dosage", e.target.value)} className={textareaClass} />
                      </Field>
                      <Field label={`${langName} Dosage Forms (Translated)`}>
                        <PairsInput values={translations[lang].dosageForms} onChange={v => updateTrans(lang, "dosageForms", v)} keyLabel="Form" valueLabel="Amount" />
                      </Field>
                      <Field label={`${langName} Active Compounds`}>
                        <TagsInput values={translations[lang].activeCompounds} onChange={v => updateTrans(lang, "activeCompounds", v)} />
                      </Field>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-border">
          <button type="button" onClick={() => setActiveSection(Math.max(0, activeSection - 1))} disabled={activeSection === 0}
            className="px-4 py-2 text-sm border border-border rounded-md hover:bg-secondary transition-colors disabled:opacity-30">
            ← Previous
          </button>
          {activeSection < sections.length - 1 ? (
            <button type="button" onClick={() => setActiveSection(activeSection + 1)} className="px-4 py-2 text-sm bg-secondary border border-border rounded-md hover:bg-border transition-colors">
              Next →
            </button>
          ) : (
            <button type="submit" disabled={saving} className="px-6 py-2 bg-foreground text-background text-sm font-medium rounded-md hover:opacity-90 transition-opacity disabled:opacity-50">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : (isEdit ? "Update Product" : "Add Product")}
            </button>
          )}
        </div>

        {activeSection < sections.length - 1 && (
          <div className="mt-6 flex flex-col gap-2">
            <button type="submit" disabled={saving}
              className="w-full py-2.5 bg-brand-olive text-white text-sm font-medium rounded-md hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? "Saving…" : "Quick Save (Ctrl+S)"}
            </button>
            <p className="text-[10px] text-center text-muted-foreground italic">Tip: You can press Ctrl+S at any time to save progress</p>
          </div>
        )}
      </form>
    </div>
  );
};

export default ProductForm;
