import dotenv from 'dotenv';
dotenv.config();

import createApp from './app';

const PORT = process.env.PORT || 4000;
const app = createApp();

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Event Ticket Booking API listening on port ${PORT}`);
});
