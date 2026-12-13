import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

const { app } = await import("./app.js");
const port = Number(process.env.PORT ?? 3100);
app.listen(port, "127.0.0.1", () => {
  console.log(`NdërtoKS API listening on http://127.0.0.1:${port}`);
});
