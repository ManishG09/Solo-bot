const mongoose = require('mongoose');
const config = require('./index');
const dns = require('dns');

// Force Node.js to use Google DNS for this process to bypass SRV resolution errors
dns.setServers(['8.8.8.8', '8.8.4.4']);

/**
 * MongoDB Connection Handler
 */
const connectDB = async () => {
    try {
        if (!config.mongoUri) {
            console.error('❌ Error: MONGODB_URI is missing from your environment!');
            console.error('👉 Make sure you have a .env file in the root directory with MONGODB_URI=your_atlas_uri');
            process.exit(1);
        }

        await mongoose.connect(config.mongoUri, {
            dbName: config.dbName
        });

        console.log(`✅ Database connected successfully to: ${config.dbName}`);
    } catch (error) {
        console.error('❌ Critical Error: Could not reach Atlas');
        console.error(`Reason: ${error.message}`);

        if (error.message.includes('querySrv ECONNREFUSED')) {
            console.error('\n🛠️ TROUBLESHOOTING: DNS Resolution Failure');
            console.error('It looks like your network/ISP is blocking MongoDB SRV records.');
            console.error('1. Try changing your DNS (e.g., to Google 8.8.8.8 or Cloudflare 1.1.1.1).');
            console.error('2. OR use the "Standard Connection String" (non-srv) from your Atlas dashboard.');
            console.error('3. Check if a VPN or Firewall is blocking port 27017.');
        }

        // Detailed safe diagnostic
        const uri = config.mongoUri || '';
        console.error(`\n👉 URI Length: ${uri.length}`);
        console.error(`👉 URI Prefix: ${uri.substring(0, 15)}...`);
        console.error(`👉 Contains '@': ${uri.includes('@')}`);

        if (uri.includes('@')) {
            try {
                const host = uri.split('@').pop().split('/')[0];
                console.error(`👉 Target Host: ${host}`);
            } catch (e) {
                console.error(`👉 Target Host: Parsing failed`);
            }
        } else {
            console.error(`👉 Target Host: Local/Native (No '@' detected)`);
        }

        process.exit(1);
    }
};

// Graceful Shutdown
process.on('SIGINT', async () => {
    await mongoose.connection.close();
    console.log('\n🛑 MongoDB connection closed due to bot shutdown.');
    process.exit(0);
});

module.exports = { connectDB };
