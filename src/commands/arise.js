const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const SystemUI = require('../services/systemUI');
const { canArise } = require('../services/necromancyService');

module.exports = {
    name: 'arise',
    description: 'Attempt to extract the shadow of a defeated boss',
    slashData: new SlashCommandBuilder()
        .setName('arise')
        .setDescription('Attempt to extract the shadow of a defeated boss'),

    async execute(ctx) {
        const { reply, dbUser, userId } = ctx;

        const GateRun = require('../models/GateRun');
        const activeRun = await GateRun.findOne({ userId: dbUser._id, status: 'ACTIVE' });
        const target = activeRun?.ariseMonster;

        // EXCLUSIVE: Only after Dungeon Break victory in active run
        if (!activeRun || !activeRun.ariseAvailable || !target || !canArise({ isDungeonBreak: target.origin === 'dungeon_break' })) {
            return reply({
                embeds: [SystemUI.createSystemEmbed(
                    '? Extraction Unavailable',
                    'Shadow Extraction is only possible after a Dungeon Break victory in your active Gate Run.',
                    'WARNING_RED'
                )],
                ephemeral: true
            });
        }

        if ((new Date() - new Date(target.timestamp)) > 300000) { // 5 minute window fallback
            return reply({
                embeds: [SystemUI.createSystemEmbed(
                    '⚠️ Extraction Failed',
                    'The monster soul has already dissipated. You must perform extraction immediately after the battle.',
                    'WARNING_RED'
                )],
                ephemeral: true
            });
        }

        // 2. Initial Arise Prompt
        const embed = SystemUI.createSystemEmbed(
            '🌑 Shadow Extraction',
            `The soul of **${target.name}** lingers... Do you wish to command it?\n\n` +
            `**Target**: ${target.name} (Lv.${target.level})\n` +
            `**Rarity**: ${target.rarity}\n\n` +
            `*Extraction uses the dark power within you...*`,
            'SHADOW_PURPLE'
        );

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('arise_start')
                .setLabel('ARISE.')
                .setEmoji('👻')
                .setStyle(ButtonStyle.Primary)
        );

        const response = await reply({ embeds: [embed], components: [row] });

        const collector = response.createMessageComponentCollector({
            filter: i => i.user.id === userId,
            time: 60000
        });

        let attempts = 0;
        const maxAttempts = 3;

        collector.on('collect', async i => {
            if (i.customId === 'arise_start') {
                try {
                    attempts++;

                    // Success Rates: 70%, 50%, 30%
                    const rates = [0.7, 0.5, 0.3];
                    const successRate = rates[attempts - 1];
                    const roll = Math.random();

                    // Special case for tutorial if needed, but here we just use logic
                    const isSuccess = roll < successRate;

                    if (isSuccess) {
                        collector.stop('success');

                        // 3. Create Temporary Shadow (GateRun only)
                        activeRun.temporaryShadow = {
                            name: target.name,
                            level: Math.max(1, Math.floor(dbUser.level * 0.8)),
                            acquiredAt: new Date()
                        };
                        activeRun.ariseAvailable = false;
                        activeRun.ariseMonster = null;
                        await activeRun.save();

                        const successEmbed = SystemUI.createSystemEmbed(
                            '🌌 Extraction Success',
                            '"Your shadow will now serve as my soldier."\n\n' +
                            ('**' + target.name + '** will fight with you for this Gate Run.'),
                            'SUCCESS_GREEN'
                        ).setThumbnail('https://i.imgur.com/8f8Y8Zz.png'); // Placeholder shadow icon

                        await i.update({ embeds: [successEmbed], components: [] }).catch(e => console.error('Error updating interaction:', e));
                    } else if (attempts < maxAttempts) {
                        const failEmbed = SystemUI.createSystemEmbed(
                            '⚠️ Extraction Failed',
                            `The soul resists! You have **${maxAttempts - attempts}** attempts remaining.\n\n` +
                            `*Try again... command it!*`,
                            'WARNING_RED'
                        );

                        const retryRow = new ActionRowBuilder().addComponents(
                            new ButtonBuilder()
                                .setCustomId('arise_start')
                                .setLabel('ARISE.')
                                .setStyle(ButtonStyle.Danger)
                        );

                        await i.update({ embeds: [failEmbed], components: [retryRow] }).catch(e => console.error('Error updating interaction:', e));
                    } else {
                        collector.stop('failure');
                        activeRun.ariseAvailable = false;
                        activeRun.ariseMonster = null;
                        await activeRun.save();

                        const finalFailEmbed = SystemUI.createSystemEmbed(
                            '💀 Extraction Dissipated',
                            `The soul of **${target.name}** has returned to the void.`,
                            'DEFAULT_DARK'
                        );

                        await i.update({ embeds: [finalFailEmbed], components: [] }).catch(e => console.error('Error updating interaction:', e));
                    }
                } catch (error) {
                    console.error('Error in arise collector:', error);
                    if (!i.replied && !i.deferred) {
                        try {
                            await i.reply({ content: 'An error occurred during extraction.', ephemeral: true });
                        } catch (e) {
                            console.error('Failed to reply to error:', e);
                        }
                    }
                }
            }
        });
    }
};

