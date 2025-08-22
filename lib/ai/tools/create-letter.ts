import { generateUUID } from '@/lib/utils';
import { tool, type UIMessageStreamWriter } from 'ai';
import { z } from 'zod';
import type { Session } from 'next-auth';
import { letterDocumentHandler } from '@/artifacts/letter/server';
import type { ChatMessage } from '@/lib/types';

interface CreateLetterProps {
  session: Session;
  dataStream: UIMessageStreamWriter<ChatMessage>;
}

export const createLetter = ({ session, dataStream }: CreateLetterProps) =>
  tool({
    description:
      'Create a professional letter for various purposes including business correspondence, personal letters, cover letters, complaint letters, thank you notes, and other formal or informal communications. This tool will generate well-formatted letters with proper structure and tone.',
    inputSchema: z.object({
      title: z.string().describe('The title or subject of the letter'),
      type: z
        .enum([
          'business',
          'personal',
          'cover-letter',
          'complaint',
          'inquiry',
          'thank-you',
          'invitation',
          'recommendation',
          'application',
          'resignation',
          'other',
        ])
        .describe('The type of letter to create'),
      recipient: z
        .string()
        .optional()
        .describe('The recipient of the letter (optional)'),
      purpose: z
        .string()
        .optional()
        .describe('The main purpose or goal of the letter (optional)'),
    }),
    execute: async ({ title, type, recipient, purpose }) => {
      const id = generateUUID();

      dataStream.write({
        type: 'data-kind',
        data: 'letter',
        transient: true,
      });

      dataStream.write({
        type: 'data-id',
        data: id,
        transient: true,
      });

      // Create enhanced title with context
      const enhancedTitle = `${title}${type ? ` (${type} letter)` : ''}${recipient ? ` to ${recipient}` : ''}${purpose ? ` - ${purpose}` : ''}`;

      dataStream.write({
        type: 'data-title',
        data: enhancedTitle,
        transient: true,
      });

      dataStream.write({
        type: 'data-clear',
        data: null,
        transient: true,
      });

      await letterDocumentHandler.onCreateDocument({
        id,
        title: enhancedTitle,
        dataStream,
        session,
      });

      dataStream.write({ type: 'data-finish', data: null, transient: true });

      return {
        id,
        title: enhancedTitle,
        kind: 'letter',
        content: 'A letter was created and is now visible to the user.',
      };
    },
  });
