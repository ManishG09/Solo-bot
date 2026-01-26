const { checkRegistration } = require('../utils/validators');

module.exports = {
    name: 'profile',
    async execute(ctx) {
        if (!await checkRegistration(ctx)) return;

        // TODO: Implement profile logic
    }
};
