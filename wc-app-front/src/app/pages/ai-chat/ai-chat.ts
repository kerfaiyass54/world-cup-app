import { Component, OnInit, inject, signal, ChangeDetectorRef, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AiChatService, Conversation, Message } from '../../ai-chat.service';

@Component({
  selector: 'app-ai-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ai-chat.html',
  styleUrl: './ai-chat.css',
})
export class AiChat implements OnInit {
  private readonly chatService = inject(AiChatService);
  private readonly cdr = inject(ChangeDetectorRef);

  @ViewChild('messagesContainer') messagesContainer?: ElementRef<HTMLElement>;

  conversations = signal<Conversation[]>([]);
  selectedConversation = signal<Conversation | null>(null);
  messages = signal<Message[]>([]);
  prompt = signal('');
  loading = signal(false);
  creating = signal(false);
  sending = signal(false);
  error = signal('');
  guardrailMessage = signal('');
  userEmail = signal(sessionStorage.getItem('email') ?? '');

  ngOnInit(): void {
    this.loadConversations();
  }

  loadConversations(): void {
    const email = this.userEmail();
    if (!email) {
      this.error.set('Your user session is not ready. Please sign in again.');
      return;
    }

    this.loading.set(true);
    this.chatService.getConversations(email).subscribe({
      next: data => {
        this.conversations.set(data ?? []);
        // Do not open a conversation automatically. The user chooses one
        // or explicitly creates a new one.
        this.loading.set(false);
        this.cdr.detectChanges();
      },
      error: err => {
        console.error(err);
        this.error.set('Could not load conversations. Please try again.');
        this.loading.set(false);
        this.cdr.detectChanges();
      },
    });
  }

  createConversation(): void {
    const email = this.userEmail();
    if (!email || this.creating()) return;

    this.creating.set(true);
    this.error.set('');
    const title = `World Cup Chat ${this.conversations().length + 1}`;

    this.chatService.createConversation(email, title).subscribe({
      next: conversation => {
        this.conversations.update(list => [conversation, ...list]);
        this.selectedConversation.set(conversation);
        this.messages.set([]);
        this.prompt.set('');
        this.guardrailMessage.set('');
        this.creating.set(false);
        this.cdr.detectChanges();
      },
      error: err => {
        console.error(err);
        this.error.set('Could not create a conversation. Please try again.');
        this.creating.set(false);
      },
    });
  }

  selectConversation(conversation: Conversation): void {
    if (this.sending()) return;
    this.selectedConversation.set(conversation);
    this.messages.set([]);
    this.loading.set(true);
    this.error.set('');

    this.chatService.getMessages(conversation.id).subscribe({
      next: messages => {
        this.messages.set(messages ?? []);
        this.loading.set(false);
        this.cdr.detectChanges();
        setTimeout(() => this.scrollToBottom(), 50);
      },
      error: err => {
        console.error(err);
        this.loading.set(false);
        this.error.set('Could not load this conversation.');
      },
    });
  }

  clearPrompt(): void {
    if (this.sending()) return;
    this.prompt.set('');
    this.guardrailMessage.set('');
  }

  private isMessageAllowed(message: string): boolean {
    if (message.length > 2000) {
      this.guardrailMessage.set('Please keep messages under 2,000 characters.');
      return false;
    }

    // Lightweight client-side guardrail for abusive or threatening input.
    // The AI service should apply authoritative moderation server-side too.
    const blockedPatterns = [
      /\b(?:fuck|shit|bitch|asshole|bastard)\b/i,
      /\b(?:kill yourself|go die|you should die)\b/i,
      /\b(?:i will|i'm going to|im going to)\s+(?:kill|hurt|attack)\s+(?:you|them|him|her)\b/i,
    ];

    if (blockedPatterns.some(pattern => pattern.test(message))) {
      this.guardrailMessage.set('Please keep the conversation respectful and focused on football.');
      return false;
    }

    return true;
  }

  sendMessage(): void {
    const text = this.prompt().trim();
    const conversation = this.selectedConversation();

    if (!text || !conversation || this.sending()) return;
    this.guardrailMessage.set('');

    if (!this.isMessageAllowed(text)) return;

    const optimisticMessage: Message = {
      conversation_id: conversation.id,
      role: 'user',
      content: text,
    };

    this.messages.update(items => [...items, optimisticMessage]);
    this.prompt.set('');
    this.sending.set(true);
    this.scrollToBottom();

    this.chatService.sendMessage({ conversation_id: conversation.id, message: text }).subscribe({
      next: () => {
        this.chatService.getMessages(conversation.id).subscribe({
          next: messages => {
            this.messages.set(messages ?? []);
            this.sending.set(false);
            this.cdr.detectChanges();
            setTimeout(() => this.scrollToBottom(), 50);
          },
          error: err => {
            console.error(err);
            this.sending.set(false);
            this.error.set('The reply was generated, but the conversation could not be refreshed.');
          },
        });
      },
      error: err => {
        console.error(err);
        this.messages.update(items => items.filter((item, index) =>
          !(index === items.length - 1 && item.role === 'user' && item.content === text)
        ));
        this.sending.set(false);
        this.error.set('Message could not be sent. Please try again.');
      },
    });
  }

  deleteConversation(conversation: Conversation, event?: Event): void {
    event?.stopPropagation();
    if (this.sending()) return;

    this.chatService.deleteConversation(conversation.id).subscribe({
      next: () => {
        this.conversations.update(items => items.filter(item => item.id !== conversation.id));
        if (this.selectedConversation()?.id === conversation.id) {
          this.selectedConversation.set(null);
          this.messages.set([]);
          this.prompt.set('');
        }
        this.cdr.detectChanges();
      },
      error: err => {
        console.error(err);
        this.error.set('Could not delete this conversation.');
      },
    });
  }

  scrollToBottom(): void {
    const element = this.messagesContainer?.nativeElement;
    if (element) element.scrollTop = element.scrollHeight;
  }
}
