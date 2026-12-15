import 'dotenv/config';
import { app } from './app';

const port = Number(process.env.PORT ?? 3000);

app.listen(port, () => {
  console.log(`API Reciclaje por Barrio escuchando en http://localhost:${port}/api/v1`);
});
