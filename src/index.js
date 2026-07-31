require('dotenv').config();
const { Client, GatewayIntentBits, Collection, Partials } = require('discord.js');
const fs = require('fs');
const path = require('path');
const { setOnExpireCallback, setOnCompleteCallback, getLfg, joinLfg, leaveLfg, isCreator, cancelLfg, LFG_EMOJI } = require('./lfgState');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessageReactions
    ],
    partials: [Partials.Message, Partials.Reaction]
});

client.commands = new Collection();

const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
    }
}

client.once('ready', () => {
    console.log(`Logged in as ${client.user.tag}`);

    setOnExpireCallback(async (expiredLfg) => {
        try {
            const channel = await client.channels.fetch(expiredLfg.channelId);
            if (channel) {
                const playerMentions = expiredLfg.players.map(p => `<@${p.id}>`).join(' ');
                await channel.send(`⏰ LFG for **${expiredLfg.game}** has expired. ${playerMentions}`);
            }
        } catch (error) {
            console.error('Failed to send expiration message:', error);
        }
    });

    setOnCompleteCallback(async (completedLfg) => {
        try {
            const channel = await client.channels.fetch(completedLfg.channelId);
            if (channel) {
                const playerMentions = completedLfg.players.map(p => `<@${p.id}>`).join(' ');
                await channel.send(
                    `🎉 **Group is ready for ${completedLfg.game}!**\n` +
                    `${playerMentions}\n\n` +
                    `Join the call now!`
                );
            }
        } catch (error) {
            console.error('Failed to send completion message:', error);
        }
    });
});

client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(error);
        await interaction.reply({ content: 'There was an error executing this command.', ephemeral: true });
    }
});

function buildLfgMessage(lfg) {
    const playerList = lfg.players.map(p => `<@${p.id}>`).join(', ');
    const spotsLeft = lfg.maxPlayers - lfg.players.length;
    return `🎮 **LFG for ${lfg.game}**\n` +
        `**Players (${lfg.players.length}/${lfg.maxPlayers}):** ${playerList}\n` +
        `**Spots left:** ${spotsLeft}\n\n` +
        `React with ${LFG_EMOJI} to join!`;
}

client.on('messageReactionAdd', async (reaction, user) => {
    if (user.bot) return;
    if (reaction.partial) {
        try {
            await reaction.fetch();
        } catch (error) {
            console.error('Failed to fetch reaction:', error);
            return;
        }
    }

    const lfg = getLfg();
    if (!lfg || reaction.message.id !== lfg.messageId) return;
    if (reaction.emoji.name !== LFG_EMOJI) return;

    const result = joinLfg(user.id, user.tag);

    if (!result.success) {
        return;
    }

    if (result.complete) {
        return;
    }

    try {
        const updatedLfg = getLfg();
        if (updatedLfg) {
            await reaction.message.edit(buildLfgMessage(updatedLfg));
        }
    } catch (error) {
        console.error('Failed to update LFG message:', error);
    }
});

client.on('messageReactionRemove', async (reaction, user) => {
    if (user.bot) return;
    if (reaction.partial) {
        try {
            await reaction.fetch();
        } catch (error) {
            console.error('Failed to fetch reaction:', error);
            return;
        }
    }

    const lfg = getLfg();
    if (!lfg || reaction.message.id !== lfg.messageId) return;
    if (reaction.emoji.name !== LFG_EMOJI) return;

    if (isCreator(user.id)) {
        const gameName = lfg.game;
        cancelLfg();
        try {
            await reaction.message.edit(`🚫 LFG for **${gameName}** has been cancelled by the owner.`);
            await reaction.message.reactions.removeAll();
        } catch (error) {
            console.error('Failed to update cancelled LFG message:', error);
        }
        return;
    }

    const result = leaveLfg(user.id);
    if (!result.success) return;

    try {
        const updatedLfg = getLfg();
        if (updatedLfg) {
            await reaction.message.edit(buildLfgMessage(updatedLfg));
        }
    } catch (error) {
        console.error('Failed to update LFG message:', error);
    }
});

client.login(process.env.DISCORD_TOKEN);
