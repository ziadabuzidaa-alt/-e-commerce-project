import {
  Ack,
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway()
export class RealtimeGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  afterInit(server: Server) {
    console.log('Gateway is running 🌸');
  }

  handleConnection(client: Socket) {
    console.log(`Connected ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`disconnected ${client.id}`);
  }

  @SubscribeMessage('sayHi')
  sayH(
    @MessageBody() body: any,
    @Ack() ack: (response: { status: string; data: string }) => void,
    @ConnectedSocket() client: Socket,
  ) {
    ack({ status: 'received', data: 'kjcedewi' });

    this.server.emit('sayHi', 'LOLOL ');
  }
}
