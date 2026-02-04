const mongoose = require('mongoose');
const User = require('../src/models/User');
const Shadow = require('../src/models/Shadow');
require('dotenv').config();

async function testShadowSync() {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to DB');

    const testUserId = 'test_user_shadow_sync';

    // Cleanup
    await User.deleteOne({ userId: testUserId });
    await Shadow.deleteMany({ ownerId: testUserId });

    const user = new User({
        userId: testUserId,
        username: 'ShadowTest',
        level: 10,
        stats: { intelligence: 100 }
    });
    await user.save();

    console.log('User created');

    // Simulate extraction trigger
    const NecromancyService = require('../src/services/necromancyService');
    user.lastKilled = {
        mobId: 'gate-E-1',
        name: 'Goblin Chief',
        level: 5,
        timestamp: Date.now(),
        attempts: 3,
        canExtract: true
    };
    await user.save();

    console.log('Simulated boss kill. Attempting extraction...');

    // Override Math.random to guarantee success if needed, but chance should be high
    const result = await NecromancyService.attemptExtraction(user);
    console.log('Extraction Result Success:', result.success);

    if (result.success) {
        const updatedUser = await User.findOne({ userId: testUserId });
        const shadows = await Shadow.find({ ownerId: testUserId });

        console.log('Shadows in collection:', shadows.length);
        console.log('Shadows in User profile:', updatedUser.shadows.length);

        if (shadows.length === 1 && updatedUser.shadows.length === 1) {
            console.log('??? SYNC SUCCESSFUL');
        } else {
            console.log('??? SYNC FAILED');
        }
    } else {
        console.log('Extraction failed (bad luck). Run test again or check chance logic.');
    }

    await mongoose.connection.close();
}

testShadowSync().catch(console.error);


