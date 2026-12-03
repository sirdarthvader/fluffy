// Started as a child process by devServer.test.mjs, which kills it when done.
import { createFluffyTsDevServer } from "../../../dist/index.js";

const devServer = await createFluffyTsDevServer({
  pagesDir: "app/pages",
  port: Number(process.argv[2]),
});
await devServer.listen();
console.log(`ready ${devServer.port}`);
