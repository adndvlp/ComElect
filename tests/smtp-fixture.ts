import { createServer, type Socket } from "node:net";
import { createServer as createTLSServer, type TlsOptions } from "node:tls";

export async function smtpFixture(tls?: TlsOptions) {
  const messages: string[] = [];
  const sockets = new Set<Socket>();
  let rejectMessage = false;
  const accept = (socket: Socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
    socket.setEncoding("utf8");
    socket.write("220 localhost test SMTP\r\n");
    let buffer = "";
    let message: string[] | undefined;
    socket.on("data", (chunk) => {
      buffer += chunk;
      const lines = buffer.split("\r\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (message) {
          if (line !== ".") {
            message.push(line);
            continue;
          }
          if (!rejectMessage) messages.push(message.join("\r\n"));
          socket.write(rejectMessage ? "451 Temporary failure\r\n" : "250 Message accepted\r\n");
          message = undefined;
        } else if (line === "DATA") {
          message = [];
          socket.write("354 End data with a dot\r\n");
        } else if (line === "QUIT") {
          socket.end("221 Closing connection\r\n");
        } else {
          socket.write("250 localhost\r\n");
        }
      }
    });
  };
  const server = tls ? createTLSServer(tls, accept) : createServer(accept);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("The SMTP fixture failed to bind.");
  return {
    url: `${tls ? "smtps" : "smtp"}://127.0.0.1:${address.port}`,
    messages,
    rejectMessages(value: boolean) { rejectMessage = value; },
    async stop() {
      for (const socket of sockets) socket.destroy();
      await new Promise<void>((resolve) => { server.close(() => resolve()); });
    },
  };
}

export function textFromMessage(message: string) {
  const [headers, ...body] = message.split(/\r?\n\r?\n/);
  const text = body.join("\n\n");
  if (/^Content-Transfer-Encoding: base64$/im.test(headers)) {
    return Buffer.from(text, "base64").toString("utf8");
  }
  if (/^Content-Transfer-Encoding: quoted-printable$/im.test(headers)) {
    const bytes = text.replace(/=\r?\n/g, "").replace(/=([0-9a-f]{2})/gi, (_, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16)));
    return Buffer.from(bytes, "latin1").toString("utf8");
  }
  return text;
}

export function tokenFromMessage(message: string) {
  const token = /#token=([A-Za-z0-9_-]{43})/.exec(textFromMessage(message))?.[1];
  if (!token) throw new Error("The SMTP fixture did not receive a tracking link.");
  return token;
}
