const fs = require('fs');
const path = require('path');
const { createLogger, format, transports } = require('winston');

const LOG_DIR = path.join(__dirname, '..', '..', 'logs');

if (!fs.existsSync(LOG_DIR)) {
    try {
        fs.mkdirSync(LOG_DIR, { recursive: true });
    } catch (e) {
        // If we can't create log dir, fall back to console-only
    }
}

const logger = createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: format.combine(
        format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        format.errors({ stack: true }),
        format.splat(),
        format.json()
    ),
    transports: [
        new transports.Console({
            format: format.combine(
                format.colorize(),
                format.timestamp({ format: 'HH:mm:ss' }),
                format.printf(({ timestamp, level, message, ...meta }) => {
                    const metaText = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
                    return `${timestamp} ${level}: ${message}${metaText}`;
                })
            )
        })
    ]
});

// File transports are optional; only attach if log directory exists
if (fs.existsSync(LOG_DIR)) {
    logger.add(new transports.File({ filename: path.join(LOG_DIR, 'app.log') }));
    logger.add(new transports.File({ filename: path.join(LOG_DIR, 'error.log'), level: 'error' }));
}

module.exports = logger;
