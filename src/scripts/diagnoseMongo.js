const mongoose = require('mongoose');
const dotenv = require('dotenv');
const dns = require('dns');

dotenv.config();

async function diagnose() {
    console.log('🔍 Starting MongoDB Connectivity Diagnosis...');

    // Check ENV
    const uri = process.env.MONGODB_URI;
    if (!uri) {
        console.error('❌ MONGODB_URI missing from .env');
        return;
    }
    console.log(`✅ URI found (Length: ${uri.length})`);

    // DNS Resolution Check
    const host = uri.split('@').pop().split('/')[0];
    console.log(`🌐 Testing DNS resolution for: ${host}`);

    dns.resolve(host, (err, addresses) => {
        if (err) {
            console.error(`❌ DNS Resolution failed: ${err.message}`);
            console.log('💡 Trying Google DNS...');
            dns.setServers(['8.8.8.8', '8.8.4.4']);
            dns.resolve(host, (err2, addresses2) => {
                if (err2) {
                    console.error(`❌ DNS Resolution still failed: ${err2.message}`);
                } else {
                    console.log(`✅ DNA Resolved with Google DNS: ${addresses2}`);
                }
            });
        } else {
            console.log(`✅ DNS Resolved: ${addresses}`);
        }
    });

    // Connection Check
    try {
        console.log('🔌 Attempting MongoDB connection...');
        await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
        console.log('✅ SUCCESS: Connected to MongoDB!');
        await mongoose.connection.close();
    } catch (err) {
        console.error(`❌ Connection failed: ${err.message}`);
        if (err.message.includes('ETIMEOUT')) {
            console.log('💡 Possible causes: Firewall, IP not whitelisted, or ISP blocking 27017.');
        }
    }
}

diagnose();
