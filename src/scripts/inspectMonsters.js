const { connectDB } = require('../config/database');
const Monster = require('../models/Monster');

async function inspect() {
    await connectDB();
    const monsters = await Monster.find();
    console.log(`Found ${monsters.length} monsters.`);
    if (monsters.length > 0) {
        console.log("First Monster:", JSON.stringify(monsters[0], null, 2));
    }
    process.exit(0);
}

inspect();
