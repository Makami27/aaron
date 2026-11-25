// Starts the server. Nothing else.
import { app } from './app.js';
import { config } from './config.js';

app.listen(config.port, () => console.log(`AARON is running on http://localhost:${config.port}`));
