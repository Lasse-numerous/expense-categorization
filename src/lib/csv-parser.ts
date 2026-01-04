import * as iconv from 'iconv-lite';
import fs from 'fs';

/**
 * Represents a single transaction row parsed from the bank CSV.
 */
export interface CsvTransaction {
  /** Date of transaction (DD.MM.YYYY format in CSV, converted to ISO date string) */
  date: string;
  /** Category from bank (may have trailing whitespace in CSV, trimmed) */
  category: string;
  /** Subcategory from bank */
  subcategory: string;
  /** Transaction description/merchant */
  description: string;
  /** Amount in DKK (negative for expenses, positive for income) */
  amount: number;
  /** Account balance after transaction */
  balance: number;
  /** Transaction status (e.g., "Udført") */
  status: string;
  /** Reconciled flag ("Ja" or "Nej" in CSV, converted to boolean) */
  reconciled: boolean;
}

/**
 * Parses a Danish date string (DD.MM.YYYY) to ISO format (YYYY-MM-DD).
 * 
 * @param dateStr - Date string in DD.MM.YYYY format
 * @returns ISO date string (YYYY-MM-DD)
 * @throws Error if date format is invalid
 */
export function parseDanishDate(dateStr: string): string {
  const trimmed = dateStr.trim();
  const match = trimmed.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  
  if (!match) {
    throw new Error(`Invalid Danish date format: "${dateStr}". Expected DD.MM.YYYY`);
  }
  
  const [, day, month, year] = match;
  
  // Validate the date is real
  const date = new Date(`${year}-${month}-${day}`);
  if (isNaN(date.getTime())) {
    throw new Error(`Invalid date: "${dateStr}"`);
  }
  
  return `${year}-${month}-${day}`;
}

/**
 * Parses a Danish number format to a JavaScript number.
 * Danish format uses:
 * - Period (.) as thousands separator
 * - Comma (,) as decimal separator
 * - Minus sign (-) for negative numbers
 * - Quotes around the value (removed before parsing)
 * 
 * Examples:
 * - "-1.234,56" → -1234.56
 * - "1.000,00" → 1000.00
 * - "-40,48" → -40.48
 * 
 * @param amountStr - Amount string in Danish format
 * @returns Parsed number
 * @throws Error if format is invalid
 */
export function parseDanishAmount(amountStr: string): number {
  // Remove quotes and trim
  let cleaned = amountStr.replace(/"/g, '').trim();
  
  // Handle empty string
  if (!cleaned) {
    throw new Error('Empty amount string');
  }
  
  // Remove thousands separators (periods) and replace decimal comma with period
  cleaned = cleaned.replace(/\./g, '').replace(',', '.');
  
  const result = parseFloat(cleaned);
  
  if (isNaN(result)) {
    throw new Error(`Invalid Danish amount format: "${amountStr}"`);
  }
  
  return result;
}

/**
 * Parses a Danish boolean string to boolean.
 * "Ja" → true, "Nej" → false
 * 
 * @param value - String value ("Ja" or "Nej")
 * @returns Boolean value
 */
export function parseDanishBoolean(value: string): boolean {
  const trimmed = value.trim().toLowerCase();
  return trimmed === 'ja';
}

/**
 * Parses a single CSV line, handling quoted fields with potential embedded quotes.
 * 
 * @param line - CSV line to parse
 * @param separator - Field separator (default: semicolon)
 * @returns Array of field values
 */
function parseCsvLine(line: string, separator = ';'): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        // Escaped quote
        current += '"';
        i++; // Skip next quote
      } else {
        // Toggle quote state
        inQuotes = !inQuotes;
      }
    } else if (char === separator && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  
  // Don't forget the last field
  fields.push(current.trim());
  
  return fields;
}

/**
 * Parses a bank statement CSV file in Danish format.
 * 
 * Expected columns: Dato, Kategori, Underkategori, Tekst, Beløb, Saldo, Status, Afstemt
 * 
 * @param filePath - Path to the CSV file
 * @returns Array of parsed transactions
 * @throws Error if file cannot be read or parsed
 */
export function parseCsvFile(filePath: string): CsvTransaction[] {
  // Read file as binary buffer
  const buffer = fs.readFileSync(filePath);
  
  // Decode from Windows-1252 (common encoding for Danish bank exports)
  const content = iconv.decode(buffer, 'win1252');
  
  return parseCsvContent(content);
}

/**
 * Parses CSV content string (already decoded to UTF-8).
 * 
 * @param content - CSV content as string
 * @returns Array of parsed transactions
 */
export function parseCsvContent(content: string): CsvTransaction[] {
  // Split into lines, handling both \r\n and \n line endings
  const lines = content.split(/\r?\n/).filter(line => line.trim());
  
  if (lines.length < 2) {
    throw new Error('CSV file must contain a header row and at least one data row');
  }
  
  // Parse header to validate columns
  const header = parseCsvLine(lines[0]);
  const expectedColumns = ['Dato', 'Kategori', 'Underkategori', 'Tekst', 'Beløb', 'Saldo', 'Status', 'Afstemt'];
  
  // Validate header (case-insensitive, trimmed)
  const headerNormalized = header.map(h => h.toLowerCase().trim());
  const expectedNormalized = expectedColumns.map(c => c.toLowerCase());
  
  for (const expected of expectedNormalized) {
    if (!headerNormalized.includes(expected)) {
      throw new Error(`Missing required column: ${expected}. Found columns: ${header.join(', ')}`);
    }
  }
  
  // Get column indices
  const colIndex = {
    dato: headerNormalized.indexOf('dato'),
    kategori: headerNormalized.indexOf('kategori'),
    underkategori: headerNormalized.indexOf('underkategori'),
    tekst: headerNormalized.indexOf('tekst'),
    beløb: headerNormalized.indexOf('beløb'),
    saldo: headerNormalized.indexOf('saldo'),
    status: headerNormalized.indexOf('status'),
    afstemt: headerNormalized.indexOf('afstemt'),
  };
  
  // Parse data rows
  const transactions: CsvTransaction[] = [];
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    
    try {
      const fields = parseCsvLine(line);
      
      if (fields.length < 8) {
        console.warn(`Skipping row ${i + 1}: insufficient columns (${fields.length})`);
        continue;
      }
      
      const transaction: CsvTransaction = {
        date: parseDanishDate(fields[colIndex.dato]),
        category: fields[colIndex.kategori].trim(),
        subcategory: fields[colIndex.underkategori].trim(),
        description: fields[colIndex.tekst].trim(),
        amount: parseDanishAmount(fields[colIndex.beløb]),
        balance: parseDanishAmount(fields[colIndex.saldo]),
        status: fields[colIndex.status].trim(),
        reconciled: parseDanishBoolean(fields[colIndex.afstemt]),
      };
      
      transactions.push(transaction);
    } catch (error) {
      console.warn(`Error parsing row ${i + 1}: ${error instanceof Error ? error.message : error}`);
      throw new Error(`Failed to parse row ${i + 1}: ${error instanceof Error ? error.message : error}`);
    }
  }
  
  return transactions;
}

