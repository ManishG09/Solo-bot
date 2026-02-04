const mongoose = require('mongoose');

// Mock mongoose to avoid actual DB connection in unit tests
describe('User Model Schema', () => {
    let User;

    beforeAll(() => {
        // Clear module cache and reload
        jest.resetModules();
        User = require('../../src/models/User');
    });

    it('should have rank field defaulting to F', () => {
        const schema = User.schema.obj;
        expect(schema.rank.default).toBe('F');
        expect(schema.rank.enum).toContain('F');
    });

    it('should have shadowFragments field defaulting to 0', () => {
        const schema = User.schema.obj;
        expect(schema.shadowFragments).toBeDefined();
        expect(schema.shadowFragments.default).toBe(0);
    });

    it('should have associationRank field defaulting to F', () => {
        const schema = User.schema.obj;
        expect(schema.associationRank.default).toBe('F');
        expect(schema.associationRank.enum).toContain('F');
    });
});
