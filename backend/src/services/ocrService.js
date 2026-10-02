const path = require('path');
const fs = require('fs');

/**
 * OCR / AI Integration Service Abstraction Layer
 *
 * NOTE: Pratham is responsible for the actual OCR/AI model implementation.
 * This service acts as the clean integration bridge between the Express backend
 * and Pratham's OCR/AI service.
 *
 * If `OCR_SERVICE_URL` is defined in .env, it forwards the document to the external
 * AI microservice. Otherwise, it uses a deterministic mock adapter for testing.
 */
class OcrService {
  /**
   * Process a document through the OCR/AI engine
   * @param {Object} document - Document Mongoose model instance
   * @returns {Promise<Object>} Extracted and normalized data structure
   */
  async processDocument(document) {
    const ocrServiceUrl = process.env.OCR_SERVICE_URL;

    // 1. If Pratham's OCR Microservice is connected, forward the document
    if (ocrServiceUrl) {
      return await this.callExternalOcrService(document, ocrServiceUrl);
    }

    // 2. Fallback to clearly marked Mock/Development Adapter when microservice is offline
    return this.mockOcrExtraction(document);
  }

  /**
   * Calls the external OCR/AI Microservice (FastAPI/Python/Cloud)
   * @private
   */
  async callExternalOcrService(document, serviceUrl) {
    try {
      const payload = {
        documentId: document._id,
        fileUrl: document.fileUrl,
        fileKey: document.fileKey,
        mimeType: document.mimeType,
      };

      const response = await fetch(`${serviceUrl}/api/ocr/extract`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`OCR Microservice returned HTTP ${response.status}`);
      }

      const result = await response.json();
      return this.validateExtractedData(result.data || result);
    } catch (error) {
      console.error(`[OCR Error] External OCR service call failed: ${error.message}`);
      throw new Error(`OCR processing failed: ${error.message}`);
    }
  }

  /**
   * Deterministic Mock Adapter for development & automated testing
   * Simulates AI extraction from common retail invoices (e.g. Apple, Samsung, Dell, Sony).
   * @private
   */
  mockOcrExtraction(document) {
    const fileName = (document.fileName || '').toLowerCase();

    // Default template extraction
    let extracted = {
      productName: 'Smart LED TV 55 Inch',
      brand: 'Samsung',
      category: 'Electronics',
      modelNumber: 'UA55TUE60FK',
      serialNumber: `SN-${Math.floor(100000 + Math.random() * 900000)}`,
      purchaseDate: new Date('2026-01-10').toISOString(),
      purchasePrice: 699,
      seller: 'Amazon Retail Services',
      invoiceNumber: `INV-${Date.now().toString().slice(-6)}`,
      warrantyDuration: 24, // 24 months
      confidence: 0.94,
      isMock: true,
    };

    if (fileName.includes('apple') || fileName.includes('macbook')) {
      extracted.productName = 'MacBook Air 15 M3';
      extracted.brand = 'Apple';
      extracted.category = 'Computers & Laptops';
      extracted.modelNumber = 'A3114';
      extracted.purchasePrice = 1299;
      extracted.seller = 'Apple Retail Store';
      extracted.warrantyDuration = 12;
      extracted.confidence = 0.98;
    } else if (fileName.includes('dell')) {
      extracted.productName = 'Dell UltraSharp 27 4K Monitor';
      extracted.brand = 'Dell';
      extracted.category = 'Computers & Laptops';
      extracted.modelNumber = 'U2723QE';
      extracted.purchasePrice = 579;
      extracted.seller = 'Dell Direct Online';
      extracted.warrantyDuration = 36;
      extracted.confidence = 0.96;
    }

    return this.validateExtractedData(extracted);
  }

  /**
   * Validates and sanitizes the fields returned from OCR/AI
   * Ensures numbers, strings, and dates are correctly formatted.
   */
  validateExtractedData(raw) {
    const sanitized = {
      productName: String(raw.productName || 'Unknown Product').trim(),
      brand: String(raw.brand || 'Unknown Brand').trim(),
      category: String(raw.category || 'Other').trim(),
      modelNumber: String(raw.modelNumber || '').trim(),
      serialNumber: String(raw.serialNumber || '').trim(),
      purchaseDate: raw.purchaseDate ? new Date(raw.purchaseDate).toISOString() : new Date().toISOString(),
      purchasePrice: !isNaN(Number(raw.purchasePrice)) ? Number(raw.purchasePrice) : 0,
      seller: String(raw.seller || '').trim(),
      invoiceNumber: String(raw.invoiceNumber || '').trim(),
      warrantyDuration: !isNaN(Number(raw.warrantyDuration)) ? Number(raw.warrantyDuration) : 12,
      confidence: !isNaN(Number(raw.confidence)) ? Number(raw.confidence) : 0.85,
      isMock: Boolean(raw.isMock),
    };

    return sanitized;
  }
}

const ocrService = new OcrService();

module.exports = ocrService;
