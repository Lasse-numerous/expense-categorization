import { describe, it, expect } from 'vitest';
import path from 'path';
import {
  parseDanishDate,
  parseDanishAmount,
  parseDanishBoolean,
  parseCsvFile,
  parseCsvContent,
  CsvTransaction,
} from '../../src/lib/csv-parser';

describe('CSV Parser', () => {
  describe('parseDanishDate', () => {
    it('parses valid Danish date format', () => {
      expect(parseDanishDate('02.01.2025')).toBe('2025-01-02');
      expect(parseDanishDate('31.12.2024')).toBe('2024-12-31');
      expect(parseDanishDate('15.06.2025')).toBe('2025-06-15');
    });

    it('handles whitespace around date', () => {
      expect(parseDanishDate(' 02.01.2025 ')).toBe('2025-01-02');
    });

    it('throws on invalid date format', () => {
      expect(() => parseDanishDate('2025-01-02')).toThrow('Invalid Danish date format');
      expect(() => parseDanishDate('02/01/2025')).toThrow('Invalid Danish date format');
      expect(() => parseDanishDate('2.1.2025')).toThrow('Invalid Danish date format');
    });

    it('throws on invalid date values', () => {
      expect(() => parseDanishDate('32.01.2025')).toThrow('Invalid date');
      expect(() => parseDanishDate('00.01.2025')).toThrow('Invalid date');
    });
  });

  describe('parseDanishAmount', () => {
    it('parses negative amounts with thousands separator', () => {
      expect(parseDanishAmount('-1.234,56')).toBe(-1234.56);
      expect(parseDanishAmount('-2.466,79')).toBe(-2466.79);
      expect(parseDanishAmount('-13.943,78')).toBe(-13943.78);
    });

    it('parses positive amounts', () => {
      expect(parseDanishAmount('3.000,00')).toBe(3000.00);
      expect(parseDanishAmount('1.428,00')).toBe(1428.00);
      expect(parseDanishAmount('5.500,00')).toBe(5500.00);
    });

    it('parses amounts without thousands separator', () => {
      expect(parseDanishAmount('-40,48')).toBe(-40.48);
      expect(parseDanishAmount('162,00')).toBe(162.00);
      expect(parseDanishAmount('-16,00')).toBe(-16.00);
    });

    it('parses amounts with quotes', () => {
      expect(parseDanishAmount('"-1.234,56"')).toBe(-1234.56);
      expect(parseDanishAmount('"3.000,00"')).toBe(3000.00);
    });

    it('handles small decimal amounts', () => {
      expect(parseDanishAmount('-0,24')).toBe(-0.24);
      expect(parseDanishAmount('2,45')).toBe(2.45);
      expect(parseDanishAmount('13,59')).toBe(13.59);
    });

    it('handles large amounts', () => {
      expect(parseDanishAmount('-5.864,70')).toBe(-5864.70);
      expect(parseDanishAmount('10.000,00')).toBe(10000.00);
    });

    it('throws on empty string', () => {
      expect(() => parseDanishAmount('')).toThrow('Empty amount string');
    });

    it('throws on invalid format', () => {
      expect(() => parseDanishAmount('abc')).toThrow('Invalid Danish amount format');
    });
  });

  describe('parseDanishBoolean', () => {
    it('parses "Ja" as true', () => {
      expect(parseDanishBoolean('Ja')).toBe(true);
      expect(parseDanishBoolean('ja')).toBe(true);
      expect(parseDanishBoolean(' Ja ')).toBe(true);
    });

    it('parses "Nej" as false', () => {
      expect(parseDanishBoolean('Nej')).toBe(false);
      expect(parseDanishBoolean('nej')).toBe(false);
    });

    it('parses other values as false', () => {
      expect(parseDanishBoolean('')).toBe(false);
      expect(parseDanishBoolean('yes')).toBe(false);
    });
  });

  describe('parseCsvContent', () => {
    const sampleCsv = `"Dato";"Kategori";"Underkategori";"Tekst";"Beløb";"Saldo";"Status";"Afstemt"
"02.01.2025";"Øvrige udgifter";"Internet";"Ewii A/S";"-2.466,79";"-13.943,78";"Udført";"Ja"
"02.01.2025";"Ukategoriseret";"Ukategoriseret";"Lommepenge";"3.000,00";"-10.943,78";"Udført";"Ja"
"03.01.2025";"Transport";"Brændstof";"Tesla Inc.";"-40,48";"-11.971,26";"Udført";"Nej"`;

    it('parses header and data rows', () => {
      const transactions = parseCsvContent(sampleCsv);
      expect(transactions).toHaveLength(3);
    });

    it('parses first transaction correctly', () => {
      const transactions = parseCsvContent(sampleCsv);
      const first = transactions[0];

      expect(first.date).toBe('2025-01-02');
      expect(first.category).toBe('Øvrige udgifter');
      expect(first.subcategory).toBe('Internet');
      expect(first.description).toBe('Ewii A/S');
      expect(first.amount).toBe(-2466.79);
      expect(first.balance).toBe(-13943.78);
      expect(first.status).toBe('Udført');
      expect(first.reconciled).toBe(true);
    });

    it('parses positive amounts correctly', () => {
      const transactions = parseCsvContent(sampleCsv);
      const second = transactions[1];

      expect(second.amount).toBe(3000.00);
      expect(second.category).toBe('Ukategoriseret');
    });

    it('parses reconciled=false correctly', () => {
      const transactions = parseCsvContent(sampleCsv);
      const third = transactions[2];

      expect(third.reconciled).toBe(false);
    });

    it('handles Danish characters (æ, ø, å)', () => {
      const transactions = parseCsvContent(sampleCsv);
      
      // Check for Ø (uppercase) in category
      expect(transactions[0].category).toContain('Ø');
      expect(transactions[0].category).toBe('Øvrige udgifter');
      
      // Check for æ in subcategory
      expect(transactions[2].subcategory).toContain('æ');
      expect(transactions[2].subcategory).toBe('Brændstof');
    });

    it('throws on empty content', () => {
      expect(() => parseCsvContent('')).toThrow('must contain a header row');
    });

    it('throws on missing columns', () => {
      const invalidCsv = `"Dato";"Kategori";"Tekst"
"02.01.2025";"Test";"Description"`;
      
      expect(() => parseCsvContent(invalidCsv)).toThrow('Missing required column');
    });

    it('handles Windows line endings (CRLF)', () => {
      const crlfCsv = '"Dato";"Kategori";"Underkategori";"Tekst";"Beløb";"Saldo";"Status";"Afstemt"\r\n"02.01.2025";"Test";"Sub";"Desc";"-100,00";"-100,00";"Done";"Ja"';
      
      const transactions = parseCsvContent(crlfCsv);
      expect(transactions).toHaveLength(1);
    });
  });

  describe('parseCsvFile - Example CSV', () => {
    const exampleCsvPath = path.join(process.cwd(), 'dev-docs', 'example-import-file-2025-2026.csv');

    it('parses the example CSV file without errors', () => {
      const transactions = parseCsvFile(exampleCsvPath);
      expect(transactions.length).toBeGreaterThan(0);
    });

    it('parses all 267 transactions from example file', () => {
      const transactions = parseCsvFile(exampleCsvPath);
      expect(transactions).toHaveLength(267);
    });

    it('spot check: first transaction', () => {
      const transactions = parseCsvFile(exampleCsvPath);
      const first = transactions[0];

      expect(first.date).toBe('2025-01-02');
      expect(first.category).toBe('Øvrige udgifter');
      expect(first.subcategory).toBe('Internet');
      expect(first.description).toBe('Ewii A/S');
      expect(first.amount).toBe(-2466.79);
    });

    it('spot check: transaction with positive amount (income)', () => {
      const transactions = parseCsvFile(exampleCsvPath);
      const income = transactions.find(t => t.description === 'Lommepenge');
      
      expect(income).toBeDefined();
      expect(income!.amount).toBe(3000.00);
      expect(income!.category).toBe('Ukategoriseret');
    });

    it('spot check: transaction with Danish characters', () => {
      const transactions = parseCsvFile(exampleCsvPath);
      
      // Find a transaction with "Brændstof" subcategory
      const fuelTransaction = transactions.find(t => t.subcategory === 'Brændstof');
      expect(fuelTransaction).toBeDefined();
      expect(fuelTransaction!.category).toBe('Transport');
      
      // Find "Børne- og Ungeydelse" (contains ø)
      const childBenefit = transactions.find(t => t.description === 'Børne- og Ungeydelse');
      expect(childBenefit).toBeDefined();
      expect(childBenefit!.subcategory).toBe('Børnefamilieydelse');
    });

    it('spot check: transaction with special characters in description', () => {
      const transactions = parseCsvFile(exampleCsvPath);
      
      // Find transaction with backslashes in description (location info)
      const teslaTransaction = transactions.find(t => 
        t.description.includes('Tesla') && t.description.includes('Hilleroed')
      );
      expect(teslaTransaction).toBeDefined();
    });

    it('spot check: transaction statuses', () => {
      const transactions = parseCsvFile(exampleCsvPath);
      
      // All should have "Udført" status (completed)
      const completedCount = transactions.filter(t => t.status === 'Udført').length;
      expect(completedCount).toBeGreaterThan(0);
    });

    it('validates date range is reasonable', () => {
      const transactions = parseCsvFile(exampleCsvPath);
      
      for (const t of transactions) {
        const year = parseInt(t.date.split('-')[0]);
        expect(year).toBeGreaterThanOrEqual(2025);
        expect(year).toBeLessThanOrEqual(2026);
      }
    });

    it('handles categories with trailing whitespace (from original CSV)', () => {
      const transactions = parseCsvFile(exampleCsvPath);
      
      // Categories in the CSV have trailing whitespace - parser should trim them
      for (const t of transactions) {
        expect(t.category).toBe(t.category.trim());
        expect(t.subcategory).toBe(t.subcategory.trim());
      }
    });
  });
});

