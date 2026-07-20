require('dotenv').config();
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const fs = require('fs');
const path = require('path');
const { setOnExpireCallback } = require('./lfgState');

const client = new Client({
    intents: [GatewayIntentBits.Guilds]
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

client.login(process.env.DISCORD_TOKEN);
