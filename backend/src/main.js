import express from 'express';
import cors from 'cors';
import { PORT, HOST } from './constants.js';
import router from './routes/index.js';

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(router);

app.listen(PORT, HOST, () => {
  console.log(`VPN Master backend running at http://${HOST}:${PORT}`);
});
