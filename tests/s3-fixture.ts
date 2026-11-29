import { createRequire } from "node:module";

export async function s3Fixture(directory: string, requestedPort = 0) {
  const Server = createRequire(import.meta.url)("s3rver") as new (options: {
    address: string; port: number; directory: string; silent: boolean;
  }) => { run(): Promise<{ port: number }>; close(): Promise<void> };
  const server = new Server({ address: "127.0.0.1", port: requestedPort, directory, silent: true });
  const { port } = await server.run();
  return { port, endpoint: `http://127.0.0.1:${port}`, stop: () => server.close() };
}

export const testS3Credentials = { accessKeyId: "S3RVER", secretAccessKey: "S3RVER" };
