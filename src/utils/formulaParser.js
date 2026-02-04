/**
 * Safe Formula Parser
 * Replaces dangerous eval() with a secure mathematical expression parser.
 *
 * Supports:
 * - Variables: str, vit, agi, int, per, atk, def, hp, speed, maxHp
 * - Operators: +, -, *, /, (, )
 * - Numbers: integers and decimals
 *
 * Security:
 * - No code execution
 * - Validates tokens before parsing
 * - Returns 0 for invalid formulas
 */

class FormulaParser {
    constructor() {
        // Allowed variable names (case-insensitive)
        this.allowedVariables = new Set([
            'str', 'vit', 'agi', 'int', 'per',
            'atk', 'def', 'hp', 'speed', 'maxhp',
            'maxHp' // Allow both forms
        ]);

        // Token types
        this.TOKEN_TYPES = {
            NUMBER: 'NUMBER',
            VARIABLE: 'VARIABLE',
            OPERATOR: 'OPERATOR',
            LPAREN: 'LPAREN',
            RPAREN: 'RPAREN'
        };
    }

    /**
     * Tokenize the formula string
     * @param {string} formula - Formula string (e.g., "AGI * 3.5 + STR * 2.0")
     * @returns {Array} - Array of tokens
     */
    tokenize(formula) {
        const tokens = [];
        let i = 0;
        const input = formula.trim();

        while (i < input.length) {
            const char = input[i];

            // Skip whitespace
            if (/\s/.test(char)) {
                i++;
                continue;
            }

            // Numbers (including decimals)
            if (/\d/.test(char) || (char === '.' && /\d/.test(input[i + 1]))) {
                let num = '';
                while (i < input.length && (/\d/.test(input[i]) || input[i] === '.')) {
                    num += input[i];
                    i++;
                }

                // Validate number format (only one decimal point)
                if ((num.match(/\./g) || []).length > 1) {
                    throw new Error(`Invalid number format: ${num}`);
                }

                tokens.push({ type: this.TOKEN_TYPES.NUMBER, value: parseFloat(num) });
                continue;
            }

            // Variables (letters)
            if (/[a-zA-Z]/.test(char)) {
                let variable = '';
                while (i < input.length && /[a-zA-Z]/.test(input[i])) {
                    variable += input[i];
                    i++;
                }

                // Validate variable name
                const lowerVar = variable.toLowerCase();
                if (!this.allowedVariables.has(lowerVar)) {
                    throw new Error(`Unknown variable: ${variable}`);
                }

                tokens.push({ type: this.TOKEN_TYPES.VARIABLE, value: lowerVar });
                continue;
            }

            // Operators
            if (['+', '-', '*', '/'].includes(char)) {
                tokens.push({ type: this.TOKEN_TYPES.OPERATOR, value: char });
                i++;
                continue;
            }

            // Parentheses
            if (char === '(') {
                tokens.push({ type: this.TOKEN_TYPES.LPAREN, value: '(' });
                i++;
                continue;
            }

            if (char === ')') {
                tokens.push({ type: this.TOKEN_TYPES.RPAREN, value: ')' });
                i++;
                continue;
            }

            // Invalid character
            throw new Error(`Invalid character: ${char}`);
        }

        return tokens;
    }

    /**
     * Validate token sequence
     * @param {Array} tokens - Array of tokens
     */
    validateTokens(tokens) {
        if (tokens.length === 0) {
            throw new Error('Empty formula');
        }

        // Check balanced parentheses
        let parenCount = 0;
        for (const token of tokens) {
            if (token.type === this.TOKEN_TYPES.LPAREN) parenCount++;
            if (token.type === this.TOKEN_TYPES.RPAREN) parenCount--;
            if (parenCount < 0) {
                throw new Error('Unbalanced parentheses');
            }
        }
        if (parenCount !== 0) {
            throw new Error('Unbalanced parentheses');
        }

        // Check for invalid token sequences
        for (let i = 0; i < tokens.length; i++) {
            const token = tokens[i];
            const nextToken = tokens[i + 1];
            const prevToken = tokens[i - 1];

            // Operators can't be at start or end (except - for negation)
            if (token.type === this.TOKEN_TYPES.OPERATOR) {
                if (i === tokens.length - 1) {
                    throw new Error('Formula cannot end with an operator');
                }

                // Check for double operators (except unary minus)
                if (nextToken && nextToken.type === this.TOKEN_TYPES.OPERATOR) {
                    if (!(token.value === '-' || nextToken.value === '-')) {
                        throw new Error('Invalid operator sequence');
                    }
                }
            }
        }
    }

