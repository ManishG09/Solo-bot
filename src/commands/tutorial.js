const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const User = require('../models/User');
const CONSTANTS = require('../utils/constants');
const {
    advanceTutorialStep,
    awardTrainingRewards,
    createTrainingEnemy,
    attemptArise,
    getExaminerDialogue,
    getRankStars,
    STEPS
} = require('../services/tutorialService');
const { getStarterHunterForClass } = require('../services/userService');
const {
    createHQArrivalEmbed,
    createAwakeningTestEmbed,
    createClassSelectEmbed,
    createLicenseRevealEmbed,
    createExaminerReactionEmbed,
    createTrainingPrepEmbed,
    createTrainingVictoryEmbed,
    createSystemAwakeningEmbed,
    createSystemExplanationEmbed,
    createArisePromptEmbed,
    createAriseSuccessEmbed,
    createAriseFailureEmbed,
    createTutorialCompleteEmbed,
    createErrorEmbed
} = require('../utils/embedBuilder');

/**
 * Tutorial Handler
 * Handles all tutorial button interactions for Steps 2-9
 */

module.exports = {
    name: 'tutorial',
    description: 'Internal tutorial handler',
    execute: async (ctx) => { }, // Not used as a direct command

    /**
     * Main button handler for tutorial progression
     */
    async handleButton(interaction, customId, dbUser) {
        try {
            // Step 1 -> Step 2: Go to Association
            if (customId === 'tutorial_go_association') {
                return await this.handleGoToAssociation(interaction, dbUser);
            }

            // Step 2 -> Step 3: Enter Testing Room
            if (customId === 'tutorial_enter_testing') {
                return await this.handleEnterTesting(interaction, dbUser);
            }

            // Step 3 -> Step 3b: View Results (show class selection)
            if (customId === 'tutorial_view_results') {
                return await this.handleViewResults(interaction, dbUser);
            }

            // Step 3b: Class Selection
            if (customId.startsWith('tutorial_class_')) {
                return await this.handleClassSelect(interaction, customId, dbUser);
            }

            // Step 4 -> Step 5: Proceed to Training
            if (customId === 'tutorial_proceed_training') {
                return await this.handleProceedTraining(interaction, dbUser);
            }

            // Step 5: Start Training Combat
            if (customId === 'tutorial_start_combat') {
                return await this.handleStartCombat(interaction, dbUser);
            }

            // Step 5 -> Step 6: View Gates (after training)
            if (customId === 'tutorial_view_gates') {
                return await this.handleViewGates(interaction, dbUser);
            }

            // Step 5b: Claim training rewards
            if (customId === 'tutorial_claim_rewards') {
                return await this.handleClaimRewards(interaction, dbUser);
            }

            // Step 7: System Awakening
            if (customId === 'tutorial_what_system') {
                return await this.handleWhatSystem(interaction, dbUser);
            }

            if (customId === 'tutorial_accept_power') {
                return await this.handleAcceptPower(interaction, dbUser);
            }

            // Step 8: Arise
            if (customId === 'tutorial_arise') {
                return await this.handleArise(interaction, dbUser);
            }

            if (customId === 'tutorial_do_arise') {
                return await this.handleDoArise(interaction, dbUser);
            }

            if (customId === 'tutorial_refuse_arise') {
                return await this.handleRefuseArise(interaction, dbUser);
            }

            // Step 9: Begin Journey
            if (customId === 'tutorial_begin_journey') {
                return await this.handleBeginJourney(interaction, dbUser);
            }

            return null;
        } catch (error) {
            console.error('Tutorial button error:', error);
            throw error;
        }
    },

    /**
     * Step 1 -> Step 2: User goes to Hunter Association
     */
    async handleGoToAssociation(interaction, dbUser) {
        await advanceTutorialStep(dbUser.userId, STEPS.ARRIVED_HQ);

        const hqEmbed = createHQArrivalEmbed();
        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('tutorial_enter_testing')
                    .setLabel('🚪 ENTER TESTING ROOM')
                    .setStyle(ButtonStyle.Primary)
            );

        await interaction.update({
            embeds: [hqEmbed],
            components: [buttons]
        });
    },

    /**
     * Step 2 -> Step 3: Enter testing room, start awakening test
     */
    async handleEnterTesting(interaction, dbUser) {
        const testEmbed = createAwakeningTestEmbed();
        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('tutorial_view_results')
                    .setLabel('📋 VIEW RESULTS')
                    .setStyle(ButtonStyle.Primary)
            );

        await interaction.update({
            embeds: [testEmbed],
            components: [buttons]
        });
    },

    /**
     * Step 3 -> Step 3b: View results, show class selection
     */
    async handleViewResults(interaction, dbUser) {
        await advanceTutorialStep(dbUser.userId, STEPS.CLASS_SELECT);

        const classEmbed = createClassSelectEmbed();
        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('tutorial_class_Mage')
                    .setLabel('🔮 MAGE')
                    .setStyle(ButtonStyle.Primary),
                new ButtonBuilder()
                    .setCustomId('tutorial_class_Assassin')
                    .setLabel('🗡️ ASSASSIN')
                    .setStyle(ButtonStyle.Danger),
                new ButtonBuilder()
                    .setCustomId('tutorial_class_Tank')
                    .setLabel('🛡️ TANK')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId('tutorial_class_Fighter')
                    .setLabel('⚔️ FIGHTER')
                    .setStyle(ButtonStyle.Success)
            );

        await interaction.update({
            embeds: [classEmbed],
            components: [buttons]
        });
    },

    /**
     * Step 3b -> Step 4: Class selected, roll rank, show license
     */
    async handleClassSelect(interaction, customId, dbUser) {
        const className = customId.replace('tutorial_class_', '');

        // Everyone starts at F-rank
        const rank = 'F';
        const stars = getRankStars(rank);

        // Get class-based starter hunter
        const hunterTemplate = await getStarterHunterForClass(className);

        // Update user with class and rank
        const user = await User.findOne({ userId: dbUser.userId });
        if (!user) throw new Error('User not found during class selection');

        user.rank = rank;
        user.hunterClass = className;
        user.associationRank = rank;

        // Create the starter hunter
        const starterHunter = {
            hunterId: hunterTemplate.hunterId || Date.now(),
            name: hunterTemplate.name || 'Starter Hunter',
            rarity: hunterTemplate.rarity || 'Common',
            type: hunterTemplate.type || 'Nature',
            emoji: hunterTemplate.emoji || '👤',
            level: 1,
            xp: 0,
            maxHp: hunterTemplate.baseHp || 100,
            attack: hunterTemplate.baseAtk || 15,
            defense: hunterTemplate.baseDef || 5,
            speed: hunterTemplate.baseSpeed || 15,
            specialPower: hunterTemplate.baseSpecialPower || 20,
            specialAbility: hunterTemplate.specialAbility ? { ...hunterTemplate.specialAbility } : null,
            passive: hunterTemplate.passive ? { ...hunterTemplate.passive } : null,
            acquiredAt: new Date()
        };

        // Set active hunter
        user.activeHunterId = starterHunter.hunterId;
        user.hunters = [starterHunter];

        // Award starter pack (internally modifies user object)
        const starterPack = CONSTANTS.TUTORIAL.STARTER_PACK;
        user.gold += starterPack.GOLD;
        user.gateKeys += starterPack.GATE_KEYS;
        user.licenseIssuedAt = new Date();

        // Advance step
        user.tutorialStep = STEPS.RANK_REVEALED;

        // SINGLE SAVE
        await user.save();

        // Show examiner reaction first
        const dialogue = getExaminerDialogue(rank);
        const examinerEmbed = createExaminerReactionEmbed(rank, dialogue);

        const continueButton = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('tutorial_proceed_training')
                    .setLabel('📜 VIEW LICENSE')
                    .setStyle(ButtonStyle.Primary)
            );

        await interaction.update({
            embeds: [examinerEmbed],
            components: [continueButton]
        });
    },

    /**
     * Step 4 -> Step 5: Show license and proceed to training
     */
    async handleProceedTraining(interaction, dbUser) {
        // Reload user to get latest data
        const user = await User.findOne({ userId: dbUser.userId });
        const hunter = user.hunters[0];
        const stars = getRankStars(user.associationRank);

        const licenseEmbed = createLicenseRevealEmbed(
            interaction.user.username,
            user.associationRank,
            user.hunterClass,
            stars,
            hunter
        );

        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('tutorial_start_combat')
                    .setLabel('⚔️ PROCEED TO TRAINING')
                    .setStyle(ButtonStyle.Primary)
            );

        await interaction.update({
            embeds: [licenseEmbed],
            components: [buttons]
        });
    },

    /**
     * Step 5: Start training combat
     */
    async handleStartCombat(interaction, dbUser) {
        const user = await User.findOne({ userId: dbUser.userId });
        const hunter = user.hunters[0];
        const enemy = createTrainingEnemy();

        const prepEmbed = createTrainingPrepEmbed(hunter, enemy);
        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('tutorial_view_gates')
                    .setLabel('⚔️ FIGHT!')
                    .setStyle(ButtonStyle.Danger)
            );

        await interaction.update({
            embeds: [prepEmbed],
            components: [buttons]
        });
    },

    /**
     * Step 5 -> Step 6: Simulate training battle then show victory
     */
    async handleViewGates(interaction, dbUser) {
        const user = await User.findOne({ userId: dbUser.userId });
        const hunter = user.hunters[0];
        const enemy = createTrainingEnemy();

        // Simulate a short battle (3 turns)
        let hunterHp = hunter.maxHp;
        let enemyHp = enemy.hp;
        const battleLog = [];

        // Turn 1: Player attacks
        const playerDmg1 = Math.max(1, hunter.attack - Math.floor(enemy.defense * 0.5));
        enemyHp -= playerDmg1;
        battleLog.push(`⚔️ You strike the ${enemy.name} for **${playerDmg1}** damage!`);

        // Turn 1: Enemy attacks
        const enemyDmg1 = Math.max(1, enemy.attack - Math.floor(hunter.defense * 0.5));
        hunterHp -= enemyDmg1;
        battleLog.push(`👹 ${enemy.name} hits you for **${enemyDmg1}** damage!`);

        // Turn 2: Player attacks
        const playerDmg2 = Math.max(1, hunter.attack - Math.floor(enemy.defense * 0.5) + 5); // Slight bonus
        enemyHp -= playerDmg2;
        battleLog.push(`⚔️ You unleash a powerful strike for **${playerDmg2}** damage!`);

        // Turn 2: Enemy attacks (weaker - it's hurt)
        const enemyDmg2 = Math.max(1, Math.floor(enemy.attack * 0.7) - Math.floor(hunter.defense * 0.5));
        hunterHp -= enemyDmg2;
        battleLog.push(`👹 The weakened ${enemy.name} swipes at you for **${enemyDmg2}** damage!`);

        // Turn 3: Final blow
        const finalDmg = Math.max(enemyHp, hunter.attack + 10);
        enemyHp = 0;
        battleLog.push(`💥 **CRITICAL HIT!** You finish off the ${enemy.name}!`);

        // Create battle embed with HP bars
        const { EmbedBuilder } = require('discord.js');
        const hpBar = (current, max) => {
            const pct = Math.max(0, Math.min(1, current / max));
            const filled = Math.round(pct * 10);
            const empty = 10 - filled;
            return '▰'.repeat(filled) + '▱'.repeat(empty);
        };

        const battleEmbed = new EmbedBuilder()
            .setTitle('⚔️ TRAINING BATTLE ⚔️')
            .setDescription(`**${hunter.name}** vs **${enemy.emoji} ${enemy.name}**

${battleLog.join('\n')}

━━━━━━━━━━━━━━━━━━━━━━
**YOUR HP:** ${hpBar(hunterHp, hunter.maxHp)} ${hunterHp}/${hunter.maxHp}
**ENEMY HP:** ${hpBar(0, enemy.hp)} 0/${enemy.hp}
━━━━━━━━━━━━━━━━━━━━━━

💀 **${enemy.name} DEFEATED!**`)
            .setColor('#26a269')
            .setFooter({ text: 'INSTRUCTOR: "Excellent form! You have passed."' });

        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('tutorial_claim_rewards')
                    .setLabel('🎁 CLAIM REWARDS')
                    .setStyle(ButtonStyle.Success)
            );

        await interaction.update({
            embeds: [battleEmbed],
            components: [buttons]
        });
    },

    /**
     * Step 5b: Claim training rewards
     */
    async handleClaimRewards(interaction, dbUser) {
        const user = await User.findOne({ userId: dbUser.userId });
        const rewards = await awardTrainingRewards(user);
        await advanceTutorialStep(dbUser.userId, STEPS.TRAINING_COMPLETE);

        const victoryEmbed = createTrainingVictoryEmbed(rewards);

        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('tutorial_accept_power')
                    .setLabel('⏭️ CONTINUE')
                    .setStyle(ButtonStyle.Primary)
            );

        await interaction.update({
            embeds: [victoryEmbed],
            components: [buttons]
        });
    },

    /**
     * Step 6 -> Step 7: System Awakening cutscene
     */
    async handleAcceptPower(interaction, dbUser) {
        // Check if coming from system explanation or training
        const user = await User.findOne({ userId: dbUser.userId });

        if (user.tutorialStep === STEPS.TRAINING_COMPLETE || user.tutorialStep === STEPS.FIRST_GATE) {
            // Show system awakening
            await advanceTutorialStep(dbUser.userId, STEPS.SYSTEM_AWAKENED);
            user.systemAwakened = true;
            await user.save();

            const awakeningEmbed = createSystemAwakeningEmbed();
            const buttons = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('tutorial_what_system')
                        .setLabel('❓ What is this?')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('tutorial_arise')
                        .setLabel('✅ Accept Power')
                        .setStyle(ButtonStyle.Success)
                );

            await interaction.update({
                embeds: [awakeningEmbed],
                components: [buttons]
            });
        } else {
            // Coming from "Accept Power" after explanation - proceed to arise
            await this.handleArise(interaction, dbUser);
        }
    },

    /**
     * Step 7b: What is the System explanation
     */
    async handleWhatSystem(interaction, dbUser) {
        const explainEmbed = createSystemExplanationEmbed();
        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('tutorial_arise')
                    .setLabel('✅ Accept Power')
                    .setStyle(ButtonStyle.Success)
            );

        await interaction.update({
            embeds: [explainEmbed],
            components: [buttons]
        });
    },

    /**
     * Step 8: Attempt Arise
     */
    async handleArise(interaction, dbUser) {
        const user = await User.findOne({ userId: dbUser.userId });
        const enemy = createTrainingEnemy(); // Re-use training enemy as arise target

        // Check if this is showing the arise prompt or actually arising
        if (user.tutorialStep === STEPS.SYSTEM_AWAKENED) {
            // Show arise prompt
            const arisePrompt = createArisePromptEmbed(enemy);
            const buttons = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('tutorial_do_arise')
                        .setLabel('👤 ARISE')
                        .setStyle(ButtonStyle.Primary),
                    new ButtonBuilder()
                        .setCustomId('tutorial_refuse_arise')
                        .setLabel('❌ Refuse')
                        .setStyle(ButtonStyle.Secondary)
                );

            await advanceTutorialStep(dbUser.userId, STEPS.FIRST_ARISE);

            await interaction.update({
                embeds: [arisePrompt],
                components: [buttons]
            });
        }
    },

    /**
     * Step 8: Actually perform the arise
     */
    async handleDoArise(interaction, dbUser) {
        const user = await User.findOne({ userId: dbUser.userId });
        const enemy = createTrainingEnemy();

        // First arise is guaranteed success
        const isFirstArise = user.shadows.length === 0;
        const result = await attemptArise(user, enemy, isFirstArise);

        let embed;
        if (result.success) {
            embed = createAriseSuccessEmbed(result.shadow);
        } else {
            embed = createAriseFailureEmbed();
        }

        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('tutorial_begin_journey')
                    .setLabel('🎮 BEGIN YOUR JOURNEY')
                    .setStyle(ButtonStyle.Success)
            );

        await interaction.update({
            embeds: [embed],
            components: [buttons]
        });
    },

    /**
     * Step 8: Refuse to arise (still complete tutorial)
     */
    async handleRefuseArise(interaction, dbUser) {
        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('tutorial_begin_journey')
                    .setLabel('🎮 BEGIN YOUR JOURNEY')
                    .setStyle(ButtonStyle.Success)
            );

        await interaction.update({
            content: '*You choose not to use this power... for now.*\n\n*You\'ll have more chances to arise shadows in your journey.*',
            embeds: [],
            components: [buttons]
        });
    },

    /**
     * Step 9: Tutorial Complete
     */
    async handleBeginJourney(interaction, dbUser) {
        await advanceTutorialStep(dbUser.userId, STEPS.COMPLETE);

        const user = await User.findOne({ userId: dbUser.userId });
        const hunter = user.hunters[0];
        const shadowCount = user.shadows.length;

        const completeEmbed = createTutorialCompleteEmbed(user, hunter, shadowCount);

        await interaction.update({
            embeds: [completeEmbed],
            components: []
        });
    }
};

