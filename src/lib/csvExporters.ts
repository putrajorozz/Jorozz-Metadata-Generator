import JSZip from 'jszip';
import { ImageData } from '../types';
import { cleanShutterstockText } from './metadataUtils';

export interface CsvExportOptions {
  images: ImageData[];
  exportExtension: string;
  isGenerativeAI?: boolean;
  aiModel?: string;
}

interface BuiltCsvResult {
  csvContent: string;
  fileName: string;
  count: number;
}

function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function triggerCsvDownload(csvContent: string, fileName: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, fileName);
}

export function buildMagnificCSVContent({
  images,
  exportExtension,
  isGenerativeAI = false,
  aiModel = ''
}: CsvExportOptions): BuiltCsvResult | null {
  const imagesToExport = images.filter(img => img.status === 'completed' && img.metadata);
  if (imagesToExport.length === 0) return null;

  const sanitizeCell = (value: string) =>
    value.replace(/[\r\n]+/g, ' ').replace(/;/g, ',').replace(/"/g, '').trim();

  const headers = [
    'filename',
    'title',
    'tags',
    'is_ai',
    'ai_prompt',
    'ai_model',
    'people_count'
  ];

  const rows = imagesToExport.map(img => {
    let title = img.metadata!.title || '';
    if (title.length > 100) {
      title = title.substring(0, 100);
    }

    let keywordsArray = [...img.metadata!.keywords];
    if (isGenerativeAI) {
      keywordsArray = keywordsArray.slice(0, 49);
    }

    const fileNameWithExt = img.file.name.replace(/\.[^/.]+$/, '') + exportExtension;
    const filename = sanitizeCell(fileNameWithExt);
    const cleanTitle = sanitizeCell(title);
    const tags = sanitizeCell(keywordsArray.join(','));
    const isAi = isGenerativeAI ? 'yes' : 'no';
    const aiPrompt = isGenerativeAI ? sanitizeCell(img.metadata!.prompt || '') : '';
    const aiModelName = isGenerativeAI ? sanitizeCell(aiModel || '') : '';
    const peopleCount = '0';

    return [filename, cleanTitle, tags, isAi, aiPrompt, aiModelName, peopleCount];
  });

  const csvContent = [headers, ...rows].map(e => e.join(';')).join('\n');
  const fileName =
    imagesToExport.length === 1
      ? `magnific_${imagesToExport[0].file.name.split('.')[0]}.csv`
      : `magnific_bulk_${new Date().toISOString().split('T')[0]}.csv`;

  return { csvContent, fileName, count: imagesToExport.length };
}

export function buildAdobeStockCSVContent({
  images,
  exportExtension
}: CsvExportOptions): BuiltCsvResult | null {
  const imagesToExport = images.filter(img => img.status === 'completed' && img.metadata);
  if (imagesToExport.length === 0) return null;

  const safeExt = exportExtension === '.psd' ? '.jpg' : exportExtension;
  const headers = ['Filename', 'Title', 'Keywords'];
  const rows = imagesToExport.map(img => {
    const fileNameWithExt = img.file.name.replace(/\.[^/.]+$/, '') + safeExt;
    return [
      fileNameWithExt,
      `"${img.metadata!.title.replace(/"/g, '""')}"`,
      `"${img.metadata!.keywords.join(', ').replace(/"/g, '""')}"`
    ];
  });

  const csvContent = [headers, ...rows].map(e => e.join(',')).join('\n');
  const fileName =
    imagesToExport.length === 1
      ? `adobestock_${imagesToExport[0].file.name.split('.')[0]}.csv`
      : `adobestock_bulk_${new Date().toISOString().split('T')[0]}.csv`;

  return { csvContent, fileName, count: imagesToExport.length };
}

export function buildShutterstockCSVContent({
  images,
  exportExtension
}: CsvExportOptions): BuiltCsvResult | null {
  const imagesToExport = images.filter(img => img.status === 'completed' && img.metadata);
  if (imagesToExport.length === 0) return null;

  const headers = [
    'Filename',
    'Description',
    'Keywords',
    'Categories',
    'Editorial',
    'Mature content',
    'Illustration'
  ];

  const safeExt = exportExtension === '.psd' ? '.jpg' : exportExtension;
  const rows = imagesToExport.map(img => {
    const fileNameWithExt = img.file.name.replace(/\.[^/.]+$/, '') + safeExt;
    const isIllustration = safeExt === '.eps' ? 'Yes' : 'No';
    const rawDescription = img.metadata!.title || img.metadata!.description;
    const description = cleanShutterstockText(rawDescription);
    const cleanKeywords = img.metadata!.keywords
      .map(kw => cleanShutterstockText(kw))
      .filter(Boolean)
      .join(', ');

    return [
      fileNameWithExt,
      `"${description.replace(/"/g, '""')}"`,
      `"${cleanKeywords.replace(/"/g, '""')}"`,
      `"${(img.metadata!.categories || ['Miscellaneous']).join(',').replace(/"/g, '""')}"`,
      img.metadata!.editorialRecommendation === 'editorial' ? 'Yes' : 'No',
      'No',
      isIllustration
    ];
  });

  const csvContent = [headers, ...rows].map(e => e.join(',')).join('\n');
  const fileName =
    imagesToExport.length === 1
      ? `shutterstock_${imagesToExport[0].file.name.split('.')[0]}.csv`
      : `shutterstock_bulk_${new Date().toISOString().split('T')[0]}.csv`;

  return { csvContent, fileName, count: imagesToExport.length };
}

/**
 * Magnific CSV Export
 * Format: filename;title;tags;is_ai;ai_prompt;ai_model;people_count (semicolon-separated, without quotes)
 */
export function exportMagnificCSV(options: CsvExportOptions): { count: number } {
  const built = buildMagnificCSVContent(options);
  if (!built) return { count: 0 };
  triggerCsvDownload(built.csvContent, built.fileName);
  return { count: built.count };
}

/**
 * Adobe Stock CSV Export
 * Format: Filename,Title,Keywords
 */
export function exportAdobeStockCSV(options: CsvExportOptions): { count: number } {
  const built = buildAdobeStockCSVContent(options);
  if (!built) return { count: 0 };
  triggerCsvDownload(built.csvContent, built.fileName);
  return { count: built.count };
}

/**
 * Shutterstock CSV Export
 * Format: Filename,Description,Keywords,Categories,Editorial,Mature content,Illustration
 */
export function exportShutterstockCSV(options: CsvExportOptions): { count: number } {
  const built = buildShutterstockCSVContent(options);
  if (!built) return { count: 0 };
  triggerCsvDownload(built.csvContent, built.fileName);
  return { count: built.count };
}

/**
 * Bundle all 3 platform CSVs (Magnific, Adobe Stock, Shutterstock) into a single ZIP file
 */
export async function exportAllPlatformsCsvZip(options: CsvExportOptions): Promise<{ count: number }> {
  const magnific = buildMagnificCSVContent(options);
  const adobe = buildAdobeStockCSVContent(options);
  const shutterstock = buildShutterstockCSVContent(options);

  if (!magnific || !adobe || !shutterstock) return { count: 0 };

  const zip = new JSZip();
  zip.file(magnific.fileName, magnific.csvContent);
  zip.file(adobe.fileName, adobe.csvContent);
  zip.file(shutterstock.fileName, shutterstock.csvContent);

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const imagesToExport = options.images.filter(img => img.status === 'completed' && img.metadata);
  const zipFileName =
    imagesToExport.length === 1
      ? `microstock_csv_${imagesToExport[0].file.name.replace(/\.[^/.]+$/, '')}.zip`
      : `microstock_csv_bundle_${new Date().toISOString().split('T')[0]}.zip`;

  triggerBlobDownload(zipBlob, zipFileName);
  return { count: imagesToExport.length };
}
