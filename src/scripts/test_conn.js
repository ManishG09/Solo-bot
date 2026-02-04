const mongoose = require('mongoose');
const path = require('path');
const dns = require('dns');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

dns.setServers(['8.8.8.8', '8.8.4.4']);

async function testConn() {
    console.log('Testing connection...');
    try {
        await mongoose.connect(process.env.MONGODB_URI, {
            connectTimeoutMS: 30000,
            serverSelectionTimeoutMS: 30000
        });
        console.log('Connected!');
        process.exit(0);
    } catch (e) {
        console.error('Failed:', e);
        process.exit(1);
    }
}
testConn();
