import { motion } from "framer-motion";
import { Briefcase, Trash2, Pencil, Plus, ImageIcon, Loader2, AlertCircle, X, Tag, Upload } from "lucide-react";
import MerchantLayout from "@/components/MerchantLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { apiListMyServices, apiCreateService, apiUpdateService, apiDeleteService } from "@/lib/api";
import { API_URL } from "@/lib/config";
import { toast } from "sonner";

const imgSrc = (image: string) => !image ? "" : image.startsWith("http") ? image : `${API_URL}${image}`;

const EMPTY_FORM = {
  name: "", description: "", price: "", category: "General", highlights: "", active: "true",
  allowGuests: false, maxGuests: "100"
};

const MerchantServices = () => {
  const { token } = useAuth() as any;
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);
  const [addOns, setAddOns] = useState<{ name: string; price: string; maxQuantity: string; minQuantity: string; guestLabel: string; showGuestCount: boolean }[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    try {
      const res = await apiListMyServices(token);
      // Services are already filtered by backend to show only merchant's own services
      setServices(res.services || []);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setImageFile(null);
    setImagePreview("");
    setGalleryFiles([]);
    setGalleryPreviews([]);
    setAddOns([]);    setShowForm(true);
  };

  const openEdit = (svc: any) => {
    setEditing(svc);
    setForm({
      name: svc.name,
      description: svc.description || "",
      price: String(svc.price),
      category: svc.category || "General",
      highlights: (svc.highlights || []).join(", "),
      active: svc.active !== false ? "true" : "false",
      allowGuests: svc.allowGuests || false,
      maxGuests: String(svc.maxGuests || 100),
    });
    setImageFile(null);
    setImagePreview(imgSrc(svc.image));
    setGalleryFiles([]);
    setGalleryPreviews([]);
    setAddOns((svc.addOns || []).map((a: any) => ({ name: a.name, price: String(a.price), maxQuantity: String(a.maxQuantity || 1), minQuantity: String(a.minQuantity || 1), guestLabel: a.guestLabel || "guests", showGuestCount: a.showGuestCount || false })));
    setShowForm(true);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      const newPreviews = newFiles.map(file => URL.createObjectURL(file));
      setGalleryFiles(prev => [...prev, ...newFiles].slice(0, 4));
      setGalleryPreviews(prev => [...prev, ...newPreviews].slice(0, 4));
    }
  };

  const removeGalleryImage = (index: number) => {
    setGalleryFiles(prev => prev.filter((_, i) => i !== index));
    setGalleryPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!form.name || !form.price) {
      toast.error("Name and price are required");
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("name", form.name);
      fd.append("description", form.description);
      fd.append("price", form.price);
      fd.append("category", form.category);
      fd.append("active", form.active);
      const highlightsArr = form.highlights
        .split(",")
        .map((h) => h.trim())
        .filter(Boolean);
      fd.append("highlights", JSON.stringify(highlightsArr));
      // Add-ons
      const validAddOns = addOns.filter(a => a.name.trim() && a.price);
      fd.append("addOns", JSON.stringify(validAddOns.map(a => ({ name: a.name.trim(), price: Number(a.price), maxQuantity: Number(a.maxQuantity) || 1, minQuantity: Number(a.minQuantity) || 1, guestLabel: a.guestLabel || "guests", showGuestCount: a.showGuestCount || false }))));
      fd.append("allowGuests", String((form as any).allowGuests || false));
      fd.append("maxGuests", String((form as any).maxGuests || 100));
      if (imageFile) fd.append("image", imageFile);
      // Add gallery images
      galleryFiles.forEach((file) => {
        fd.append("gallery", file);
      });

      if (editing) {
        await apiUpdateService(editing._id, fd, token);
        toast.success("Service updated!");
      } else {
        await apiCreateService(fd, token);
        toast.success("Service created!");
      }
      setShowForm(false);
      setEditing(null);
      await load();
    } catch (e: any) {
      toast.error(e?.message || "Failed to save service");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this service? This cannot be undone.")) return;
    setDeleting(id);
    try {
      await apiDeleteService(id, token);
      toast.success("Service deleted");
      await load();
    } catch (e: any) {
      toast.error(e?.message || "Failed to delete service");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <MerchantLayout>
      <section className="p-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold">
              My <span className="text-gradient">Services</span>
            </h1>
            <p className="text-muted-foreground text-sm mt-1">Manage your own services - create, edit, and delete only what you own</p>
          </div>
          <Button onClick={openCreate} className="bg-gradient-primary text-primary-foreground hover:opacity-90">
            <Plus className="mr-2 h-4 w-4" /> New Service
          </Button>
        </motion.div>

        {/* Create / Edit Modal */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-xl overflow-y-auto max-h-[90vh]"
            >
              <button onClick={() => setShowForm(false)} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
              <h2 className="font-display text-xl font-bold mb-4">{editing ? "Edit Service" : "Create Service"}</h2>

              <div className="grid gap-3 md:grid-cols-2">
                <Input placeholder="Service Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="md:col-span-2" />
                <Input placeholder="Price (INR) *" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
                <Input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />

                {/* Description textarea */}
                <div className="md:col-span-2">
                  <textarea
                    placeholder="Description"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    rows={3}
                    className="w-full rounded-md border border-border bg-secondary px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                  />
                </div>

                <Input
                  placeholder="Highlights (comma-separated, e.g. Fast delivery, 24/7 support)"
                  value={form.highlights}
                  onChange={(e) => setForm({ ...form, highlights: e.target.value })}
                  className="md:col-span-2"
                />

                {/* Add-ons */}
                <div className="md:col-span-2">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-medium text-muted-foreground">Add-ons (optional)</label>
                    <button
                      type="button"
                      onClick={() => setAddOns(prev => [...prev, { name: "", price: "", maxQuantity: "10", minQuantity: "1", guestLabel: "guests", showGuestCount: false }])}
                      className="flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      <Plus className="h-3 w-3" /> Add option
                    </button>
                  </div>
                  {addOns.length === 0 && (
                    <p className="text-xs text-muted-foreground italic">No add-ons yet. Click "Add option" to add photography, decoration, catering, etc.</p>
                  )}
                  <div className="space-y-3">
                    {addOns.map((addon, idx) => (
                      <div key={idx} className="rounded-xl border border-border bg-secondary/20 p-3 space-y-2">
                        {/* Row 1: Name + Price + Delete */}
                        <div className="flex gap-2 items-center">
                          <Input
                            placeholder="Add-on name (e.g. Catering)"
                            value={addon.name}
                            onChange={(e) => setAddOns(prev => prev.map((a, i) => i === idx ? { ...a, name: e.target.value } : a))}
                            className="flex-1"
                          />
                          <Input
                            placeholder="Price (₹)"
                            type="number"
                            min="0"
                            value={addon.price}
                            onChange={(e) => setAddOns(prev => prev.map((a, i) => i === idx ? { ...a, price: e.target.value } : a))}
                            className="w-24"
                          />
                          <button
                            type="button"
                            onClick={() => setAddOns(prev => prev.filter((_, i) => i !== idx))}
                            className="text-muted-foreground hover:text-red-400 transition-colors shrink-0"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Row 2: Guest Count toggle */}
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={addon.showGuestCount}
                            onChange={(e) => setAddOns(prev => prev.map((a, i) => i === idx ? { ...a, showGuestCount: e.target.checked } : a))}
                            className="w-4 h-4 accent-primary"
                          />
                          <span className="text-xs font-medium text-muted-foreground">Enable Guest Count for this add-on</span>
                        </label>

                        {/* Guest customization — only when enabled */}
                        {addon.showGuestCount && (
                          <div className="pt-1">
                            <label className="text-[10px] text-muted-foreground mb-1 block">Guest Label (e.g. guests, plates, persons)</label>
                            <Input
                              placeholder="guests, plates…"
                              value={addon.guestLabel}
                              onChange={(e) => setAddOns(prev => prev.map((a, i) => i === idx ? { ...a, guestLabel: e.target.value } : a))}
                              className="h-8 text-xs"
                            />
                          </div>
                        )}
                      </div>
                    ))}
                    {addOns.length > 0 && (
                      <p className="text-xs text-muted-foreground">Enable Guest Count to let customers specify quantity (e.g. number of plates, persons)</p>
                    )}
                  </div>
                </div>

                {/* Status / Active */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">Status</label>
                  <select
                    value={form.active}
                    onChange={(e) => setForm({ ...form, active: e.target.value })}
                    className="h-10 w-full rounded-md border border-border bg-secondary px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>

                {/* Image upload */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">Service Image (optional)</label>
                  <div
                    className="relative flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-secondary/40 p-4 cursor-pointer hover:bg-secondary/70 transition-colors"
                    onClick={() => fileRef.current?.click()}
                  >
                    {imagePreview ? (
                      <img src={imagePreview} alt="preview" className="h-36 w-full object-cover rounded-md" />
                    ) : (
                      <div className="flex flex-col items-center gap-1 text-muted-foreground py-6">
                        <ImageIcon className="h-10 w-10 opacity-40" />
                        <span className="text-sm font-medium">Click to upload image</span>
                        <span className="text-xs opacity-60">PNG, JPG, WEBP up to 5MB</span>
                      </div>
                    )}
                    <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                  </div>
                </div>

                {/* Gallery upload */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-muted-foreground mb-1">Gallery Images (optional)</label>
                  <div className="flex flex-wrap gap-2">
                    {galleryPreviews.map((preview, index) => (
                      <div key={index} className="relative w-24 h-24 rounded-lg overflow-hidden">
                        <img src={preview} alt={`gallery-${index}`} className="w-full h-full object-cover" />
                        <button
                          onClick={() => removeGalleryImage(index)}
                          className="absolute top-1 right-1 bg-white rounded-full p-1 text-red-500 hover:text-red-700"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    <div
                      className="relative flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-secondary/40 p-4 cursor-pointer hover:bg-secondary/70 transition-colors"
                      onClick={() => galleryRef.current?.click()}
                    >
                      <Upload className="h-10 w-10 opacity-40" />
                      <span className="text-sm font-medium">Click to upload images</span>
                      <span className="text-xs opacity-60">PNG, JPG, WEBP up to 5MB</span>
                      <input ref={galleryRef} type="file" accept="image/*" className="hidden" multiple onChange={handleGalleryUpload} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-5">
                <Button onClick={handleSubmit} disabled={saving} className="flex-1 bg-gradient-primary text-primary-foreground hover:opacity-90">
                  {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…</> : (editing ? "Update Service" : "Create Service")}
                </Button>
                <Button variant="outline" onClick={() => setShowForm(false)} disabled={saving}>Cancel</Button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Services List */}
        <div className="mt-8">
          {loading ? (
            <div className="flex items-center justify-center py-20 text-muted-foreground gap-2">
              <Loader2 className="h-5 w-5 animate-spin" /> Loading services…
            </div>
          ) : services.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-12 text-center text-muted-foreground">
              <AlertCircle className="mx-auto mb-3 h-10 w-10 opacity-30" />
              <p className="font-medium">No services yet</p>
              <p className="text-xs mt-1">Click "New Service" to create your first service. Only your services are shown here.</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {services.map((svc) => (
                <motion.div
                  key={svc._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-border bg-card overflow-hidden flex flex-col"
                >
                  {/* Image */}
                  <div className="relative h-40 bg-secondary">
                    {svc.image ? (
                      <img src={imgSrc(svc.image)} alt={svc.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-muted-foreground">
                        <Briefcase className="h-10 w-10 opacity-30" />
                      </div>
                    )}
                    <span className={`absolute top-2 right-2 rounded-full px-2 py-0.5 text-xs font-semibold ${svc.active !== false
                        ? "bg-green-500/20 text-green-400"
                        : "bg-red-500/20 text-red-400"
                      }`}>
                      {svc.active !== false ? "Active" : "Inactive"}
                    </span>
                  </div>

                  {/* Info */}
                  <div className="p-4 flex flex-col gap-1 flex-1">
                    <p className="font-display font-semibold text-sm">{svc.name}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Tag className="h-3 w-3" /> {svc.category} · <span className="text-foreground font-medium">₹{svc.price}</span>
                    </p>
                    {svc.description && (
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{svc.description}</p>
                    )}
                    {svc.highlights?.length > 0 && (
                      <ul className="mt-2 space-y-0.5">
                        {svc.highlights.slice(0, 3).map((h: string, i: number) => (
                          <li key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span className="h-1 w-1 rounded-full bg-primary inline-block shrink-0" />
                            {h}
                          </li>
                        ))}
                      </ul>
                    )}
                    {svc.addOns?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {svc.addOns.map((a: any, i: number) => (
                          <span key={i} className="rounded-full bg-primary/10 border border-primary/20 px-2 py-0.5 text-xs text-primary font-medium">
                            +{a.name} ₹{a.price}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Actions — matches Events page buttons */}
                  <div className="flex gap-2 px-4 pb-4">
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => openEdit(svc)}>
                      <Pencil className="mr-1 h-3 w-3" /> Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                      disabled={deleting === svc._id}
                      onClick={() => handleDelete(svc._id)}
                    >
                      {deleting === svc._id
                        ? <Loader2 className="h-4 w-4 animate-spin" />
                        : <Trash2 className="h-4 w-4" />}
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>
    </MerchantLayout>
  );
};

export default MerchantServices;


