import { smoothStream, streamText } from 'ai';
import { myProvider } from '@/lib/ai/providers';
import { createDocumentHandler } from '@/lib/artifacts/server';

export const letterDocumentHandler = createDocumentHandler<'letter'>({
  kind: 'letter',
  onCreateDocument: async ({ title, dataStream }) => {
    let draftContent = '';

    try {
      const { fullStream } = streamText({
        model: myProvider.languageModel('artifact-model'),
        system: `
          You are a professional letter writing assistant. Create a well-formatted letter based on the given prompt. 
          
          Guidelines:
          - Use proper letter format with appropriate headers, dates, and signatures
          - Choose the appropriate tone (formal, semi-formal, or informal) based on the context
          - Include proper salutations and closings
          - Structure the letter with clear paragraphs
          - Use markdown formatting for better readability
          
          Letter types you can create:
          - Business letters (complaints, inquiries, applications)
          - Personal letters (invitations, thank you notes, condolences)
          - Professional correspondence (cover letters, recommendations)
          - Official letters (requests, notifications, confirmations)
          
          Format the letter with proper spacing and structure.
        `,
        experimental_transform: smoothStream({ chunking: 'word' }),
        prompt: title,
      });

      for await (const delta of fullStream) {
        const { type } = delta;

        if (type === 'text') {
          const { text } = delta;

          draftContent += text;

          dataStream.write({
            type: 'data-letterDelta',
            data: text,
            transient: true,
          });
        }
      }
    } catch (error) {
      console.error('Error creating letter document:', error);
      dataStream.write({
        type: 'data-letterDelta',
        data: 'Sorry, there was an error creating your letter. Please try again.',
        transient: true,
      });
      return 'Sorry, there was an error creating your letter. Please try again.';
    }

    return draftContent;
  },
  onUpdateDocument: async ({ document, description, dataStream }) => {
    let draftContent = '';

    try {
      const { fullStream } = streamText({
        model: myProvider.languageModel('artifact-model'),
        system: `
          You are a professional letter writing assistant. Improve the following letter based on the given prompt.
          
          Guidelines for updates:
          - Maintain proper letter format and structure
          - Ensure appropriate tone and language
          - Keep professional standards for business letters
          - Maintain personal touch for personal letters
          - Check grammar, spelling, and punctuation
          - Ensure clear and concise messaging
          
          Current letter content:
          ${document.content}
          
          Improve this letter while maintaining its core message and intent.
        `,
        experimental_transform: smoothStream({ chunking: 'word' }),
        prompt: description,
        providerOptions: {
          openai: {
            prediction: {
              type: 'content',
              content: document.content,
            },
          },
        },
      });

      for await (const delta of fullStream) {
        const { type } = delta;

        if (type === 'text') {
          const { text } = delta;

          draftContent += text;

          dataStream.write({
            type: 'data-letterDelta',
            data: text,
            transient: true,
          });
        }
      }
    } catch (error) {
      console.error('Error updating letter document:', error);
      dataStream.write({
        type: 'data-letterDelta',
        data: 'Sorry, there was an error updating your letter. Please try again.',
        transient: true,
      });
      return 'Sorry, there was an error updating your letter. Please try again.';
    }

    return draftContent;
  },
});
