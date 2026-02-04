const { connectDB } = require('../config/database');
const User = require('../models/User');

async function inspect() {
    await connectDB();
    // Fetch any user
    const user = await User.findOne();
    if (user) {
        console.log("User Found:", user.username);
        console.log("Level:", user.level);
        console.log("Stats:", user.stats);
        if (user.hunters.length > 0) {
            console.log("First Hunter:", JSON.stringify(user.hunters[0], null, 2));
        } else {
            console.log("No hunters.");
        }

    } else {
        console.log("No users found.");
    }
    process.exit(0);
}

inspect();
