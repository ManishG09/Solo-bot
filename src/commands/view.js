const hunterCommand = require('./hunter');

module.exports = {
    name: 'view',
    description: 'View a hunter by inventory index (alias for /hunter view)',
    async execute(ctx) {
        const isInteraction = ctx.isInteraction;

        if (!isInteraction) {
            const args = Array.isArray(ctx.args) ? ctx.args : [];
            ctx.args = ['view', ...args];
        } else if (ctx.input?.options) {
            ctx.input.options.getSubcommand = () => 'view';
        }

        return hunterCommand.execute(ctx);
    }
};
