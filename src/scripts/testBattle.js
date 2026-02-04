const { simulateBattle } = require('../services/battleService');

const forestWolf = {
    name: "Forest Wolf",
    type: "Nature",
    maxHp: 100,
    attack: 15,
    defense: 5,
    speed: 18,
    specialPower: 20,
    specialAbility: {
        name: "Pack Tactics",
        procRate: 0.20,
        damageMultiplier: 2.0,
        spCost: 15
    }
};

const goblin = {
    name: "Goblin",
    type: "Nature",
    maxHp: 80,
    attack: 12,
    defense: 3,
    speed: 15,
    specialPower: 18,
    specialAbility: {
        name: "Savage Strike",
        procRate: 0.15,
        damageMultiplier: 2.0,
        spCost: 12
    }
};

console.log("=== ⚔️ STARTING BATTLE SIMULATION ⚔️ ===");
console.log(`Hunter: ${forestWolf.name} (Nature) - HP: ${forestWolf.maxHp}, ATK: ${forestWolf.attack}, DEF: ${forestWolf.defense}, SPD: ${forestWolf.speed}`);
console.log(`Monster: ${goblin.name} (Nature) - HP: ${goblin.maxHp}, ATK: ${goblin.attack}, DEF: ${goblin.defense}, SPD: ${goblin.speed}`);
console.log("-------------------------------------------\n");

const result = simulateBattle(forestWolf, goblin);

result.log.forEach(turnData => {
    console.log(`[Turn ${turnData.turn}]`);
    turnData.actions.forEach(action => {
        let message = `• ${action.attacker} attacked for ${action.damage} damage.`;
        if (action.dodged) message = `• ${action.attacker} attacked, but it was DODGED! 💨`;
        if (action.special) message = `• ${action.attacker} triggered SPECIAL! 💥 for ${action.damage} damage.`;

        console.log(message);
        console.log(`  Target HP Remaining: ${action.defenderHp}`);
    });
    console.log("");
});

console.log("-------------------------------------------");
console.log(`🏆 WINNER: ${result.winner.toUpperCase()}`);
console.log("Final Stats:");
console.log(`Forest Wolf: HP ${result.finalStats.hunter.hp}, SP ${result.finalStats.hunter.sp}`);
console.log(`Goblin: HP ${result.finalStats.monster.hp}, SP ${result.finalStats.monster.sp}`);
console.log("=== 🏁 BATTLE SIMULATION ENDED 🏁 ===");
