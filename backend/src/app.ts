import express from 'express';
import { errorHandler } from './middleware/error.middleware';
import router from './routes/auth.routes';

const app = express();

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth',router);


app.use(errorHandler);
export default app;