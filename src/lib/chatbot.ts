import { pipeline, type Pipeline } from '@huggingface/transformers';

export interface IMessage {
	getId(): string;
	getContent(): string;
	getTimestamp(): Date;
	getSender(): string;
}

export abstract class BaseMessage implements IMessage {
	protected id: string;
	protected content: string;
	protected timestamp: Date;
	protected sender: string;

	constructor(content: string, sender: string) {
		this.id = crypto.randomUUID();
		this.content = content;
		this.timestamp = new Date();
		this.sender = sender;
	}

	getId(): string {
		return this.id;
	}

	getContent(): string {
		return this.content;
	}

	getTimestamp(): Date {
		return this.timestamp;
	}

	getSender(): string {
		return this.sender;
	}

	abstract validate(): boolean;
}

export class UserMessage extends BaseMessage {
	validate(): boolean {
		return this.content.length > 0;
	}
}

export class BotMessage extends BaseMessage {
	private confidence?: number;

	setConfidence(confidence: number): void {
		this.confidence = confidence;
	}

	getConfidence(): number | undefined {
		return this.confidence;
	}

	validate(): boolean {
		return this.content.length > 0;
	}
}

export interface IMessageFactory {
	createUserMessage(content: string): IMessage;
	createBotMessage(content: string): IMessage;
}

export class MessageFactory implements IMessageFactory {
	createUserMessage(content: string): IMessage {
		return new UserMessage(content, 'user');
	}

	createBotMessage(content: string): IMessage {
		return new BotMessage(content, 'bot');
	}
}

export interface IGenerationResult {
	text: string;
	tokensGenerated: number;
}

export interface IModelManager {
	initialize(): Promise<void>;
	getPipeline(): Pipeline | null;
	isReady(): boolean;
}

export class ModelManager implements IModelManager {
	private static instance: ModelManager;
	private pipeline: Pipeline | null = null;
	private ready: boolean = false;

	private constructor() {}

	static getInstance(): ModelManager {
		if (!ModelManager.instance) {
			ModelManager.instance = new ModelManager();
		}
		return ModelManager.instance;
	}

	async initialize(): Promise<void> {
		if (!this.ready) {
			this.pipeline = await pipeline('text-generation', 'Xenova/distilgpt2');
			this.ready = true;
		}
	}

	getPipeline(): Pipeline | null {
		return this.pipeline;
	}

	isReady(): boolean {
		return this.ready;
	}
}

export interface ITextGenerator {
	generate(prompt: string, conversationHistory: IMessage[]): Promise<IGenerationResult>;
}

export abstract class BaseTextGenerator {
	protected modelManager: IModelManager;

	constructor(modelManager: IModelManager) {
		this.modelManager = modelManager;
	}

	abstract generate(prompt: string, conversationHistory: IMessage[]): Promise<IGenerationResult>;
}

export class TransformerTextGenerator extends BaseTextGenerator implements ITextGenerator {
	async generate(prompt: string, conversationHistory: IMessage[]): Promise<IGenerationResult> {
		const pipeline = this.modelManager.getPipeline();
		if (!pipeline) {
			throw new Error('Model not initialized');
		}

		const context = conversationHistory
			.slice(-6)
			.map(msg => `${msg.getSender() === 'user' ? 'User' : 'Bot'}: ${msg.getContent()}`)
			.join('\n');
		
		const fullPrompt = context ? `${context}\nUser: ${prompt}\nBot:` : `User: ${prompt}\nBot:`;

		const result = await pipeline(fullPrompt, {
			max_new_tokens: 50,
			do_sample: true,
			temperature: 0.7,
			top_k: 50
		});

		const generatedText = result[0].generated_text;
		const responseText = generatedText.substring(fullPrompt.length).split('\n')[0].trim();

		return {
			text: responseText || "I'm not sure how to respond to that.",
			tokensGenerated: 0
		};
	}
}

export interface IResponseStrategy {
	generateResponse(generator: ITextGenerator, userMessage: string, history: IMessage[]): Promise<string>;
}

export class LLMResponseStrategy implements IResponseStrategy {
	async generateResponse(generator: ITextGenerator, userMessage: string, history: IMessage[]): Promise<string> {
		const result = await generator.generate(userMessage, history);
		return result.text;
	}
}

export interface IResponseGenerator {
	setStrategy(strategy: IResponseStrategy): void;
	generate(userMessage: string, history: IMessage[]): Promise<string>;
}

export class ResponseGenerator implements IResponseGenerator {
	private strategy: IResponseStrategy;
	private generator: ITextGenerator;

	constructor(strategy: IResponseStrategy, generator: ITextGenerator) {
		this.strategy = strategy;
		this.generator = generator;
	}

	setStrategy(strategy: IResponseStrategy): void {
		this.strategy = strategy;
	}

