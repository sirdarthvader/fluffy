// Started as a child process by devServer.test.mjs, which kills it when done.
import { createFluffyDevServer } from "../../../dist/index.js";

const devServer = await createFluffyDevServer({
  pagesDir: "app/pages",
  port: Number(process.argv[2]),
});
await devServer.listen();
console.log(`ready ${devServer.port}`);
