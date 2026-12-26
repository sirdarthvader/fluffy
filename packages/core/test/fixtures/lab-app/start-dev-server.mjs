// Started as a child process by labs.test.mjs, which kills it when done.
import { createFluffyDevServer } from "../../../dist/index.js";

const devServer = await createFluffyDevServer({ port: Number(process.argv[2]) });
await devServer.listen();
console.log(`ready ${devServer.port}`);
