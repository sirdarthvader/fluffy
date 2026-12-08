// Started as a child process by labs.test.mjs, which kills it when done.
import { createFluffyTsDevServer } from "../../../dist/index.js";

const devServer = await createFluffyTsDevServer({ port: Number(process.argv[2]) });
await devServer.listen();
console.log(`ready ${devServer.port}`);