	async generate(userMessage: string, history: IMessage[]): Promise<string> {
		return await this.strategy.generateResponse(this.generator, userMessage, history);
	}
}

export interface IConversationHistory {
	addMessage(message: IMessage): void;
	getMessages(): IMessage[];
	clear(): void;
}

export class ConversationHistory implements IConversationHistory {
	private messages: IMessage[] = [];

	addMessage(message: IMessage): void {
		this.messages.push(message);
	}

	getMessages(): IMessage[] {
		return [...this.messages];
	}

	clear(): void {
		this.messages = [];
	}
}

export interface IChatbotConfig {
	modelName: string;
	maxHistoryLength: number;
	maxNewTokens: number;
	temperature: number;
}

export class ChatbotConfigManager {
	private static instance: ChatbotConfigManager;
	private config: IChatbotConfig;

	private constructor() {
		this.config = {
			modelName: 'Xenova/distilgpt2',
			maxHistoryLength: 10,
			maxNewTokens: 50,
			temperature: 0.7
		};
	}

	static getInstance(): ChatbotConfigManager {
		if (!ChatbotConfigManager.instance) {
			ChatbotConfigManager.instance = new ChatbotConfigManager();
		}
		return ChatbotConfigManager.instance;
	}

	getConfig(): IChatbotConfig {
		return { ...this.config };
	}
}

export interface IChatbot {
	initialize(): Promise<void>;
	processMessage(userInput: string): Promise<IMessage>;
	getHistory(): IMessage[];
}

export class Chatbot implements IChatbot {
	private modelManager: IModelManager;
	private responseGenerator: IResponseGenerator;
	private conversationHistory: IConversationHistory;
	private messageFactory: IMessageFactory;
	private configManager: ChatbotConfigManager;

	constructor(
		modelManager: IModelManager,
		responseGenerator: IResponseGenerator,
		conversationHistory: IConversationHistory,
		messageFactory: IMessageFactory,
		configManager: ChatbotConfigManager
	) {
		this.modelManager = modelManager;
		this.responseGenerator = responseGenerator;
		this.conversationHistory = conversationHistory;
		this.messageFactory = messageFactory;
		this.configManager = configManager;
	}

	async initialize(): Promise<void> {
		await this.modelManager.initialize();
	}

	async processMessage(userInput: string): Promise<IMessage> {
		const userMessage = this.messageFactory.createUserMessage(userInput);
		this.conversationHistory.addMessage(userMessage);

		const history = this.conversationHistory.getMessages();
		const responseText = await this.responseGenerator.generate(userInput, history);

		const botMessage = this.messageFactory.createBotMessage(responseText);

		this.conversationHistory.addMessage(botMessage);

		return botMessage;
	}

	getHistory(): IMessage[] {
		return this.conversationHistory.getMessages();
	}
}

export class ChatbotBuilder {
	private modelManager?: IModelManager;
	private responseGenerator?: IResponseGenerator;
	private conversationHistory?: IConversationHistory;
	private messageFactory?: IMessageFactory;
	private configManager?: ChatbotConfigManager;

	withModelManager(modelManager: IModelManager): ChatbotBuilder {
		this.modelManager = modelManager;
		return this;
	}

	withResponseGenerator(responseGenerator: IResponseGenerator): ChatbotBuilder {
		this.responseGenerator = responseGenerator;
		return this;
	}

	withConversationHistory(conversationHistory: IConversationHistory): ChatbotBuilder {
		this.conversationHistory = conversationHistory;
		return this;
	}

	withMessageFactory(messageFactory: IMessageFactory): ChatbotBuilder {
		this.messageFactory = messageFactory;
		return this;
	}

	withConfigManager(configManager: ChatbotConfigManager): ChatbotBuilder {
		this.configManager = configManager;
		return this;
	}

	build(): Chatbot {
		if (!this.modelManager || !this.responseGenerator || 
		    !this.conversationHistory || !this.messageFactory || !this.configManager) {
			throw new Error('All dependencies must be provided');
		}

		return new Chatbot(
			this.modelManager,
			this.responseGenerator,
			this.conversationHistory,
			this.messageFactory,
			this.configManager
		);
	}
}

export function createChatbot(): Chatbot {
	const modelManager = ModelManager.getInstance();
	const generator = new TransformerTextGenerator(modelManager);
	const responseStrategy = new LLMResponseStrategy();
	const responseGenerator = new ResponseGenerator(responseStrategy, generator);
	const conversationHistory = new ConversationHistory();
	const messageFactory = new MessageFactory();
	const configManager = ChatbotConfigManager.getInstance();

	return new ChatbotBuilder()
		.withModelManager(modelManager)
		.withResponseGenerator(responseGenerator)
		.withConversationHistory(conversationHistory)
		.withMessageFactory(messageFactory)
		.withConfigManager(configManager)
		.build();
}
