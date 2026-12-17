import { 
  BarChart2, 
  Image as ImageIcon, 
  Download, 
  Edit3, 
  ChevronRight, 
  Sparkles, 
  Check, 
  Copy, 
  Loader2, 
  AlertCircle,
  X,
  ShieldCheck,
  Zap,
  CheckCircle2,
  Key,
  AlertTriangle,
  RefreshCw,
  Layers,
  Archive
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useEffect, useMemo } from 'react';
import { cn } from '../lib/utils';
import { ImageData } from '../types';
import { calculateSeoScore, sanitizeMicrostockMetadata } from '../lib/metadataUtils';

const SHUTTERSTOCK_CATEGORIES = [
  "Abstract", "Animals/Wildlife", "Arts", "Backgrounds/Textures", "Beauty/Fashion", 
  "Buildings/Landmarks", "Business/Finance", "Celebrities", "Education", "Food and drink", 
  "Healthcare/Medical", "Holidays", "Industrial", "Interiors", "Miscellaneous", 
  "Nature", "Objects", "Parks/Outdoor", "People", "Religion", "Science", 
  "Signs/Symbols", "Sports/Recreation", "Technology", "Transportation", "Vintage"
];

const ADOBE_CATEGORIES = [
  "Animals", "Buildings And Architecture", "Business", "Drinks", "The Environment", 
  "States of Mind", "Food", "Graphic Resources", "Hobbies and Leisure", "Industry", 
  "Landscapes", "Lifestyle", "People", "Plants and Flowers", "Culture and Religion", 
  "Science", "Social Issues", "Sports", "Technology", "Transport", "Travel"
];

interface MetadataPanelProps {
  selectedImage: ImageData | undefined;
  setSelectedId: (id: string | null) => void;
  viewMode: 'standard' | 'pngtree';
  setViewMode: (mode: 'standard' | 'pngtree') => void;
  isEditing: boolean;
  setIsEditing: (editing: boolean) => void;
  startEditing: () => void;
  editData: { 
    title: string; 
    description: string; 
    keywords: string;
    category1?: string;
    category2?: string;
    adobeCategory?: string;
    ptMainKeywords?: string;
    ptSecondaryKeywords?: string;
    ptMainCopy?: string;
    editorialRecommendation?: 'editorial' | 'commercial';
    editorialReasoning?: string;
    isAiSuspected?: boolean;
    aiDetectionReasoning?: string;
  } | null;
  setEditData: (data: any) => void;
  copyToClipboard: (text: string, field: string) => void;
  copiedField: string | null;
  saveEdit: () => void;
  generateMetadata: () => void;
  isGenerating: boolean;
  selectedModel: string;
  regenerateSingleMetadata: (id: string) => void;
  activeDownloadMenu: { type: 'magnific' | 'adobe' | 'shutterstock' | 'dreamstime'; targetImages?: ImageData[] } | null;
  setActiveDownloadMenu: (menu: { type: 'magnific' | 'adobe' | 'shutterstock' | 'dreamstime'; targetImages?: ImageData[] } | null) => void;
  exportExtension: string;
  setExportExtension: (ext: any) => void;
  isGenerativeAI: boolean;
  setIsGenerativeAI: (val: boolean) => void;
  aiModel: string;
  setAiModel: (val: string) => void;
  downloadCSV: (images?: ImageData[]) => void;
  downloadAdobeStockCSV: (images?: ImageData[]) => void;
  downloadShutterstockCSV: (images?: ImageData[]) => void;
  downloadAllCsvZip?: (images?: ImageData[]) => void;
  downloadWithMetadata: (images?: ImageData[]) => void;
  images: ImageData[];
  addToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  onOptimizeMetadata?: (id: string) => void;
  activeModelDisplay?: string;
  activeKeyDisplay?: string;
  currentStatusDetail?: string;
  lastRotationWarning?: { message: string; type: string } | null;
}

