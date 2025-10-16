<script lang="ts">
	import { onMount } from 'svelte';
	import { createChatbot, type IChatbot, type IMessage } from '$lib/chatbot';

	let chatbot: IChatbot;
	let messages: IMessage[] = $state([]);
	let input = $state('');
	let loading = $state(true);
	let processing = $state(false);

	onMount(async () => {
		chatbot = createChatbot();
		await chatbot.initialize();
		loading = false;
	});

	async function sendMessage() {
		if (!input.trim() || processing) return;

		processing = true;
		const userInput = input;
		input = '';

		try {
			await chatbot.processMessage(userInput);
			messages = chatbot.getHistory();
		} catch (error) {
			console.error('Error processing message:', error);
		} finally {
			processing = false;
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && !e.shiftKey) {
			e.preventDefault();
			sendMessage();
		}
	}
</script>

<div class="container">
	<h1>Chatbot Refactoring Lab</h1>
	
	{#if loading}
		<div class="loading">
			<div class="loading-spinner"></div>
			<p>Loading DistilGPT2 model (~80MB download, one-time only)...</p>
			<p class="loading-note">This will be cached for future use</p>
		</div>
	{:else}
		<div class="chat-container">
			<div class="messages">
				{#each messages as message}
					<div class="message {message.getSender()}">
						<strong>{message.getSender() === 'user' ? 'You' : 'Bot'}:</strong>
						{message.getContent()}
					</div>
				{/each}
				{#if processing}
					<div class="message bot generating">
						<strong>Bot:</strong>
						<span class="typing">Generating response...</span>
					</div>
				{/if}
			</div>

			<div class="input-area">
				<input
					type="text"
					bind:value={input}
					onkeydown={handleKeydown}
					placeholder="Type a message..."
					disabled={processing}
				/>
				<button onclick={sendMessage} disabled={processing || !input.trim()}>
					{processing ? 'Generating...' : 'Send'}
				</button>
			</div>
		</div>
	{/if}
</div>

<style>
	.container {
		max-width: 800px;
		margin: 0 auto;
		padding: 2rem;
		font-family: system-ui, -apple-system, sans-serif;
	}

	h1 {
		text-align: center;
		margin-bottom: 2rem;
	}

	.loading {
		text-align: center;
		padding: 2rem;
		color: #666;
	}

	.loading-spinner {
		width: 40px;
		height: 40px;
		margin: 0 auto 1rem;
		border: 4px solid #f3f3f3;
		border-top: 4px solid #2196f3;
		border-radius: 50%;
		animation: spin 1s linear infinite;
	}

	.loading-note {
		font-size: 0.875rem;
		color: #999;
	}

	@keyframes spin {
		0% { transform: rotate(0deg); }
		100% { transform: rotate(360deg); }
	}

	.generating {
		opacity: 0.7;
	}

	.typing {
		font-style: italic;
		color: #666;
	}

	.chat-container {
		border: 1px solid #ddd;
		border-radius: 8px;
		overflow: hidden;
	}

	.messages {
		height: 400px;
		overflow-y: auto;
		padding: 1rem;
		background: #f9f9f9;
	}

	.message {
		margin-bottom: 1rem;
		padding: 0.75rem;
		border-radius: 6px;
	}

	.message.user {
		background: #e3f2fd;
		margin-left: 2rem;
	}

	.message.bot {
		background: #f5f5f5;
		margin-right: 2rem;
	}

	.input-area {
		display: flex;
		padding: 1rem;
		background: white;
		border-top: 1px solid #ddd;
	}

	input {
		flex: 1;
		padding: 0.75rem;
		border: 1px solid #ddd;
		border-radius: 4px;
		font-size: 1rem;
	}

	button {
		margin-left: 0.5rem;
		padding: 0.75rem 1.5rem;
		background: #2196f3;
		color: white;
		border: none;
		border-radius: 4px;
		cursor: pointer;
		font-size: 1rem;
	}

	button:hover:not(:disabled) {
		background: #1976d2;
	}

	button:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
</style>
