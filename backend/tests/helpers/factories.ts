let counter = 0;

export const futureDate = (daysFromNow = 30): string => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString();
};

export const pastDate = (daysAgo = 1): string => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString();
};

export const validEventPayload = (overrides: Record<string, unknown> = {}) => {
  counter += 1;
  return {
    eventCode: `EVT-${counter}-${Math.random().toString(36).slice(2, 7)}`,
    name: 'Rock Night Live',
    venue: 'City Arena',
    category: 'concert',
    dateTime: futureDate(),
    ticketPrice: 49.99,
    seatsAvailable: 100,
    ...overrides,
  };
};
