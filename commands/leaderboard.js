const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const User = require('../models/User');

module.exports = {
    name: 'leaderboard',
    description: 'View top players on the leaderboard',
    slashData: new SlashCommandBuilder()
        .setName('leaderboard')
        .setDescription('View top players on the leaderboard')
        .addStringOption(option =>
            option.setName('category')
                .setDescription('Leaderboard category')
                .setRequired(false)
                .addChoices(
                    { name: 'Level', value: 'level' },
                    { name: 'Total Wins', value: 'wins' },
                    { name: 'Gold', value: 'gold' },
                    { name: 'Win Rate', value: 'winrate' }
                )),

    async execute(ctx) {
        const { userId, isInteraction, input, args, reply } = ctx;

        let category = 'level'; // default
        if (isInteraction) {
            category = input.options.getString('category') || 'level';
        } else if (args.length > 0) {
            category = args[0].toLowerCase();
        }

        try {
            let leaderboardData;
            let title;
            let description;

            switch (category) {
                case 'wins':
                    leaderboardData = await User.find()
                        .sort({ totalWins: -1 })
                        .limit(10)
                        .select('userId username level totalWins totalLosses');
                    title = '🏆 Top Players by Total Wins';
                    description = 'Players with the most battle victories!';
                    break;

                case 'gold':
                    leaderboardData = await User.find()
                        .sort({ gold: -1 })
                        .limit(10)
                        .select('userId username level gold');
                    title = '💰 Top Players by Gold';
                    description = 'The wealthiest hunters!';
                    break;

                case 'winrate':
                    // Get all users and calculate win rate
                    const allUsers = await User.find()
                        .select('userId username level totalWins totalLosses');

                    const usersWithWinRate = allUsers
                        .filter(u => (u.totalWins + u.totalLosses) >= 5) // At least 5 battles
                        .map(u => ({
                            ...u.toObject(),
                            winRate: (u.totalWins / (u.totalWins + u.totalLosses)) * 100
                        }))
                        .sort((a, b) => b.winRate - a.winRate)
                        .slice(0, 10);

                    leaderboardData = usersWithWinRate;
                    title = '📊 Top Players by Win Rate';
                    description = 'Most consistent winners! (Minimum 5 battles)';
                    break;

                case 'level':
                default:
                    leaderboardData = await User.find()
                        .sort({ level: -1, xp: -1 })
                        .limit(10)
                        .select('userId username level xp');
                    title = '⭐ Top Players by Level';
                    description = 'The highest level hunters!';
                    break;
            }

            if (!leaderboardData || leaderboardData.length === 0) {
                return reply({
                    embeds: [new EmbedBuilder()
                        .setColor('#ff0000')
                        .setTitle('📊 Leaderboard')
                        .setDescription('No players found yet! Be the first to start your journey with `/start`!')
                    ]
                });
            }

            const embed = new EmbedBuilder()
                .setTitle(title)
                .setDescription(description)
                .setColor('#ffd700')
                .setTimestamp();

            // Build leaderboard text
            let leaderboardText = '';
            let userRank = null;
            let userFound = false;

            for (let i = 0; i < leaderboardData.length; i++) {
                const player = leaderboardData[i];
                const rank = i + 1;
                const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `${rank}.`;

                let statText = '';
                switch (category) {
                    case 'wins':
                        const winRate = ((player.totalWins / (player.totalWins + player.totalLosses)) * 100).toFixed(1);
                        statText = `**${player.totalWins}** wins (${winRate}% WR)`;
                        break;
                    case 'gold':
                        statText = `💰 **${player.gold}** gold`;
                        break;
                    case 'winrate':
                        statText = `**${player.winRate.toFixed(1)}%** WR (${player.totalWins}W/${player.totalLosses}L)`;
                        break;
                    case 'level':
                    default:
                        statText = `Level **${player.level}** (${player.xp} XP)`;
                        break;
                }

                leaderboardText += `${medal} **${player.username}** - ${statText}\n`;

                if (player.userId === userId) {
                    userFound = true;
                    userRank = rank;
                }
            }

            embed.setDescription(`${description}\n\n${leaderboardText}`);

            // Show user's rank if not in top 10
            if (!userFound) {
                try {
                    let userPosition;
                    switch (category) {
                        case 'wins':
                            userPosition = await User.countDocuments({ totalWins: { $gt: (await User.findOne({ userId })).totalWins } });
                            break;
                        case 'gold':
                            userPosition = await User.countDocuments({ gold: { $gt: (await User.findOne({ userId })).gold } });
                            break;
                        case 'level':
                        default:
                            const currentUser = await User.findOne({ userId });
                            userPosition = await User.countDocuments({
                                $or: [
                                    { level: { $gt: currentUser.level } },
                                    { level: currentUser.level, xp: { $gt: currentUser.xp } }
                                ]
                            });
                            break;
                    }

                    if (userPosition >= 0) {
                        embed.setFooter({ text: `Your rank: #${userPosition + 1}` });
                    }
                } catch (error) {
                    // User might not be registered
                }
            } else {
                embed.setFooter({ text: `You are ranked #${userRank}! 🎉` });
            }

            return reply({ embeds: [embed] });

        } catch (error) {
            console.error('Leaderboard Error:', error);
            return reply({
                embeds: [new EmbedBuilder()
                    .setColor('#ff0000')
                    .setTitle('❌ Error')
                    .setDescription('An error occurred while fetching the leaderboard.')
                ],
                ephemeral: true
            });
        }
    }
};
