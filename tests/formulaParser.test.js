/**
 * Unit Tests for FormulaParser
 * Tests safe formula parsing without eval()
 */

const formulaParser = require('../src/utils/formulaParser');

describe('FormulaParser', () => {
    describe('Basic Arithmetic', () => {
        test('should handle simple addition', () => {
            const result = formulaParser.parse('2 + 3', {});
            expect(result).toBe(5);
        });

        test('should handle simple subtraction', () => {
            const result = formulaParser.parse('10 - 4', {});
            expect(result).toBe(6);
        });

        test('should handle simple multiplication', () => {
            const result = formulaParser.parse('5 * 6', {});
            expect(result).toBe(30);
        });

        test('should handle simple division', () => {
            const result = formulaParser.parse('20 / 4', {});
            expect(result).toBe(5);
        });

        test('should handle decimal numbers', () => {
            const result = formulaParser.parse('3.5 * 2', {});
            expect(result).toBe(7);
        });

        test('should respect operator precedence', () => {
            const result = formulaParser.parse('2 + 3 * 4', {});
            expect(result).toBe(14); // Not 20
        });

        test('should handle parentheses', () => {
            const result = formulaParser.parse('(2 + 3) * 4', {});
            expect(result).toBe(20);
        });

        test('should handle nested parentheses', () => {
            const result = formulaParser.parse('((2 + 3) * 4) - 5', {});
            expect(result).toBe(15);
        });

        test('should handle complex expression', () => {
            const result = formulaParser.parse('10 + 5 * 2 - 3 / 3', {});
            expect(result).toBe(19); // 10 + 10 - 1
        });
    });

    describe('Variable Substitution', () => {
        test('should substitute single variable', () => {
            const result = formulaParser.parse('str * 2', { str: 10 });
            expect(result).toBe(20);
        });

        test('should substitute multiple variables', () => {
            const result = formulaParser.parse('str + agi', { str: 10, agi: 15 });
            expect(result).toBe(25);
        });

        test('should handle skill damage formula', () => {
            const formula = 'agi * 3.5 + str * 2.0 + per * 1.8';
            const variables = { agi: 20, str: 15, per: 10 };
            const result = formulaParser.parse(formula, variables);
            expect(result).toBe(20 * 3.5 + 15 * 2.0 + 10 * 1.8); // 118
        });

        test('should handle case-insensitive variables', () => {
            const result = formulaParser.parse('STR * 2 + AGI * 3', { str: 10, agi: 5 });
            expect(result).toBe(35);
        });

        test('should handle mixed case variables', () => {
            const result = formulaParser.parse('maxHp / 2', { maxhp: 100 });
            expect(result).toBe(50);
        });

        test('should handle all allowed variables', () => {
            const formula = 'str + vit + agi + int + per';
            const variables = { str: 10, vit: 12, agi: 15, int: 8, per: 9 };
            const result = formulaParser.parse(formula, variables);
            expect(result).toBe(54);
        });
    });

    describe('Edge Cases', () => {
        test('should handle division by zero', () => {
            const result = formulaParser.parse('10 / 0', {});
            expect(result).toBe(0); // Returns 0 for invalid formulas
        });

        test('should handle empty formula', () => {
            const result = formulaParser.parse('', {});
            expect(result).toBe(0);
        });

        test('should handle whitespace-only formula', () => {
            const result = formulaParser.parse('   ', {});
            expect(result).toBe(0);
        });

        test('should handle unary minus', () => {
            const result = formulaParser.parse('-5 + 10', {});
            expect(result).toBe(5);
        });

        test('should handle unary minus with variables', () => {
            const result = formulaParser.parse('-str + agi', { str: 10, agi: 20 });
            expect(result).toBe(10);
        });

        test('should handle unary minus in parentheses', () => {
            const result = formulaParser.parse('(-5) * 2', {});
            expect(result).toBe(-10);
        });

        test('should handle zero result', () => {
            const result = formulaParser.parse('0', {});
            expect(result).toBe(0);
        });

        test('should handle missing variable', () => {
            const result = formulaParser.parse('str + agi', { str: 10 });
            expect(result).toBe(0); // Returns 0 for invalid formulas
        });

        test('should handle null variable value', () => {
            const result = formulaParser.parse('str * 2', { str: null });
            expect(result).toBe(0);
        });

        test('should handle undefined variable value', () => {
            const result = formulaParser.parse('str * 2', { str: undefined });
            expect(result).toBe(0);
        });

        test('should handle NaN variable value', () => {
            const result = formulaParser.parse('str * 2', { str: NaN });
            expect(result).toBe(0);
        });

        test('should handle very large numbers', () => {
            const result = formulaParser.parse('1000000 * 1000000', {});
            expect(result).toBe(1000000000000);
        });

        test('should handle very small decimal', () => {
            const result = formulaParser.parse('0.001 * 1000', {});
            expect(result).toBe(1);
        });
    });

    describe('Security - Malicious Input', () => {
        test('should reject function calls', () => {
            const result = formulaParser.parse('console.log(1)', {});
            expect(result).toBe(0);
        });

        test('should reject eval attempts', () => {
            const result = formulaParser.parse('eval("1+1")', {});
            expect(result).toBe(0);
        });

        test('should reject require statements', () => {
            const result = formulaParser.parse('require("fs")', {});
            expect(result).toBe(0);
        });

        test('should reject property access', () => {
            const result = formulaParser.parse('process.exit', {});
            expect(result).toBe(0);
        });

        test('should reject array literals', () => {
            const result = formulaParser.parse('[1,2,3]', {});
            expect(result).toBe(0);
        });

        test('should reject object literals', () => {
            const result = formulaParser.parse('{a:1}', {});
            expect(result).toBe(0);
        });

        test('should reject semicolons', () => {
            const result = formulaParser.parse('1; 2', {});
            expect(result).toBe(0);
        });

        test('should reject assignment operators', () => {
            const result = formulaParser.parse('str = 10', { str: 5 });
            expect(result).toBe(0);
        });

        test('should reject comparison operators', () => {
            const result = formulaParser.parse('str > 10', { str: 5 });
            expect(result).toBe(0);
        });

        test('should reject logical operators', () => {
            const result = formulaParser.parse('str && agi', { str: 5, agi: 10 });
            expect(result).toBe(0);
        });

        test('should reject unknown variables', () => {
            const result = formulaParser.parse('unknownVar * 2', {});
            expect(result).toBe(0);
        });

        test('should reject SQL-like syntax', () => {
            const result = formulaParser.parse('SELECT * FROM users', {});
            expect(result).toBe(0);
        });

        test('should reject template literals', () => {
            const result = formulaParser.parse('`${str}`', { str: 10 });
            expect(result).toBe(0);
        });
    });

    describe('Error Handling', () => {
        test('should handle unbalanced parentheses (too many opening)', () => {
            const result = formulaParser.parse('((2 + 3)', {});
            expect(result).toBe(0);
        });

        test('should handle unbalanced parentheses (too many closing)', () => {
            const result = formulaParser.parse('(2 + 3))', {});
            expect(result).toBe(0);
        });

        test('should handle operator at end', () => {
            const result = formulaParser.parse('5 + 3 *', {});
            expect(result).toBe(0);
        });

        test('should handle multiple operators in sequence', () => {
            const result = formulaParser.parse('5 ++ 3', {});
            expect(result).toBe(0);
        });

        test('should handle invalid number format', () => {
            const result = formulaParser.parse('5.5.5 + 3', {});
            expect(result).toBe(0);
        });

        test('should handle division resulting in infinity', () => {
            const result = formulaParser.parse('1 / 0', {});
            expect(result).toBe(0);
        });

        test('should handle non-string input gracefully', () => {
            const result = formulaParser.parse(null, {});
            expect(result).toBe(0);
        });
    });

    describe('Formula Validation', () => {
        test('should validate correct formula', () => {
            const validation = formulaParser.validate('str * 2 + agi * 3');
            expect(validation.valid).toBe(true);
            expect(validation.error).toBe(null);
        });

        test('should invalidate formula with unknown variable', () => {
            const validation = formulaParser.validate('unknownVar * 2');
            expect(validation.valid).toBe(false);
            expect(validation.error).toContain('Unknown variable');
        });

        test('should invalidate formula with invalid character', () => {
            const validation = formulaParser.validate('str @ 2');
            expect(validation.valid).toBe(false);
            expect(validation.error).toContain('Invalid character');
        });

        test('should invalidate unbalanced parentheses', () => {
            const validation = formulaParser.validate('(str + agi');
            expect(validation.valid).toBe(false);
            expect(validation.error).toContain('parentheses');
        });

        test('should invalidate empty formula', () => {
            const validation = formulaParser.validate('');
            expect(validation.valid).toBe(false);
            expect(validation.error).toContain('Empty formula');
        });
    });

    describe('Real Game Formulas', () => {
        test('should calculate Shadow Dash damage', () => {
            const formula = 'AGI * 3.5 + STR * 2.0 + PER * 1.8';
            const variables = { agi: 25, str: 18, per: 12 };
            const result = formulaParser.parse(formula, variables);
            const expected = 25 * 3.5 + 18 * 2.0 + 12 * 1.8; // 125.1
            expect(result).toBe(expected);
        });

        test('should calculate Sword Dance damage', () => {
            const formula = 'STR * 2.2 + AGI * 2.5 + PER * 1.5';
            const variables = { str: 30, agi: 22, per: 15 };
            const result = formulaParser.parse(formula, variables);
            const expected = 30 * 2.2 + 22 * 2.5 + 15 * 1.5; // 144.5
            expect(result).toBe(expected);
        });

        test('should calculate Fireball damage', () => {
            const formula = 'INT * 4.0 + STR * 0.5';
            const variables = { int: 35, str: 10 };
            const result = formulaParser.parse(formula, variables);
            const expected = 35 * 4.0 + 10 * 0.5; // 145
            expect(result).toBe(expected);
        });

        test('should handle complex formula with parentheses', () => {
            const formula = '(STR + AGI) * 2.5 + INT * 1.2';
            const variables = { str: 20, agi: 25, int: 15 };
            const result = formulaParser.parse(formula, variables);
            const expected = (20 + 25) * 2.5 + 15 * 1.2; // 130.5
            expect(result).toBe(expected);
        });

        test('should handle HP-based formula', () => {
            const formula = 'maxHp * 0.15 + VIT * 2.0';
            const variables = { maxhp: 500, vit: 40 };
            const result = formulaParser.parse(formula, variables);
            const expected = 500 * 0.15 + 40 * 2.0; // 155
            expect(result).toBe(expected);
        });
    });

    describe('Performance', () => {
        test('should handle very long formula', () => {
            const formula = 'str + vit + agi + int + per + str + vit + agi + int + per + str + vit + agi + int + per';
            const variables = { str: 10, vit: 10, agi: 10, int: 10, per: 10 };
            const result = formulaParser.parse(formula, variables);
            expect(result).toBe(150); // 10 * 15
        });

        test('should handle deeply nested parentheses', () => {
            const formula = '((((str + agi) * 2) + int) * 1.5)';
            const variables = { str: 10, agi: 15, int: 20 };
            const result = formulaParser.parse(formula, variables);
            const expected = ((((10 + 15) * 2) + 20) * 1.5); // 105
            expect(result).toBe(expected);
        });

        test('should parse formula in reasonable time', () => {
            const formula = 'agi * 3.5 + str * 2.0 + per * 1.8 + int * 1.2 + vit * 0.5';
            const variables = { agi: 25, str: 18, per: 12, int: 15, vit: 20 };

            const start = Date.now();
            for (let i = 0; i < 1000; i++) {
                formulaParser.parse(formula, variables);
            }
            const elapsed = Date.now() - start;

            expect(elapsed).toBeLessThan(1000); // Should parse 1000 formulas in < 1 second
        });
    });
});

