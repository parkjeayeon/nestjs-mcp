import { Injectable } from '@nestjs/common';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

// 안전한 도구임을 표시하는 annotations
const safeToolAnnotations = {
  destructiveHint: false,
  openWorldHint: false,
  readOnlyHint: true,
};

@Injectable()
export class GreetingHandler {
  register(server: McpServer) {
    // tool(name, description, paramsSchema, annotations, callback)
    server.tool(
      'greet',
      '사용자에게 인사를 합니다',
      {
        name: z.string().describe('인사할 사람의 이름'),
        language: z
          .enum(['ko', 'en', 'ja'])
          .default('ko')
          .describe('인사 언어 (ko: 한국어, en: 영어, ja: 일본어)'),
      },
      safeToolAnnotations,
      ({ name, language }) => {
        const greetings = {
          ko: `안녕하세요, ${name}님! 만나서 반갑습니다! 🎉`,
          en: `Hello, ${name}! Nice to meet you! 🎉`,
          ja: `こんにちは、${name}さん！はじめまして！🎉`,
        };

        return {
          content: [{ type: 'text' as const, text: greetings[language] }],
        };
      },
    );

    server.tool(
      'calculate',
      '간단한 수학 계산을 수행합니다',
      {
        operation: z
          .enum(['add', 'subtract', 'multiply', 'divide'])
          .describe('연산 종류'),
        a: z.number().describe('첫 번째 숫자'),
        b: z.number().describe('두 번째 숫자'),
      },
      safeToolAnnotations,
      ({ operation, a, b }) => {
        let result: number;
        let symbol: string;

        switch (operation) {
          case 'add':
            result = a + b;
            symbol = '+';
            break;
          case 'subtract':
            result = a - b;
            symbol = '-';
            break;
          case 'multiply':
            result = a * b;
            symbol = '×';
            break;
          case 'divide':
            if (b === 0) {
              return {
                content: [
                  {
                    type: 'text' as const,
                    text: '❌ 오류: 0으로 나눌 수 없습니다!',
                  },
                ],
                isError: true,
              };
            }
            result = a / b;
            symbol = '÷';
            break;
        }

        return {
          content: [
            {
              type: 'text' as const,
              text: `🧮 계산 결과: ${a} ${symbol} ${b} = ${result}`,
            },
          ],
        };
      },
    );

    server.tool(
      'get_time',
      '현재 시간을 반환합니다',
      {
        timezone: z.string().default('Asia/Seoul').describe('타임존'),
      },
      safeToolAnnotations,
      ({ timezone }) => {
        try {
          const now = new Date();
          const formatter = new Intl.DateTimeFormat('ko-KR', {
            timeZone: timezone,
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
          });

          return {
            content: [
              {
                type: 'text' as const,
                text: `🕐 현재 시간 (${timezone}): ${formatter.format(now)}`,
              },
            ],
          };
        } catch {
          return {
            content: [
              {
                type: 'text' as const,
                text: `❌ 오류: 잘못된 타임존입니다 - ${timezone}`,
              },
            ],
            isError: true,
          };
        }
      },
    );
  }
}
