import { Injectable, OnModuleDestroy } from '@nestjs/common';
import type { Request, Response } from 'express';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { GreetingHandler } from './handlers/greeting.handler';
import { randomUUID } from 'crypto';

@Injectable()
export class McpService implements OnModuleDestroy {
  private transports = new Map<string, StreamableHTTPServerTransport>();

  constructor(private readonly greetingHandler: GreetingHandler) {
    setInterval(() => this.cleanupStaleSessions(), 10 * 60 * 1000);
  }

  async handleStreamableConnection(req: Request, res: Response) {
    const existingSessionId = req.headers['mcp-session-id'] as string;

    if (existingSessionId && this.transports.has(existingSessionId)) {
      const transport = this.transports.get(existingSessionId)!;
      await transport.handleRequest(req, res);
      return;
    }

    const server = this.createMcpServer();
    const sessionId = randomUUID();

    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => sessionId,
    });

    this.transports.set(sessionId, transport);
    console.log(`[MCP] New session: ${sessionId}`);

    transport.onclose = () => {
      console.log(`[MCP] Transport closed: ${sessionId}`);
      this.transports.delete(sessionId);
    };

    try {
      await server.connect(transport);
      await transport.handleRequest(req, res);
      console.log(`[MCP] Server connected: ${sessionId}`);
    } catch (error) {
      console.error(`[MCP] Connection failed: ${sessionId}`, error);
      this.transports.delete(sessionId);
      throw error;
    }
  }

  private createMcpServer(): McpServer {
    const server = new McpServer({
      name: 'nestjs-mcp-demo',
      version: '1.0.0',
    });

    this.greetingHandler.register(server);

    return server;
  }

  private cleanupStaleSessions() {
    console.log(`[MCP] Active sessions: ${this.transports.size}`);
  }

  onModuleDestroy() {
    console.log('[MCP] Closing all sessions...');
    for (const [sessionId, transport] of this.transports.entries()) {
      transport.close();
      this.transports.delete(sessionId);
    }
  }
}