export function MetadataPanel({
  selectedImage,
  setSelectedId,
  viewMode,
  setViewMode,
  isEditing,
  setIsEditing,
  startEditing,
  editData,
  setEditData,
  copyToClipboard,
  copiedField,
  saveEdit,
  generateMetadata,
  isGenerating,
  selectedModel,
  regenerateSingleMetadata,
  activeDownloadMenu,
  setActiveDownloadMenu,
  exportExtension,
  setExportExtension,
  isGenerativeAI,
  setIsGenerativeAI,
  aiModel,
  setAiModel,
  downloadCSV,
  downloadAdobeStockCSV,
  downloadShutterstockCSV,
  downloadAllCsvZip,
  downloadWithMetadata,
  images,
  addToast,
  onOptimizeMetadata,
  activeModelDisplay,
  activeKeyDisplay,
  currentStatusDetail,
  lastRotationWarning,
}: MetadataPanelProps) {
  const completedImages = images.filter(img => img.status === 'completed' && img.metadata);

  const seoAnalysis = useMemo(() => {
    if (!selectedImage || !selectedImage.metadata) return null;
    return calculateSeoScore(selectedImage.metadata, selectedImage.file.type === 'image/png');
  }, [selectedImage?.metadata, selectedImage?.file?.type]);

  const platformLimits = useMemo(() => {
    if (!selectedImage?.metadata) return null;

    const currentTitle = isEditing ? (editData?.title ?? '') : (selectedImage.metadata.title ?? '');
    const currentDesc = isEditing ? (editData?.description ?? '') : (selectedImage.metadata.description ?? '');
    const currentKeywords = isEditing
      ? (editData?.keywords ?? '').split(',').map(k => k.trim()).filter(Boolean)
      : (selectedImage.metadata.keywords ?? []);

    const titleLen = currentTitle.length;
    const descLen = currentDesc.length;
    const kwCount = currentKeywords.length;

    const seen = new Set<string>();
    let duplicateCount = 0;
    for (const kw of currentKeywords) {
      const norm = kw.toLowerCase();
      if (seen.has(norm)) duplicateCount++;
      else seen.add(norm);
    }

    const titleWarnings: { platform: string; message: string; severity: 'warning' | 'error' }[] = [];
    if (titleLen > 200) {
      titleWarnings.push({
        platform: 'Adobe Stock / Shutterstock / Dreamstime',
        message: `Melebihi batas 200 karakter (${titleLen}/200). Judul terlalu panjang.`,
        severity: 'error'
      });
    }
    if (titleLen > 100) {
      titleWarnings.push({
        platform: 'Magnific',
        message: `Melebihi batas 100 karakter (${titleLen}/100). Akan terpotong otomatis saat ekspor.`,
        severity: 'warning'
      });
    }

    const descWarnings: { platform: string; message: string; severity: 'warning' | 'error' }[] = [];
    if (descLen > 200) {
      descWarnings.push({
        platform: 'Shutterstock / Dreamstime',
        message: `Melebihi batas 200 karakter (${descLen}/200).`,
        severity: 'warning'
      });
    }

    const keywordWarnings: { platform: string; message: string; severity: 'warning' | 'error' }[] = [];
    if (kwCount > 50) {
      keywordWarnings.push({
        platform: 'Adobe Stock / Shutterstock / Magnific',
        message: `Melebihi batas maksimal 50 kata kunci (${kwCount}/50).`,
        severity: 'error'
      });
    } else if (isGenerativeAI && kwCount > 49) {
      keywordWarnings.push({
        platform: 'Magnific AI',
        message: `Mode AI Generated Magnific maksimal 49 kata kunci (${kwCount}/49). Akan terpotong saat ekspor.`,
        severity: 'warning'
      });
    }
    if (kwCount > 0 && kwCount < 5) {
      keywordWarnings.push({
        platform: 'SEO Microstock',
        message: `Kata kunci terlalu sedikit (${kwCount}). Minimal 5–7 kata kunci disarankan.`,
        severity: 'warning'
      });
    }
    if (duplicateCount > 0) {
      keywordWarnings.push({
        platform: 'Duplikat',
        message: `Terdeteksi ${duplicateCount} kata kunci duplikat.`,
        severity: 'warning'
      });
    }

    return {
      titleLen,
      descLen,
      kwCount,
      duplicateCount,
      titleWarnings,
      descWarnings,
      keywordWarnings
    };
  }, [selectedImage?.metadata, isEditing, editData?.title, editData?.description, editData?.keywords, isGenerativeAI]);

  // Intelligent Format Recommendation
  const formatRecommendation = (() => {
    if (!selectedImage) return '.png';
    const type = selectedImage.file.type;
    
    if (viewMode === 'pngtree') return '.png';
    if (type === 'image/png') return '.png';
    if (type === 'image/jpeg' || type === 'image/jpg') return '.jpg';
    return '.eps';
  })();

  useEffect(() => {
    setExportExtension(formatRecommendation);
  }, [formatRecommendation, setExportExtension, selectedImage?.id]);

  if (!selectedImage) {
    return (
      <div className="flex flex-col gap-6 h-full">
        {/* Empty State / Hint */}
        <div className="flex-1 bg-white/40 backdrop-blur-md rounded-3xl border border-dashed border-slate-200 p-8 flex flex-col items-center justify-center text-center text-slate-400">
          <ImageIcon className="w-10 h-10 mb-3 opacity-30" />
          <h3 className="text-sm font-bold text-slate-800">Detail Metadata</h3>
          <p className="text-xs font-medium mt-1">Pilih salah satu gambar di samping untuk melihat atau mengedit detail metadatanya secara spesifik.</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white rounded-3xl border border-slate-200 shadow-xl flex flex-col h-full min-h-[500px] relative transition-all"
    >
      {/* Detail Header */}
      <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between rounded-t-3xl">
        <div className="flex items-center gap-3">
          <div className={cn(
            "w-16 h-16 rounded-xl overflow-hidden shadow-sm border border-white relative shrink-0",
            (viewMode === 'pngtree' || selectedImage.file.type === 'image/png') && "bg-transparency-pattern"
          )}>
            <img src={selectedImage.preview} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-xs font-bold text-slate-800 truncate">{selectedImage.file.name}</h3>
            <p className="text-[10px] text-slate-400 font-medium">{(selectedImage.file.size / 1024).toFixed(1)} KB</p>
          </div>
        </div>
        
        <div className="flex bg-white p-1 rounded-xl border border-slate-200 ml-2">
          <button 
            onClick={() => setViewMode('standard')}
            className={cn(
              "px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1.5",
              viewMode === 'standard' ? "bg-indigo-600 text-white shadow-md" : "text-slate-400 hover:text-slate-600"
            )}
            id="btn-view-standard"
          >
            <BarChart2 className="w-3 h-3" /> Standard
          </button>
          <button 
            onClick={() => setViewMode('pngtree')}
            className={cn(
              "px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1.5",
              viewMode === 'pngtree' ? "bg-indigo-600 text-white shadow-md" : "text-slate-400 hover:text-slate-600"
            )}
            id="btn-view-pngtree"
          >
            <ImageIcon className="w-3 h-3" /> PNGTree
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="p-4 sm:p-6 space-y-6">
        {selectedImage.status === 'completed' && selectedImage.metadata ? (
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Metadata Actions</h4>
                {!isEditing && (
                  <button 
                    onClick={startEditing}
                    className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50 px-2.5 py-1.5 rounded-lg transition-colors"
                    id="btn-edit-metadata"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                )}
              </div>
              
              <div className="space-y-3 relative">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'magnific', label: 'Magnific', icon: <Download className="w-3.5 h-3.5 text-blue-500" /> },
                    { id: 'adobe', label: 'Adobe Stock', icon: <Download className="w-3.5 h-3.5 text-red-500" /> },
                    { id: 'shutterstock', label: 'Shutterstock', icon: <Download className="w-3.5 h-3.5 text-amber-500" /> },
                    { id: 'dreamstime', label: 'Dreamstime', icon: <Sparkles className="w-3.5 h-3.5 text-emerald-500" /> }
                  ].map((p) => {
                    const isActive = activeDownloadMenu?.type === p.id;
                    return (
                      <div key={p.id} className="relative">
                        <button
                          onClick={() => {
                            if (p.id === 'dreamstime') {
                              downloadWithMetadata([selectedImage]);
                            } else {
                              if (p.id !== 'magnific' && exportExtension === '.psd') {
                                setExportExtension(formatRecommendation);
                              }
                              if (isActive) setActiveDownloadMenu(null);
                              else setActiveDownloadMenu({ type: p.id as any, targetImages: [selectedImage] });
                            }
                          }}
                          className={cn(
                            "px-3 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-[11px] font-bold shadow-xs hover:border-indigo-300 hover:bg-slate-50 flex items-center gap-2 transition-all active:scale-95",
                            isActive && "border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-50"
                          )}
                        >
                          {p.icon}
                          {p.label}
                        </button>

                        <AnimatePresence>
                          {isActive && (
                            <motion.div 
                              initial={{ opacity: 0, scale: 0.95, y: -10 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95, y: -10 }}
                              className="absolute top-[calc(100%+8px)] left-0 w-56 p-3.5 bg-white border border-slate-200 rounded-2xl shadow-2xl shadow-indigo-200/40 space-y-3.5 z-[100]"
                            >
                              <div className="flex items-center justify-between px-1">
                                <div className="flex items-center gap-2">
                                  <div className="w-1 h-3.5 bg-indigo-600 rounded-full" />
                                  <span className="text-[9px] font-black text-slate-800 uppercase tracking-widest">{p.label}</span>
                                </div>
                                <button onClick={(e) => { e.stopPropagation(); setActiveDownloadMenu(null); }} className="p-1 hover:bg-slate-100 rounded-full text-slate-400 transition-colors">
                                  <X className="w-3 h-3" />
                                </button>
                              </div>

                              <div className="space-y-3">
                                {p.id === 'magnific' && (
                                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-1.5">
                                        <Sparkles className="w-3 h-3 text-indigo-500" />
                                        <span className="text-[9px] font-black text-slate-600 uppercase tracking-tight">AI Generated</span>
                                      </div>
                                      <button 
                                        onClick={(e) => { e.stopPropagation(); setIsGenerativeAI(!isGenerativeAI); }}
                                        className={cn(
                                          "w-6 h-3 rounded-full relative transition-colors duration-200 shadow-inner",
                                          isGenerativeAI ? "bg-indigo-600" : "bg-slate-300"
                                        )}
                                      >
                                        <div className={cn(
                                          "absolute top-0.5 left-0.5 w-2 h-2 bg-white rounded-full transition-transform duration-200 shadow-sm",
                                          isGenerativeAI ? "translate-x-3" : "translate-x-0"
                                        )} />
                                      </button>
                                    </div>
                                    
                                    {isGenerativeAI && (
                                      <input 
                                        type="text"
                                        value={aiModel}
                                        onClick={(e) => e.stopPropagation()}
                                        onChange={(e) => setAiModel(e.target.value)}
                                        className="w-full px-2.5 py-1 bg-white border border-slate-100 rounded-lg text-[9px] focus:ring-1 focus:ring-indigo-500/20 focus:outline-none placeholder:text-slate-300 shadow-sm"
                                      />
                                    )}
                                  </div>
                                )}

                                {activeDownloadMenu?.type !== 'dreamstime' && (
                                  <div className="space-y-1.5">
                                    <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tight px-1">Format:</span>
                                    <div className={cn("grid gap-1", activeDownloadMenu?.type === 'magnific' ? "grid-cols-5" : "grid-cols-4 gap-1.5")}>
                                      {(activeDownloadMenu?.type === 'magnific'
                                        ? (['.eps', '.jpg', '.png', '.svg', '.psd'] as const)
                                        : (['.eps', '.jpg', '.png', '.svg'] as const)
                                      ).map((ext) => {
                                        const isRecommended = formatRecommendation === ext;
                                        return (
                                          <button
                                            key={ext}
                                            onClick={(e) => { e.stopPropagation(); setExportExtension(ext); }}
                                            className={cn(
                                              "relative py-1.5 rounded-lg text-[9px] font-black transition-all border flex items-center justify-center",
                                              exportExtension === ext
                                                ? "bg-indigo-600 border-indigo-600 text-white shadow-sm"
                                                : cn(
                                                    "bg-white border-slate-200 text-slate-500 hover:bg-slate-50",
                                                    isRecommended && "border-indigo-200 bg-indigo-50"
                                                  )
                                            )}
                                          >
                                            {ext}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}

                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (p.id === 'adobe') downloadAdobeStockCSV([selectedImage]);
                                    else if (p.id === 'shutterstock') downloadShutterstockCSV([selectedImage]);
                                    else if (p.id === 'magnific') downloadCSV([selectedImage]);
                                    else if (p.id === 'dreamstime') downloadWithMetadata([selectedImage]);
                                    setActiveDownloadMenu(null);
                                  }}
                                  className="w-full py-2.5 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-md shadow-indigo-100 hover:bg-indigo-500 hover:scale-[1.02] hover:-translate-y-0.5 active:scale-95 transition-all duration-200"
                                >
                                  {p.id === 'dreamstime' ? <Sparkles className="w-3 h-3" /> : <Download className="w-3 h-3" />}
                                  {p.id === 'dreamstime' ? "Download Image" : "Download"}
                                </button>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                  {downloadAllCsvZip && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDownloadMenu(null);
                        downloadAllCsvZip([selectedImage]);
                      }}
                      className="px-3 py-2 bg-indigo-600 text-white rounded-xl text-[11px] font-bold shadow-xs hover:bg-indigo-500 flex items-center gap-1.5 transition-all active:scale-95"
                      title="Download 3 CSV sekaligus (Magnific, Adobe Stock, Shutterstock) dalam 1 ZIP"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      Semua CSV (.ZIP)
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Metadata Forms */}
            <div className="space-y-4 pt-4 border-t border-slate-100">
              {/* Model and Key Info */}
              <div className="p-3 bg-indigo-50/80 rounded-xl border border-indigo-100 mb-3 flex items-center justify-between">
                <p className="text-[10px] text-indigo-800">
                  Model: <strong>{selectedImage.metadata.usedModel}</strong> | Key: <strong>{selectedImage.metadata.usedApiKey}</strong>
                </p>
                {selectedImage.metadata.pngTree && (
                  <span className="text-[8px] font-black bg-indigo-600 text-white px-2 py-0.5 rounded-full uppercase tracking-tighter">AI Analysis Complete</span>
                )}
              </div>

              {/* SEO Quality Score Card */}
              {seoAnalysis && (
                <div className="p-3.5 bg-slate-900 text-white rounded-2xl shadow-md space-y-3 mb-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-300">SEO Quality Score</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={cn(
                        "text-xs font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider",
                        seoAnalysis.level === 'excellent' && "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30",
                        seoAnalysis.level === 'good' && "bg-blue-500/20 text-blue-400 border border-blue-500/30",
                        seoAnalysis.level === 'average' && "bg-amber-500/20 text-amber-400 border border-amber-500/30",
                        seoAnalysis.level === 'poor' && "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                      )}>
                        {seoAnalysis.score} / 100 • {seoAnalysis.level.toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                    {seoAnalysis.items.map((item, idx) => (
                      <div key={idx} className="flex items-start gap-1.5 text-[9px] bg-slate-800/80 p-2 rounded-xl border border-slate-700/50">
                        {item.passed ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="font-bold text-slate-200">{item.label}</div>
                          <div className="text-slate-400 leading-tight text-[8px] mt-0.5">{item.tip}</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {onOptimizeMetadata && (
                    <button
                      onClick={() => onOptimizeMetadata(selectedImage.id)}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-95"
                      id="btn-auto-optimize-seo"
                    >
                      <Zap className="w-3 h-3 text-amber-300 fill-amber-300" />
                      Auto-Format & Sanitasi SEO Metadata
                    </button>
                  )}
                </div>
              )}
              
              {viewMode === 'standard' ? (
                <>
                  {/* License Recommendation Card / Edit Fields */}
                  {isEditing ? (
                    <div className="space-y-3 mb-3">
                      {/* License Edit */}
                      <div className="p-4 bg-indigo-50/40 border border-indigo-100/80 rounded-2xl space-y-3">
                        <div className="flex items-center gap-1.5 mb-1">
                          <ShieldCheck className="w-4 h-4 text-indigo-600" />
                          <span className="text-[10px] uppercase font-black text-indigo-700 tracking-wider">Rekomendasi Lisensi AI</span>
                        </div>
                        <div className="grid grid-cols-1 gap-3">
                          <div>
                            <label className="text-[9px] font-bold uppercase text-slate-500 block mb-1">Jenis Lisensi</label>
                            <select
                              value={editData?.editorialRecommendation || 'commercial'}
                              onChange={(e) => setEditData((p: any) => p ? {...p, editorialRecommendation: e.target.value} : null)}
                              className="w-full p-2.5 bg-white border border-indigo-200 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 ring-indigo-500/10 focus:outline-none"
                            >
                              <option value="commercial">KOMERSIAL (Commercial)</option>
                              <option value="editorial">EDITORIAL (Editorial)</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[9px] font-bold uppercase text-slate-500 block mb-1">Alasan Penilaian Lisensi</label>
                            <textarea
                              rows={2}
                              value={editData?.editorialReasoning || ''}
                              onChange={(e) => setEditData((p: any) => p ? {...p, editorialReasoning: e.target.value} : null)}
                              placeholder="Alasan mengapa gambar dikategorikan komersial atau editorial..."
                              className="w-full p-2.5 bg-white border border-indigo-200 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 ring-indigo-500/10 focus:outline-none resize-none"
                            />
                          </div>
                        </div>
                      </div>

                      {/* AI Detection Edit */}
                      <div className="p-4 bg-purple-50/40 border border-purple-100/80 rounded-2xl space-y-3">
                        <div className="flex items-center gap-1.5 mb-1">
                          <Sparkles className="w-4 h-4 text-purple-600" />
                          <span className="text-[10px] uppercase font-black text-purple-700 tracking-wider">Pendeteksi AI (Status & Catatan)</span>
                        </div>
                        <div className="grid grid-cols-1 gap-3">
                          <div>
                            <label className="text-[9px] font-bold uppercase text-slate-500 block mb-1">Status Deteksi AI</label>
                            <select
                              value={editData?.isAiSuspected ? "yes" : "no"}
                              onChange={(e) => setEditData((p: any) => p ? {...p, isAiSuspected: e.target.value === "yes"} : null)}
                              className="w-full p-2.5 bg-white border border-purple-200 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 ring-purple-500/10 focus:outline-none"
                            >
                              <option value="yes">DICURIGAI AI (Tampilkan Badge "DICURIGAI AI")</option>
                              <option value="no">TIDAK TERDETEKSI AI / NATURAL</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[9px] font-bold uppercase text-slate-500 block mb-1">Alasan / Catatan Deteksi AI</label>
                            <textarea
                              rows={2}
                              value={editData?.aiDetectionReasoning || ''}
                              onChange={(e) => setEditData((p: any) => p ? {...p, aiDetectionReasoning: e.target.value} : null)}
                              placeholder="Alasan mengapa gambar dicurigai AI atau dinilai foto/karya natural..."
                              className="w-full p-2.5 bg-white border border-purple-200 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 ring-purple-500/10 focus:outline-none resize-none"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 mb-3">
                      {/* AI Detection Diagnostic Card */}
                      <div className={cn(
                        "p-4 rounded-2xl border space-y-2.5 transition-colors",
                        selectedImage.metadata.isAiSuspected
                          ? "bg-purple-50/70 border-purple-200/80 shadow-xs"
                          : "bg-slate-50/80 border-slate-200/60"
                      )}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <Sparkles className={cn(
                              "w-4 h-4",
                              selectedImage.metadata.isAiSuspected ? "text-purple-600" : "text-slate-400"
                            )} />
                            <span className="text-[10px] uppercase font-black text-slate-600 tracking-wider">Pendeteksi Gambar AI</span>
                          </div>
                          <span className={cn(
                            "text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider border flex items-center gap-1",
                            selectedImage.metadata.isAiSuspected 
                              ? "bg-purple-600 text-white border-purple-500 shadow-xs" 
                              : "bg-slate-100 text-slate-600 border-slate-200"
                          )}>
                            {selectedImage.metadata.isAiSuspected ? (
                              <>
                                <span className="w-1.5 h-1.5 rounded-full bg-purple-200 animate-pulse" />
                                DICURIGAI AI
                              </>
                            ) : (
                              <>
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                TIDAK TERDETEKSI AI (NATURAL)
                              </>
                            )}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="text-[9px] text-slate-400 font-bold uppercase tracking-tight flex items-center justify-between">
                            <span>Hasil Analisis & Indikasi:</span>
                            <span className="text-[7.5px] font-normal text-slate-400 italic">Hanya verifikasi, tidak masuk metadata</span>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed bg-white p-3 rounded-xl border border-slate-100/80 font-medium">
                            {selectedImage.metadata.aiDetectionReasoning || (
                              selectedImage.metadata.isAiSuspected
                                ? "Terindikasi ciri visual khas AI generatif seperti tekstur sintetik, pencahayaan difusi halus, atau detail artistik buatan."
                                : "Tidak ditemukan tanda-tanda visual AI. Gambar tampak seperti foto optik atau karya seni grafis autentik."
                            )}
                          </p>
                        </div>
                      </div>

                      {/* License Recommendation Card */}
                      <div className="p-4 bg-slate-50 border border-slate-200/60 rounded-2xl space-y-2.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <ShieldCheck className={cn(
                              "w-4 h-4",
                              selectedImage.metadata.editorialRecommendation === 'editorial' ? "text-amber-500" : "text-emerald-500"
                            )} />
                            <span className="text-[10px] uppercase font-black text-slate-500 tracking-wider">Rekomendasi Lisensi</span>
                          </div>
                          <span className={cn(
                            "text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider border",
                            selectedImage.metadata.editorialRecommendation === 'editorial' 
                              ? "bg-amber-50 text-amber-700 border-amber-200" 
                              : "bg-emerald-50 text-emerald-700 border-emerald-200"
                          )}>
                            {selectedImage.metadata.editorialRecommendation === 'editorial' ? 'EDITORIAL' : 'KOMERSIAL'}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="text-[9px] text-slate-400 font-bold uppercase tracking-tight">Analisis Lisensi & Alasan:</div>
                          <p className="text-xs text-slate-600 leading-relaxed bg-white p-3 rounded-xl border border-slate-100/80 font-medium">
                            {selectedImage.metadata.editorialReasoning || 'Gambar ini direkomendasikan untuk lisensi Komersial karena bebas dari logo, merek dagang, atau properti berhak cipta.'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Title Field */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <label className="text-[10px] uppercase font-bold text-indigo-600 tracking-wider">Judul</label>
                        {platformLimits && (
                          <span className={cn(
                            "text-[10px] font-bold px-2 py-0.5 rounded-full border",
                            platformLimits.titleLen > 200
                              ? "bg-red-50 text-red-600 border-red-200"
                              : platformLimits.titleLen > 100
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : "bg-slate-100 text-slate-500 border-slate-200"
                          )}>
                            {platformLimits.titleLen} karakter
                          </span>
                        )}
                      </div>
                      {!isEditing && (
                        <button onClick={() => copyToClipboard(selectedImage.metadata!.title, 'title')} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400" id="btn-copy-title">
                          {copiedField === 'title' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </div>
                    {isEditing ? (
                      <input 
                        value={editData?.title || ''}
                        onChange={(e) => setEditData((p: any) => p ? {...p, title: e.target.value} : null)}
                        className={cn(
                          "w-full p-3 bg-white border rounded-xl text-sm focus:ring-2 focus:outline-none transition-colors",
                          platformLimits && platformLimits.titleLen > 200
                            ? "border-red-300 ring-red-500/10"
                            : platformLimits && platformLimits.titleLen > 100
                              ? "border-amber-300 ring-amber-500/10"
                              : "border-indigo-200 ring-indigo-500/10"
                        )}
                      />
                    ) : (
                      <div className="p-4 bg-white/60 border border-slate-100 rounded-2xl text-slate-800 font-medium text-sm">
                        {selectedImage.metadata.title}
                      </div>
                    )}
                    {platformLimits && platformLimits.titleWarnings.length > 0 && (
                      <div className="space-y-1">
                        {platformLimits.titleWarnings.map((w, idx) => (
                          <div
                            key={idx}
                            className={cn(
                              "flex items-start gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium border",
                              w.severity === 'error'
                                ? "bg-red-50/80 text-red-700 border-red-200/80"
                                : "bg-amber-50/80 text-amber-800 border-amber-200/80"
                            )}
                          >
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>
                              <strong className="font-bold">{w.platform}:</strong> {w.message}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Description Field */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <label className="text-[10px] uppercase font-bold text-indigo-600 tracking-wider">Deskripsi</label>
                        {platformLimits && (
                          <span className={cn(
                            "text-[10px] font-bold px-2 py-0.5 rounded-full border",
                            platformLimits.descLen > 200
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-slate-100 text-slate-500 border-slate-200"
                          )}>
                            {platformLimits.descLen} karakter
                          </span>
                        )}
                      </div>
                      {!isEditing && (
                        <button onClick={() => copyToClipboard(selectedImage.metadata!.description, 'desc')} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400" id="btn-copy-desc">
                          {copiedField === 'desc' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </div>
                    {isEditing ? (
                      <textarea 
                        rows={3}
                        value={editData?.description || ''}
                        onChange={(e) => setEditData((p: any) => p ? {...p, description: e.target.value} : null)}
                        className={cn(
                          "w-full p-3 bg-white border rounded-xl text-sm focus:ring-2 focus:outline-none resize-none transition-colors",
                          platformLimits && platformLimits.descLen > 200
                            ? "border-amber-300 ring-amber-500/10"
                            : "border-indigo-200 ring-indigo-500/10"
                        )}
                      />
                    ) : (
                      <div className="p-4 bg-white/60 border border-slate-100 rounded-2xl text-slate-600 text-sm leading-relaxed">
                        {selectedImage.metadata.description}
                      </div>
                    )}
                    {platformLimits && platformLimits.descWarnings.length > 0 && (
                      <div className="space-y-1">
                        {platformLimits.descWarnings.map((w, idx) => (
                          <div
                            key={idx}
                            className="flex items-start gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium border bg-amber-50/80 text-amber-800 border-amber-200/80"
                          >
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>
                              <strong className="font-bold">{w.platform}:</strong> {w.message}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Keywords Field */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <label className="text-[10px] uppercase font-bold text-indigo-600 tracking-wider">
                          Kata Kunci ({platformLimits ? platformLimits.kwCount : selectedImage.metadata.keywords.length})
                        </label>
                        {platformLimits && (
                          <span className={cn(
                            "text-[10px] font-bold px-2 py-0.5 rounded-full border",
                            platformLimits.kwCount > 50
                              ? "bg-red-50 text-red-600 border-red-200"
                              : (isGenerativeAI && platformLimits.kwCount > 49) || platformLimits.duplicateCount > 0
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : "bg-slate-100 text-slate-500 border-slate-200"
                          )}>
                            Maks {isGenerativeAI ? '49 (AI) / 50' : '50'}
                          </span>
                        )}
                      </div>
                      {!isEditing && (
                        <button onClick={() => copyToClipboard(selectedImage.metadata!.keywords.join(', '), 'keys')} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400" id="btn-copy-keys">
                          {copiedField === 'keys' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </div>
                    {isEditing ? (
                      <textarea 
                        rows={4}
                        value={editData?.keywords || ''}
                        onChange={(e) => setEditData((p: any) => p ? {...p, keywords: e.target.value} : null)}
                        placeholder="Keywords separated by commas"
                        className={cn(
                          "w-full p-3 bg-white border rounded-xl text-sm focus:ring-2 focus:outline-none resize-none transition-colors",
                          platformLimits && platformLimits.kwCount > 50
                            ? "border-red-300 ring-red-500/10"
                            : platformLimits && ((isGenerativeAI && platformLimits.kwCount > 49) || platformLimits.duplicateCount > 0)
                              ? "border-amber-300 ring-amber-500/10"
                              : "border-indigo-200 ring-indigo-500/10"
                        )}
                      />
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {selectedImage.metadata.keywords.map((k, i) => (
                          <span key={i} className="px-3 py-1 bg-white border border-slate-100 rounded-full text-[11px] font-medium text-slate-600 shadow-sm">
                            {k}
                          </span>
                        ))}
                      </div>
                    )}
                    {platformLimits && platformLimits.keywordWarnings.length > 0 && (
                      <div className="space-y-1">
                        {platformLimits.keywordWarnings.map((w, idx) => (
                          <div
                            key={idx}
                            className={cn(
                              "flex items-start gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium border",
                              w.severity === 'error'
                                ? "bg-red-50/80 text-red-700 border-red-200/80"
                                : "bg-amber-50/80 text-amber-800 border-amber-200/80"
                            )}
                          >
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>
                              <strong className="font-bold">{w.platform}:</strong> {w.message}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Category Recommendation Field (Shutterstock & Adobe Stock) */}
                  <div className="space-y-2 pt-2 border-t border-slate-100/80">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] uppercase font-bold text-indigo-600 tracking-wider flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-indigo-500" />
                        Rekomendasi Kategori (Shutterstock & Adobe Stock)
                      </label>
                      {!isEditing && (
                        <button 
                          onClick={() => copyToClipboard(
                            `Shutterstock Kat 1: ${selectedImage.metadata!.categories?.[0] || '-'}\nShutterstock Kat 2: ${selectedImage.metadata!.categories?.[1] || '-'}\nAdobe Stock Kat: ${selectedImage.metadata!.adobeCategory || '-'}`, 
                            'all-cats'
                          )} 
                          className="flex items-center gap-1 p-1 px-2 hover:bg-slate-100 rounded-lg text-slate-400 text-[10px] font-bold" 
                          id="btn-copy-all-cats"
                          title="Copy Semua Kategori"
                        >
                          {copiedField === 'all-cats' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedField === 'all-cats' ? 'Tersalin' : 'Copy Semua'}</span>
                        </button>
                      )}
                    </div>

                    {isEditing ? (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-slate-50 border border-indigo-200/80 rounded-2xl">
                        <div>
                          <label className="text-[9px] font-bold uppercase text-amber-600 block mb-1">Shutterstock Kat. 1</label>
                          <select
                            value={editData?.category1 || ''}
                            onChange={(e) => setEditData((p: any) => p ? {...p, category1: e.target.value} : null)}
                            className="w-full p-2.5 bg-white border border-indigo-200 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 ring-indigo-500/10 focus:outline-none"
                          >
                            <option value="">-- Pilih Kat. 1 --</option>
                            {SHUTTERSTOCK_CATEGORIES.map(cat => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="text-[9px] font-bold uppercase text-amber-600 block mb-1">Shutterstock Kat. 2</label>
                          <select
                            value={editData?.category2 || ''}
                            onChange={(e) => setEditData((p: any) => p ? {...p, category2: e.target.value} : null)}
                            className="w-full p-2.5 bg-white border border-indigo-200 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 ring-indigo-500/10 focus:outline-none"
                          >
                            <option value="">-- Pilih Kat. 2 --</option>
                            {SHUTTERSTOCK_CATEGORIES.map(cat => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="text-[9px] font-bold uppercase text-red-600 block mb-1">Adobe Stock Kat.</label>
                          <select
                            value={editData?.adobeCategory || ''}
                            onChange={(e) => setEditData((p: any) => p ? {...p, adobeCategory: e.target.value} : null)}
                            className="w-full p-2.5 bg-white border border-indigo-200 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 ring-indigo-500/10 focus:outline-none"
                          >
                            <option value="">-- Pilih Kat. Adobe --</option>
                            {ADOBE_CATEGORIES.map(cat => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {/* Shutterstock Category 1 */}
                        <div className="p-3.5 bg-white/60 border border-slate-100 rounded-2xl flex flex-col justify-between space-y-1 shadow-2xs hover:border-amber-200 transition-colors">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] font-black uppercase tracking-wider text-amber-600 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block" />
                              Shutterstock Kat. 1
                            </span>
                            <button 
                              onClick={() => copyToClipboard(selectedImage.metadata!.categories?.[0] || '', 'cat1')} 
                              className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
                              id="btn-copy-cat1"
                              title="Copy Kategori 1 Shutterstock"
                            >
                              {copiedField === 'cat1' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                          <div className="text-xs font-bold text-slate-800 truncate">
                            {selectedImage.metadata.categories?.[0] || <span className="text-slate-300 font-normal italic">Belum diset</span>}
                          </div>
                        </div>

                        {/* Shutterstock Category 2 */}
                        <div className="p-3.5 bg-white/60 border border-slate-100 rounded-2xl flex flex-col justify-between space-y-1 shadow-2xs hover:border-amber-200 transition-colors">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] font-black uppercase tracking-wider text-amber-600 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block" />
                              Shutterstock Kat. 2
                            </span>
                            <button 
                              onClick={() => copyToClipboard(selectedImage.metadata!.categories?.[1] || '', 'cat2')} 
                              className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
                              id="btn-copy-cat2"
                              title="Copy Kategori 2 Shutterstock"
                            >
                              {copiedField === 'cat2' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                          <div className="text-xs font-bold text-slate-800 truncate">
                            {selectedImage.metadata.categories?.[1] || <span className="text-slate-300 font-normal italic">Belum diset</span>}
                          </div>
                        </div>

                        {/* Adobe Stock Category */}
                        <div className="p-3.5 bg-white/60 border border-slate-100 rounded-2xl flex flex-col justify-between space-y-1 shadow-2xs hover:border-red-200 transition-colors">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] font-black uppercase tracking-wider text-red-600 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500 inline-block" />
                              Adobe Stock Kat.
                            </span>
                            <button 
                              onClick={() => copyToClipboard(selectedImage.metadata!.adobeCategory || '', 'adobeCat')} 
                              className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
                              id="btn-copy-adobe-cat"
                              title="Copy Kategori Adobe Stock"
                            >
                              {copiedField === 'adobeCat' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                          <div className="text-xs font-bold text-slate-800 truncate">
                            {selectedImage.metadata.adobeCategory || <span className="text-slate-300 font-normal italic">Belum diset</span>}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="space-y-6">
                  {/* PNGTree Metadata Display */}
                  {selectedImage.metadata.pngTree ? (
                    <>
                      {/* PNGTree Title */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                            <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest">1. Title</label>
                          </div>
                          {!isEditing && (
                            <button 
                              onClick={() => copyToClipboard(selectedImage.metadata!.pngTree!.title, 'pt-title')} 
                              className="flex items-center gap-2 px-3 py-1 bg-slate-50 hover:bg-indigo-50 rounded-lg border border-slate-100 text-slate-400 hover:text-indigo-600 transition-all group"
                              id="btn-copy-pt-title"
                            >
                              <span className="text-[9px] font-bold uppercase group-hover:block transition-all">Copy</span>
                              {copiedField === 'pt-title' ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                            </button>
                          )}
                        </div>
                        {isEditing ? (
                          <input 
                            value={editData?.title || ''}
                            onChange={(e) => setEditData((p: any) => p ? {...p, title: e.target.value} : null)}
                            className="w-full p-3 bg-white border border-indigo-200 rounded-xl text-sm focus:ring-2 ring-indigo-500/10 focus:outline-none"
                          />
                        ) : (
                          <div className="p-4 bg-white border border-slate-100 rounded-2xl text-slate-800 font-bold text-sm shadow-sm">
                            {selectedImage.metadata.pngTree.title}
                          </div>
                        )}
                      </div>

                      {/* Main Keywords */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                            <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest">2. Main Keywords (2-3)</label>
                          </div>
                          {!isEditing && (
                            <button 
                              onClick={() => copyToClipboard(selectedImage.metadata!.pngTree!.mainKeywords.join(', '), 'pt-main-keys')} 
                              className="flex items-center gap-2 px-3 py-1 bg-slate-50 hover:bg-indigo-50 rounded-lg border border-slate-100 text-slate-400 hover:text-indigo-600 transition-all group"
                              id="btn-copy-pt-main-keys"
                            >
                              <span className="text-[9px] font-bold uppercase group-hover:block transition-all">Copy All</span>
                              {copiedField === 'pt-main-keys' ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                            </button>
                          )}
                        </div>
                        {isEditing ? (
                          <input 
                            value={editData?.ptMainKeywords || ''}
                            onChange={(e) => setEditData((p: any) => p ? {...p, ptMainKeywords: e.target.value} : null)}
                            placeholder="Keywords separated by commas"
                            className="w-full p-3 bg-white border border-indigo-200 rounded-xl text-sm focus:ring-2 ring-indigo-500/10 focus:outline-none"
                          />
                        ) : (
                          <div className="flex flex-wrap gap-2 p-4 bg-indigo-50/30 border border-indigo-100/50 rounded-2xl">
                            {selectedImage.metadata.pngTree.mainKeywords.map((k, i) => (
                              <button 
                                key={i} 
                                onClick={() => copyToClipboard(k, `pt-mkey-${i}`)}
                                className="px-3 py-1.5 bg-white border border-indigo-100 rounded-xl text-xs font-bold text-indigo-700 shadow-xs flex items-center gap-2 hover:border-indigo-400 group"
                              >
                                {k}
                                {copiedField === `pt-mkey-${i}` ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 transition-opacity" />}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Secondary Keywords */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                            <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest">3. Secondary Keywords ({selectedImage.metadata.pngTree.secondaryKeywords.length}/50)</label>
                          </div>
                          {!isEditing && (
                            <button 
                              onClick={() => copyToClipboard(selectedImage.metadata!.pngTree!.secondaryKeywords.join(', '), 'pt-sec-keys')} 
                              className="flex items-center gap-2 px-3 py-1 bg-slate-50 hover:bg-indigo-50 rounded-lg border border-slate-100 text-slate-400 hover:text-indigo-600 transition-all group"
                              id="btn-copy-pt-sec-keys"
                            >
                              <span className="text-[9px] font-bold uppercase group-hover:block transition-all">Copy All</span>
                              {copiedField === 'pt-sec-keys' ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                            </button>
                          )}
                        </div>
                        {isEditing ? (
                          <textarea 
                            rows={4}
                            value={editData?.ptSecondaryKeywords || ''}
                            onChange={(e) => setEditData((p: any) => p ? {...p, ptSecondaryKeywords: e.target.value} : null)}
                            placeholder="Keywords separated by commas"
                            className="w-full p-3 bg-white border border-indigo-200 rounded-xl text-sm focus:ring-2 ring-indigo-500/10 focus:outline-none resize-none"
                          />
                        ) : (
                          <div className="p-4 bg-white border border-slate-100 rounded-2xl min-h-[100px]">
                            <div className="flex flex-wrap gap-1.5">
                              {selectedImage.metadata.pngTree.secondaryKeywords.map((k, i) => (
                                <span key={i} className="px-2 py-0.5 bg-slate-50 text-slate-500 rounded text-[10px] border border-slate-100">
                                  {k}
                                </span>
                              ))}
                              {selectedImage.metadata.pngTree.secondaryKeywords.length === 0 && (
                                <span className="text-[10px] italic text-slate-400">Tidak ada kata kunci sekunder.</span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Main Copy */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                            <label className="text-[10px] uppercase font-black text-slate-500 tracking-widest">4. Main Copy / Text Content</label>
                          </div>
                          {!isEditing && (
                            <button 
                              onClick={() => copyToClipboard(selectedImage.metadata!.pngTree!.mainCopy, 'pt-copy')} 
                              className="flex items-center gap-2 px-3 py-1 bg-slate-50 hover:bg-indigo-50 rounded-lg border border-slate-100 text-slate-400 hover:text-indigo-600 transition-all group"
                              id="btn-copy-pt-copy"
                            >
                              <span className="text-[9px] font-bold uppercase group-hover:block transition-all">Copy</span>
                              {copiedField === 'pt-copy' ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                            </button>
                          )}
                        </div>
                        {isEditing ? (
                          <textarea 
                            rows={3}
                            value={editData?.ptMainCopy || ''}
                            onChange={(e) => setEditData((p: any) => p ? {...p, ptMainCopy: e.target.value} : null)}
                            className="w-full p-3 bg-white border border-indigo-200 rounded-xl text-sm focus:ring-2 ring-indigo-500/10 focus:outline-none resize-none"
                          />
                        ) : (
                          <div className="p-4 bg-slate-800 text-slate-300 rounded-2xl text-xs font-mono border border-slate-700 shadow-inner">
                            {selectedImage.metadata.pngTree.mainCopy || "No text detected."}
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="py-12 bg-slate-50 rounded-3xl border border-dashed border-slate-200 flex flex-col items-center justify-center text-center p-6">
                      <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-sm mb-4">
                        <Sparkles className="w-6 h-6 text-indigo-400" />
                      </div>
                      <h4 className="text-sm font-bold text-slate-800">PNGTree Data Belum Ada</h4>
                      <p className="text-[10px] text-slate-500 mt-1">Silakan generate ulang (Regenerate) untuk mendapatkan format baru PNGTree.</p>
                      <button 
                        onClick={() => regenerateSingleMetadata(selectedImage.id)}
                        className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold"
                        id="btn-generate-pt-single"
                      >
                        Generate PNGTree Sekarang
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {isEditing && (
              <div className="flex gap-2 pt-4">
                <button onClick={() => setIsEditing(false)} className="flex-1 py-2.5 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-50 transition-colors">Batal</button>
                <button onClick={saveEdit} className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-100">Simpan</button>
              </div>
            )}
          </div>
        ) : selectedImage.status === 'processing' ? (
          <div className="py-14 px-4 flex flex-col items-center justify-center text-center">
            <div className="relative mb-5">
              <div className="w-16 h-16 rounded-3xl bg-indigo-50 border-2 border-indigo-100 flex items-center justify-center shadow-inner">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
              </div>
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-indigo-600"></span>
              </span>
            </div>

            <h3 className="font-extrabold text-slate-800 text-base">Sedang Menganalisis Visual...</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">
              AI sedang membaca struktur objek, elemen komposisi, dan merumuskan judul serta kata kunci microstock.
            </p>

            <div className="mt-5 w-full max-w-xs bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 space-y-2 text-left shadow-2xs">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-semibold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                  Model AI
                </span>
                <span className="font-bold text-indigo-700 bg-white px-2 py-0.5 rounded-lg border border-indigo-100 shadow-2xs text-[11px] truncate max-w-[140px]">
                  {selectedImage.activeModel || activeModelDisplay || selectedModel}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-semibold flex items-center gap-1">
                  <Key className="w-3.5 h-3.5 text-amber-500" />
                  API Key Aktif
                </span>
                <span className="font-mono font-bold text-slate-700 bg-white px-2 py-0.5 rounded-lg border border-slate-200 shadow-2xs text-[11px]">
                  {selectedImage.activeKey || activeKeyDisplay || 'Key #1'}
                </span>
              </div>
            </div>
          </div>
        ) : selectedImage.status === 'error' ? (
          <div className="py-10 px-4 flex flex-col items-center justify-center text-center">
            <div className="w-14 h-14 rounded-3xl bg-red-50 border-2 border-red-100 flex items-center justify-center text-red-500 mb-4 shadow-sm">
              <AlertTriangle className="w-7 h-7" />
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-100 text-red-800 rounded-full text-xs font-black uppercase tracking-wider mb-2">
              <span>{selectedImage.errorDiagnostic?.badge || 'Gagal Diproses'}</span>
            </div>

            <h3 className="font-extrabold text-slate-800 text-base">
              {selectedImage.errorDiagnostic?.title || 'Terjadi Kesalahan AI'}
            </h3>

            <p className="text-xs text-slate-600 mt-2 max-w-sm leading-relaxed bg-red-50/60 p-3 rounded-xl border border-red-100 text-left">
              {selectedImage.errorDiagnostic?.description || selectedImage.error}
            </p>

            {/* Error Detail / Key Info */}
            <div className="mt-4 w-full max-w-sm bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5 text-left text-[11px]">
              {selectedImage.activeModel && (
                <div className="flex justify-between items-center text-slate-600">
                  <span className="text-slate-400">Model Dicoba:</span>
                  <span className="font-semibold text-slate-800">{selectedImage.activeModel}</span>
                </div>
              )}
              {selectedImage.activeKey && (
                <div className="flex justify-between items-center text-slate-600">
                  <span className="text-slate-400">API Key Dicoba:</span>
                  <span className="font-mono font-semibold text-slate-800">{selectedImage.activeKey}</span>
                </div>
              )}
              {selectedImage.error && (
                <div className="pt-1 border-t border-slate-200/60">
                  <span className="text-[10px] text-slate-400 block mb-0.5">Raw Error Response:</span>
                  <code className="text-[10px] text-red-600 font-mono break-all line-clamp-3 block bg-white p-1.5 rounded border border-red-100">
                    {selectedImage.error}
                  </code>
                </div>
              )}
            </div>

            <div className="mt-5 flex gap-2 w-full max-w-sm">
              <button 
                onClick={() => regenerateSingleMetadata(selectedImage.id)} 
                className="flex-1 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md shadow-indigo-100 transition-all active:scale-95"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Generate Ulang Gambar Ini</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="py-20 flex flex-col items-center justify-center text-center">
            <Sparkles className="w-10 h-10 text-indigo-300 mb-4" />
            <h3 className="font-bold text-slate-800">Siap Generate</h3>
            <p className="text-xs text-slate-500 mt-1">Klik tombol generate di bawah daftar gambar untuk memulai analisis AI</p>
          </div>
        )}
        </div>
      </div>
    </motion.div>
  );
}
