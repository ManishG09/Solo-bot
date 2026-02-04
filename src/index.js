const { bootstrap } = require('./app/bootstrap');
const logger = require('./utils/logger');

process.on('unhandledRejection', (error) => {
    logger.error('Unhandled rejection: %s', error?.stack || error);
});

process.on('uncaughtException', (error) => {
    logger.error('Uncaught exception: %s', error?.stack || error);
    process.exit(1);
});

bootstrap().catch((error) => {
    logger.error('Bootstrap failed: %s', error?.stack || error);
    process.exit(1);
});