    /**
     * Parse expression using Shunting Yard algorithm
     * Converts infix notation to postfix (RPN)
     * @param {Array} tokens - Array of tokens
     * @returns {Array} - Postfix token array
     */
    toPostfix(tokens) {
        const output = [];
        const operators = [];
        const precedence = { '+': 1, '-': 1, '*': 2, '/': 2 };

        for (let i = 0; i < tokens.length; i++) {
            const token = tokens[i];

            if (token.type === this.TOKEN_TYPES.NUMBER || token.type === this.TOKEN_TYPES.VARIABLE) {
                output.push(token);
            } else if (token.type === this.TOKEN_TYPES.OPERATOR) {
                // Handle unary minus
                const prevToken = tokens[i - 1];
                if (token.value === '-' && (!prevToken || prevToken.type === this.TOKEN_TYPES.LPAREN || prevToken.type === this.TOKEN_TYPES.OPERATOR)) {
                    // Unary minus: push 0 and treat as subtraction
                    output.push({ type: this.TOKEN_TYPES.NUMBER, value: 0 });
                }

                while (
                    operators.length > 0 &&
                    operators[operators.length - 1].type === this.TOKEN_TYPES.OPERATOR &&
                    precedence[operators[operators.length - 1].value] >= precedence[token.value]
                ) {
                    output.push(operators.pop());
                }
                operators.push(token);
            } else if (token.type === this.TOKEN_TYPES.LPAREN) {
                operators.push(token);
            } else if (token.type === this.TOKEN_TYPES.RPAREN) {
                while (operators.length > 0 && operators[operators.length - 1].type !== this.TOKEN_TYPES.LPAREN) {
                    output.push(operators.pop());
                }
                if (operators.length === 0) {
                    throw new Error('Mismatched parentheses');
                }
                operators.pop(); // Remove the '('
            }
        }

        while (operators.length > 0) {
            const op = operators.pop();
            if (op.type === this.TOKEN_TYPES.LPAREN || op.type === this.TOKEN_TYPES.RPAREN) {
                throw new Error('Mismatched parentheses');
            }
            output.push(op);
        }

        return output;
    }

    /**
     * Evaluate postfix expression
     * @param {Array} postfix - Postfix token array
     * @param {Object} variables - Variable values map
     * @returns {number} - Result
     */
    evaluatePostfix(postfix, variables) {
        const stack = [];

        for (const token of postfix) {
            if (token.type === this.TOKEN_TYPES.NUMBER) {
                stack.push(token.value);
            } else if (token.type === this.TOKEN_TYPES.VARIABLE) {
                const value = variables[token.value];
                if (value === undefined || value === null) {
                    throw new Error(`Variable ${token.value} not provided`);
                }
                if (typeof value !== 'number' || isNaN(value)) {
                    throw new Error(`Variable ${token.value} has invalid value: ${value}`);
                }
                stack.push(value);
            } else if (token.type === this.TOKEN_TYPES.OPERATOR) {
                if (stack.length < 2) {
                    throw new Error('Invalid expression');
                }

                const b = stack.pop();
                const a = stack.pop();
                let result;

                switch (token.value) {
                    case '+':
                        result = a + b;
                        break;
                    case '-':
                        result = a - b;
                        break;
                    case '*':
                        result = a * b;
                        break;
                    case '/':
                        if (b === 0) {
                            throw new Error('Division by zero');
                        }
                        result = a / b;
                        break;
                    default:
                        throw new Error(`Unknown operator: ${token.value}`);
                }

                // Check for invalid results
                if (!isFinite(result) || isNaN(result)) {
                    throw new Error('Calculation resulted in invalid number');
                }

                stack.push(result);
            }
        }

        if (stack.length !== 1) {
            throw new Error('Invalid expression');
        }

        return stack[0];
    }

    /**
     * Main parse function
     * @param {string} formula - Formula string
     * @param {Object} variables - Variable values (e.g., { str: 10, agi: 15 })
     * @returns {number} - Calculated result, or 0 if invalid
     */
    parse(formula, variables) {
        try {
            // Normalize variable names to lowercase
            const normalizedVars = {};
            for (const key in variables) {
                normalizedVars[key.toLowerCase()] = variables[key];
            }

            // Tokenize
            const tokens = this.tokenize(formula);

            // Validate
            this.validateTokens(tokens);

            // Convert to postfix
            const postfix = this.toPostfix(tokens);

            // Evaluate
            const result = this.evaluatePostfix(postfix, normalizedVars);

            return result;
        } catch (error) {
            console.error(`[FormulaParser] Error parsing formula "${formula}":`, error.message);
            return 0; // Return 0 for invalid formulas as per requirements
        }
    }

    /**
     * Validate formula syntax without evaluating
     * @param {string} formula - Formula string
     * @returns {Object} - { valid: boolean, error: string|null }
     */
    validate(formula) {
        try {
            const tokens = this.tokenize(formula);
            this.validateTokens(tokens);
            this.toPostfix(tokens);
            return { valid: true, error: null };
        } catch (error) {
            return { valid: false, error: error.message };
        }
    }
}

// Export singleton instance
module.exports = new FormulaParser();
