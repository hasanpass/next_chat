import { tool, type UIMessageStreamWriter } from 'ai';
import type { Session } from 'next-auth';
import { z } from 'zod';
import { getDocumentById } from '@/lib/db/queries';
import { letterDocumentHandler } from '@/artifacts/letter/server';
import type { ChatMessage } from '@/lib/types';

interface UpdateLetterProps {
  session: Session;
  dataStream: UIMessageStreamWriter<ChatMessage>;
}

export const updateLetter = ({ session, dataStream }: UpdateLetterProps) =>
  tool({
    description:
      'Update an existing letter with the given description. This can include changes to tone, content, formatting, structure, or any other improvements to make the letter more effective.',
    inputSchema: z.object({
      id: z.string().describe('The ID of the letter to update'),
      description: z
        .string()
        .describe(
          'The description of changes that need to be made to the letter',
        ),
      changeType: z
        .enum([
          'tone',
          'content',
          'format',
          'structure',
          'grammar',
          'length',
          'formality',
          'general',
        ])
        .optional()
        .describe('The type of change to make (optional)'),
    }),
    execute: async ({ id, description, changeType }) => {
      const document = await getDocumentById({ id });

      if (!document) {
        return {
          error: 'Letter not found',
        };
      }

      if (document.kind !== 'letter') {
        return {
          error: 'Document is not a letter',
        };
      }

      dataStream.write({
        type: 'data-clear',
        data: null,
        transient: true,
      });

      // Enhanced description with change type context
      const enhancedDescription = changeType
        ? `${description} (Focus on ${changeType} improvements)`
        : description;

      await letterDocumentHandler.onUpdateDocument({
        document,
        description: enhancedDescription,
        dataStream,
        session,
      });

      dataStream.write({ type: 'data-finish', data: null, transient: true });

      return {
        id,
        title: document.title,
        kind: document.kind,
        content: 'The letter has been updated successfully.',
      };
    },
  });
