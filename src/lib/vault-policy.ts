/**
 * Tools whose output often holds identity, financial, legal or credential data.
 * Their files are never kept in My Files, which anyone on a shared device can open.
 */
const SENSITIVE_TOOLS = new Set([
  // Tax and finance
  'fill-sign-irs-w9-pdf', 'qbo-ofx-qfx-to-excel-csv', 'invoice-generator', 'pdf-to-excel', 'pdf-to-csv',
  // Identity, travel and personal records
  'id-card-merger', 'passport-photo', 'uscis-pdf-packet-merger', 'resume-builder', 'shipping-label-cropper',
  // Security, signing and legal
  'pdf-protect', 'pdf-unlock', 'pdf-redact', 'sanitize-pdf', 'pdf-sign', 'pdf-fill',
  'generate-signature', 'resize-signature', 'merge-photo-signature',
  'private-ai-pdf-contract-auditor', 'compare-pdf', 'bates-numbering-pdf',
  // Metadata and concealment
  'pdf-metadata', 'view-metadata', 'edit-metadata', 'remove-metadata', 'c2pa-ai-content-credentials-checker',
  'blur-face', 'censor-photo',
  // Wi-Fi QR codes carry a password
  'qr-code-generator',
]);

export const SENSITIVE_TOOL_IDS = [...SENSITIVE_TOOLS];

export function canKeepInVault(toolId: string | undefined): boolean {
  if (!toolId || toolId === 'tool') return false;
  return !SENSITIVE_TOOLS.has(toolId) && !toolId.includes('statement-to-excel');
}
