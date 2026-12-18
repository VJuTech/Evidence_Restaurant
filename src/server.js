import { createApp } from "./app.js";
import { environment } from "./config/environment.js";

// Start the HTTP server on the configured Render-compatible port.
const app = createApp();
app.listen(environment.port, () => {
  console.log(`Evidence Restaurant running on port ${environment.port}`);
});
